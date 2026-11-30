import { Router } from "express";
import { dietaryController } from "./dietary.controller";

const router = Router();

router.get("/dietaries", dietaryController.getAllOrQueryDietary);
router.post("/dietaries", dietaryController.createDietary);
router.delete("/dietaries/:dietaryId", dietaryController.deleteDietary);

export const dietaryRouter = router;