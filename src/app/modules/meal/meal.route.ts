import { Router } from "express";
import { mealController } from "./meal.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";


const router = Router();

router.get(
    "/meals",
    mealController.getAllOrQueryMeal
);
router.get(
    "/meals/featured",
    mealController.getAllFeaturedMeals
);
router.get(
    "/meals/:mealId",
    mealController.getMealById
);
router.get(
    "/user/meals",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    mealController.getAllOrQueryUserMeal
);
router.post(
    "/user/meals",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    mealController.createMeal
);
router.patch(
    "/user/meals/:mealId",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    mealController.updateMealById
);
router.delete(
    "/user/meals/:mealId",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    mealController.deleteMealById
);

export const mealRouter = router;