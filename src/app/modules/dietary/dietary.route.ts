import { Router } from "express";
import { dietaryController } from "./dietary.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";

const router = Router();

router.get(
    "/dietaries",
    dietaryController.getAllOrQueryDietary
);
router.post(
    "/dietaries",
    authMiddleware(UserRole.ADMIN),
    dietaryController.createDietary
);
router.patch(
    "/dietaries/:dietaryId",
    authMiddleware(UserRole.ADMIN),
    dietaryController.updateDietary
);
router.delete(
    "/dietaries/:dietaryId",
    authMiddleware(UserRole.ADMIN),
    dietaryController.deleteDietary
);

export const dietaryRouter = router;