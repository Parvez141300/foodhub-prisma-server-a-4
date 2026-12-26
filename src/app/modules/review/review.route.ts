import { Router } from "express";
import { reviewController } from "./review.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";

const router = Router();

// Public — anyone can read
router.get("/reviews/:mealId", reviewController.getAllReviewByMealId);

// ✅ ALL authenticated roles can post / edit / delete reviews
router.post(
  "/reviews",
  authMiddleware(
    UserRole.CUSTOMER,
    UserRole.PROVIDER,
    UserRole.RIDER,
    UserRole.ADMIN
  ),
  reviewController.createReview
);

router.patch(
  "/reviews/:reviewId",
  authMiddleware(
    UserRole.CUSTOMER,
    UserRole.PROVIDER,
    UserRole.RIDER,
    UserRole.ADMIN
  ),
  reviewController.updateReview
);

router.delete(
  "/reviews/:reviewId",
  authMiddleware(
    UserRole.CUSTOMER,
    UserRole.PROVIDER,
    UserRole.RIDER,
    UserRole.ADMIN
  ),
  reviewController.deleteReview
);

export const reviewRouter = router;