import { Router } from "express";
import { userController } from "./user.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";

const router = Router();

router.get(
    "/providers",
    userController.getAllProvider
);
router.get(
    "/providers/:providerId",
    userController.getProviderWithMenu
);
router.get(
    "/users",
    authMiddleware(UserRole.ADMIN),
    userController.getAllOrQueryUser
);
router.patch(
    "/users/:userId",
    authMiddleware(UserRole.ADMIN),
    userController.updateUserStatus
);
router.delete(
    "/users/:userId",
    authMiddleware(
        UserRole.ADMIN,
        UserRole.RIDER,
        UserRole.PROVIDER,
        UserRole.CUSTOMER
    ),
    userController.deleteUser
);

export const userRouter = router