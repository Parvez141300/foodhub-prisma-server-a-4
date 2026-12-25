import { Router } from "express";
import { compareController } from "./compare.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";

const router = Router();

router.get(
    "/compare",
    authMiddleware(
        UserRole.CUSTOMER,
        UserRole.PROVIDER,
        UserRole.ADMIN,
        UserRole.RIDER,
    ),
    compareController.getAllOrQueryUserCompare
);

router.post(
    "/compare",
    authMiddleware(
        UserRole.CUSTOMER,
        UserRole.PROVIDER,
        UserRole.ADMIN,
        UserRole.RIDER,
    ),
    compareController.createCompare
);

router.delete(
    "/compare/:compareId",
    authMiddleware(
        UserRole.CUSTOMER,
        UserRole.PROVIDER,
        UserRole.ADMIN,
        UserRole.RIDER,
    ),
    compareController.deleteCompareItem
);

export const compareRouter = router;