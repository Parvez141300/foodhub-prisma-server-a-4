import { RequestHandler } from "express";
import { reviewService } from "./review.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";
import { IGetReviewsPayload } from "./review.interface";

const getAllReviewByMealId: RequestHandler = catchAsync(async (req, res) => {
    const { mealId } = req.params;
    const search = req.query.search as string | undefined;
    const { page, limit, skip, sort_by } = paginationAndSortingHelper(req.query);

    const result = await reviewService.getAllReviewByMealIdFromDB(
        mealId as string,
        { ...(search !== undefined ? { search } : {}), sort_by, page, limit, skip }
    );

    res.status(200).json(result);
});

const createReview: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const result = await reviewService.createReviewInDB({
        ...req.body,
        author_id: userId, // force from session
    });

    res.status(201).json(result);
});

const updateReview: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const { reviewId } = req.params;
    const result = await reviewService.updateReviewInDB(
        reviewId as string,
        userId,
        req.body
    );

    res.status(200).json(result);
});

const deleteReview: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ message: "Unauthorized" });

    const { reviewId } = req.params;
    const result = await reviewService.deleteReviewInDB(
        reviewId as string,
        userId
    );

    res.status(200).json(result);
});

export const reviewController = {
    getAllReviewByMealId,
    createReview,
    updateReview,
    deleteReview,
};