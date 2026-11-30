import { Router } from "express";
import { categoryController } from "./category.controller";


const router = Router();

router.get("/categories", categoryController.getAllOrQueryCategory);
router.post("/categories", categoryController.createCategory);
router.patch("/categories/:categoryId", categoryController.updateCategory);
router.delete("/categories/:categoryId", categoryController.deleteCategory);

export const categoryRouter = router;