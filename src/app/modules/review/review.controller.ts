import { RequestHandler } from "express";
import { reviewService } from "./review.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";
import { IGetReviewsPayload } from "./review.interface";

// ============================================================
// GET /reviews/:mealId
// ============================================================
const getAllReviewByMealId: RequestHandler = catchAsync(async (req, res) => {
  const { mealId } = req.params;
  const search = req.query.search as string | undefined;
  const sort_by = (req.query.sort_by as string | undefined) as
    | IGetReviewsPayload["sort_by"]
    | undefined;
  const { page, limit, skip } = paginationAndSortingHelper(req.query);

  const result = await reviewService.getAllReviewByMealIdFromDB(
    mealId as string,
    {
      ...(search !== undefined && { search }),
      ...(sort_by !== undefined && { sort_by }),
      page,
      limit,
      skip,
    }
  );

  res.status(200).json(result);
});

// ============================================================
// POST /reviews — create review or reply
// ============================================================
const createReview: RequestHandler = catchAsync(async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const result = await reviewService.createReviewInDB({
    ...req.body,
    // ✅ Force author_id from the authenticated session — never trust client
    author_id: userId,
  });

  res.status(201).json(result);
});

// ============================================================
// PATCH /reviews/:reviewId
// ============================================================
const updateReview: RequestHandler = catchAsync(async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const { reviewId } = req.params;

  const result = await reviewService.updateReviewInDB(
    reviewId as string,
    userId,
    req.body
  );

  res.status(200).json(result);
});

// ============================================================
// DELETE /reviews/:reviewId
// ============================================================
const deleteReview: RequestHandler = catchAsync(async (req, res) => {
  const userId = req.user?.id;
  if (!userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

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