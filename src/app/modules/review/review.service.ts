import { prisma } from "../../lib/prisma";
import { Prisma } from "../../../generated/prisma/client";
import {
    ICreateReviewPayload,
    IGetReviewsPayload,
    IUpdateReviewPayload,
} from "./review.interface";

// ============================================================
// Helper — recompute Meal.avg_rating + total_reviews from root reviews
// Must run inside a transaction so review + stats stay in sync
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
// GET — all reviews for a meal (paginated, nested replies)
// ============================================================
const getAllReviewByMealIdFromDB = async (
    mealId: string,
    payload: IGetReviewsPayload
) => {
    const { search, sort_by = "newest", page, limit, skip } = payload;

    const meal = await prisma.meal.findUnique({ where: { id: mealId } });
    if (!meal) throw new Error("Meal not found");

    const orderBy: Prisma.ReviewOrderByWithRelationInput =
        sort_by === "highest"
            ? { rating: "desc" }
            : sort_by === "lowest"
                ? { rating: "asc" }
                : sort_by === "oldest"
                    ? { created_at: "asc" }
                    : { created_at: "desc" };

    const searchFilter = search
        ? { comment: { contains: search, mode: "insensitive" as const } }
        : {};

    const reviews = await prisma.review.findMany({
        where: {
            meal_id: mealId,
            parent_id: null,
            ...searchFilter,
        },
        include: {
            user: { select: { id: true, name: true, image: true, role: true } },
            replies: {
                include: {
                    user: { select: { id: true, name: true, image: true, role: true } },
                },
                orderBy: { created_at: "asc" },
            },
        },
        orderBy,
        take: limit,
        skip,
    });

    const totalItems = await prisma.review.count({
        where: { meal_id: mealId, parent_id: null, ...searchFilter },
    });

    return {
        data: reviews,
        pagination: {
            page,
            limit,
            totalItems,
            totalPages: Math.max(1, Math.ceil(totalItems / limit)),
        },
    };
};

// ============================================================
// CREATE — any authenticated user can post a review or reply
//   - Root review: rating REQUIRED (1–5)
//   - Reply: rating must be null/omitted, single-level only
// ============================================================
const createReviewInDB = async (payload: ICreateReviewPayload) => {
    const { author_id, rating, comment, parent_id } = payload;

    if (!comment?.trim()) throw new Error("Comment is required");

    const user = await prisma.user.findUnique({ where: { id: author_id } });
    if (!user) throw new Error("User not found");

    const isReply = !!parent_id;

    // ---- rating rules (data integrity, not role-based) ----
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

    // ---- transaction: create + recompute meal stats ----
    return prisma.$transaction(async (tx) => {
        let mealId = payload.meal_id ?? "";

        if (isReply) {
            const parent = await tx.review.findUnique({
                where: { id: parent_id! },
            });
            if (!parent) throw new Error("Parent review not found");
            if (parent.parent_id) {
                throw new Error("Cannot reply to a reply");
            }
            mealId = parent.meal_id; // never trust client-supplied meal_id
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

        // Only root reviews affect meal stats
        if (!isReply) {
            await recomputeMealStats(tx, mealId);
        }

        return review;
    });
};

// ============================================================
// UPDATE — author-only, comment and (for root reviews) rating
// ============================================================
const updateReviewInDB = async (
    reviewId: string,
    userId: string,
    payload: IUpdateReviewPayload
) => {
    const review = await prisma.review.findUnique({
        where: { id: reviewId },
    });
    if (!review) throw new Error("Review not found");

    if (review.author_id !== userId) {
        throw new Error("You can only edit your own review");
    }

    const updateData: Prisma.ReviewUpdateInput = {};

    if (payload.comment !== undefined) {
        if (!payload.comment.trim()) throw new Error("Comment cannot be empty");
        updateData.comment = payload.comment.trim();
    }

    // Rating only for root reviews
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
// DELETE — author-only. Root review delete cascades its replies
// ============================================================
const deleteReviewInDB = async (reviewId: string, userId: string) => {
    const review = await prisma.review.findUnique({
        where: { id: reviewId },
    });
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