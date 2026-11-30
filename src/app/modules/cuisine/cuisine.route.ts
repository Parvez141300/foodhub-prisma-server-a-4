import { Router } from "express";
import { cuisineController } from "./cuisine.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";

const router = Router();

router.get(
    "/cuisines",
    cuisineController.getAllOrQueryCuisine
);
router.post(
    "/cuisines",
    authMiddleware(UserRole.ADMIN),
    cuisineController.createCuisine
);
router.patch(
    "/cuisines/:cuisineId",
    authMiddleware(UserRole.ADMIN),
    cuisineController.updateCuisine
);
router.delete(
    "/cuisines/:cuisineId",
    authMiddleware(UserRole.ADMIN),
    cuisineController.deleteCuisine
);

export const cuisineRouter = router;