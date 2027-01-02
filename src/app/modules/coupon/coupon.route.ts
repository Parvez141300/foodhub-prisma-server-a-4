// src/app/modules/coupon/coupon.route.ts
// ⚠️ authMiddleware-এর path meal.route.ts-এর মতোই বসাও

import express from "express";
import { couponController } from "./coupon.controller";
import authMiddleware from "../../middleware/authMiddleware";
import { UserRole } from "../../../generated/prisma/enums";

const router = express.Router();

// ============================================================
// PUBLIC — browse active coupons
// ============================================================
router.get("/coupons", couponController.getAllOrQueryCoupon);

// ============================================================
// PROVIDER + ADMIN — CRUD
// (service role-aware: provider → নিজের, admin → সব)
// ============================================================
router.post(
    "/user/coupons",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    couponController.createCoupon
);

// provider-এর নিজের কুপন listing — mirrors GET /user/meals
router.get(
    "/user/coupons",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    couponController.getAllOrQueryUserCoupon
);

router.get(
    "/user/coupons/:couponId",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    couponController.getCouponById
);

router.patch(
    "/user/coupons/:couponId",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    couponController.updateCouponById
);

router.delete(
    "/user/coupons/:couponId",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    couponController.deleteCouponById
);

router.patch(
    "/user/coupons/:couponId/toggle-active",
    authMiddleware(UserRole.PROVIDER, UserRole.ADMIN),
    couponController.toggleCouponActive
);

// ============================================================
// ADMIN — all coupons (extra filters)
// ============================================================
router.get(
    "/admin/coupons",
    authMiddleware(UserRole.ADMIN),
    couponController.getAllOrQueryAdminCoupon
);

// ============================================================
// CUSTOMER — checkout preview
// ============================================================
router.post(
    "/coupons/validate",
    authMiddleware(UserRole.CUSTOMER),
    couponController.validateCoupon
);

export const couponRouter = router;