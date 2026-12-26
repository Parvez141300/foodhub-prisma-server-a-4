import { Router } from "express";
import { reviewController } from "./review.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";

const router = Router();

// Public — anyone can read reviews for a meal
router.get("/reviews/:mealId", reviewController.getAllReviewByMealId);

// Auth required for create / edit / delete
// Role-specific rules (customer vs provider reply) are enforced in service
// based on `parent_id` presence
router.post(
    "/reviews",
    authMiddleware(
        UserRole.CUSTOMER,
        UserRole.PROVIDER,
        UserRole.ADMIN,
        UserRole.RIDER,
    ),
    reviewController.createReview
);

router.patch(
    "/reviews/:reviewId",
    authMiddleware(
        UserRole.CUSTOMER,
        UserRole.PROVIDER,
        UserRole.ADMIN,
        UserRole.RIDER,
    ),
    reviewController.updateReview
);

router.delete(
    "/reviews/:reviewId",
    authMiddleware(
        UserRole.CUSTOMER,
        UserRole.PROVIDER,
        UserRole.ADMIN,
        UserRole.RIDER,
    ),
    reviewController.deleteReview
);

export const reviewRouter = router;