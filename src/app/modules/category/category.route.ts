import { Router } from "express";
import { categoryController } from "./category.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";


const router = Router();

router.get(
    "/categories",
    categoryController.getAllOrQueryCategory
);
router.post(
    "/categories",
    authMiddleware(UserRole.ADMIN),
    categoryController.createCategory
);
router.patch("/categories/:categoryId",
    authMiddleware(UserRole.ADMIN),
    categoryController.updateCategory
);
router.delete(
    "/categories/:categoryId",
    authMiddleware(UserRole.ADMIN),
    categoryController.deleteCategory
);

export const categoryRouter = router;