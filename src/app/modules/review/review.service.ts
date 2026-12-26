import { prisma } from "../../lib/prisma";
import { Prisma } from "../../../generated/prisma/client";
import {
    ICreateReviewPayload,
    IGetReviewsPayload,
    IUpdateReviewPayload,
} from "./review.interface";

// ============================================================
// Helper — recompute Meal.avg_rating + total_reviews
// ============================================================
const recomputeMealStats = async (
    tx: Prisma.TransactionClient,
    mealId: string
) => {
    const stats = await tx.review.aggregate({
        where: { meal_id: mealId, parent_id: null, rating: { not: null } },
        _avg: { rating: true },
        _count: true,
    });

    await tx.meal.update({
        where: { id: mealId },
        data: {
            avg_rating: stats._avg.rating ?? 0,
            total_reviews: stats._count,
        },
    });
};

// ============================================================
// GET — flat fetch + tree build + paginated roots
// Supports ANY nesting depth (customer → admin → customer → ...)
// ============================================================
const getAllReviewByMealIdFromDB = async (
    mealId: string,
    payload: IGetReviewsPayload
) => {
    const { search, sort_by = "newest", page, limit, skip } = payload;

    const meal = await prisma.meal.findUnique({ where: { id: mealId } });
    if (!meal) throw new Error("Meal not found");

    // 1. Fetch ALL reviews for this meal in one query (chronological)
    const allReviews = await prisma.review.findMany({
        where: { meal_id: mealId },
        include: {
            user: { select: { id: true, name: true, image: true, role: true } },
        },
        orderBy: { created_at: "asc" },
    });

    // 2. Filter roots + search
    const roots = allReviews.filter((r) => !r.parent_id);
    const matchingRoots = search
        ? roots.filter((r) =>
            r.comment.toLowerCase().includes(search.toLowerCase())
        )
        : roots;

    // 3. Sort roots
    const sortedRoots = [...matchingRoots].sort((a, b) => {
        if (sort_by === "highest") return (b.rating ?? 0) - (a.rating ?? 0);
        if (sort_by === "lowest") return (a.rating ?? 0) - (b.rating ?? 0);
        if (sort_by === "oldest")
            return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        // newest (default)
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    // 4. Paginate root reviews
    const paginatedRoots = sortedRoots.slice(skip, skip + limit);
    const totalItems = matchingRoots.length;

    // 5. Build tree from ALL reviews (unlimited depth)
    type TreeNode = (typeof allReviews)[number] & { replies: TreeNode[] };
    const reviewMap = new Map<string, TreeNode>();
    allReviews.forEach((r) => reviewMap.set(r.id, { ...r, replies: [] }));

    allReviews.forEach((r) => {
        if (r.parent_id) {
            const parent = reviewMap.get(r.parent_id);
            if (parent) parent.replies.push(reviewMap.get(r.id)!);
        }
    });

    // 6. Return tree rooted at the paginated roots
    const data = paginatedRoots
        .map((r) => reviewMap.get(r.id))
        .filter(Boolean);

    return {
        data,
        pagination: {
            page,
            limit,
            totalItems,
            totalPages: Math.max(1, Math.ceil(totalItems / limit)),
        },
    };
};

// ============================================================
// CREATE — root review OR reply (any depth, any role)
// ============================================================
const createReviewInDB = async (payload: ICreateReviewPayload) => {
    const { author_id, rating, comment, parent_id } = payload;

    if (!comment?.trim()) throw new Error("Comment is required");

    const user = await prisma.user.findUnique({ where: { id: author_id } });
    if (!user) throw new Error("User not found");

    const isReply = !!parent_id;

    // Rating rules (data integrity, not role-based)
    if (isReply) {
        if (rating !== null && rating !== undefined) {
            throw new Error("Replies cannot have a rating");
        }
    } else {
        if (rating === null || rating === undefined) {
            throw new Error("Rating is required for reviews");
        }
        const ratingNum = Number(rating);
        if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
            throw new Error("Rating must be between 1 and 5");
        }
    }

    return prisma.$transaction(async (tx) => {
        let mealId = payload.meal_id ?? "";

        if (isReply) {
            const parent = await tx.review.findUnique({
                where: { id: parent_id! },
            });
            if (!parent) throw new Error("Parent review not found");
            // ❌ REMOVED: `Cannot reply to a reply` — nested replies are now allowed
            mealId = parent.meal_id; // derive from parent
        }

        const meal = await tx.meal.findUnique({ where: { id: mealId } });
        if (!meal) throw new Error("Meal not found");

        const review = await tx.review.create({
            data: {
                author_id,
                meal_id: mealId,
                comment: comment.trim(),
                rating: isReply ? null : Number(rating),
                parent_id: parent_id ?? null,
            },
            include: {
                user: { select: { id: true, name: true, image: true, role: true } },
            },
        });

        if (!isReply) {
            await recomputeMealStats(tx, mealId);
        }

        return review;
    });
};

// ============================================================
// UPDATE — author-only
// ============================================================
const updateReviewInDB = async (
    reviewId: string,
    userId: string,
    payload: IUpdateReviewPayload
) => {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new Error("Review not found");

    if (review.author_id !== userId) {
        throw new Error("You can only edit your own review");
    }

    const updateData: Prisma.ReviewUpdateInput = {};

    if (payload.comment !== undefined) {
        if (!payload.comment.trim()) throw new Error("Comment cannot be empty");
        updateData.comment = payload.comment.trim();
    }

    if (!review.parent_id && payload.rating !== undefined) {
        const ratingNum = Number(payload.rating);
        if (!Number.isFinite(ratingNum) || ratingNum < 1 || ratingNum > 5) {
            throw new Error("Rating must be between 1 and 5");
        }
        updateData.rating = ratingNum;
    }

    return prisma.$transaction(async (tx) => {
        const updated = await tx.review.update({
            where: { id: reviewId },
            data: updateData,
            include: {
                user: { select: { id: true, name: true, image: true, role: true } },
            },
        });

        if (!review.parent_id && payload.rating !== undefined) {
            await recomputeMealStats(tx, review.meal_id);
        }

        return updated;
    });
};

// ============================================================
// DELETE — author-only (cascades all descendants)
// ============================================================
const deleteReviewInDB = async (reviewId: string, userId: string) => {
    const review = await prisma.review.findUnique({ where: { id: reviewId } });
    if (!review) throw new Error("Review not found");

    if (review.author_id !== userId) {
        throw new Error("You can only delete your own review");
    }

    return prisma.$transaction(async (tx) => {
        await tx.review.delete({ where: { id: reviewId } });

        if (!review.parent_id) {
            await recomputeMealStats(tx, review.meal_id);
        }

        return { deleted: true, id: reviewId };
    });
};

export const reviewService = {
    getAllReviewByMealIdFromDB,
    createReviewInDB,
    updateReviewInDB,
    deleteReviewInDB,
};