// src/app/modules/coupon/coupon.controller.ts
// ⚠️ catchAsync ও paginationAndSortingHelper-এর path meal.controller.ts-এর মতোই বসাও

import { RequestHandler } from "express";
import { couponService } from "./coupon.service";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";
import { catchAsync } from "../../middleware/catchAsync";

// ============================================================
// Shared query parser — meal controller-এর স্টাইল
// ============================================================
const parseCouponQuery = (query: Record<string, unknown>) => {
    const searchString =
        typeof query.search === "string" ? query.search : undefined;
    const codeString = typeof query.code === "string" ? query.code : undefined;

    const isActive =
        query.is_active === "true"
            ? true
            : query.is_active === "false"
                ? false
                : undefined;

    const isPlatform =
        query.is_platform === "true"
            ? true
            : query.is_platform === "false"
                ? false
                : undefined;

    const providerIdString =
        typeof query.provider_id === "string" ? query.provider_id : undefined;

    const { page, limit, skip, sort_by, sort_order } =
        paginationAndSortingHelper(query as any);

    return {
        search: searchString,
        code: codeString,
        is_active: isActive,
        is_platform: isPlatform,
        provider_id: providerIdString,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    };
};

// ============================================================
// CREATE
// ============================================================
const createCoupon: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id as string;
    const payload = req.body;

    const result = await couponService.createCouponIntoDB(userId, payload);

    res.status(200).json(result);
});

// ============================================================
// UPDATE
// ============================================================
const updateCouponById: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id as string;
    const { couponId } = req.params;
    const payload = req.body;

    const result = await couponService.updateCouponByIdInDB({
        couponId: couponId as string,
        userId,
        payload,
    });

    res.status(200).json(result);
});

// ============================================================
// DELETE
// ============================================================
const deleteCouponById: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id as string;
    const { couponId } = req.params;

    const result = await couponService.deleteCouponByIdInDB({
        couponId: couponId as string,
        userId,
    });

    res.status(200).json(result);
});

// ============================================================
// GET ONE
// ============================================================
const getCouponById: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id as string;
    const { couponId } = req.params;

    const result = await couponService.getCouponByIdFromDB(
        couponId as string,
        userId
    );

    res.status(200).json(result);
});

// ============================================================
// GET ALL — PUBLIC
// GET /coupons
// ============================================================
const getAllOrQueryCoupon: RequestHandler = catchAsync(async (req, res) => {
    const parsed = parseCouponQuery(req.query as Record<string, unknown>);

    const result = await couponService.getAllOrQueryCouponFromDB({
        search: parsed.search,
        code: parsed.code,
        is_platform: parsed.is_platform,
        provider_id: parsed.provider_id,
        page: parsed.page,
        limit: parsed.limit,
        skip: parsed.skip,
        sort_by: parsed.sort_by,
        sort_order: parsed.sort_order,
    });

    res.status(200).json(result);
});

// ============================================================
// GET ALL — PROVIDER (own coupons)
// GET /user/coupons
// mirrors meal module-এর getAllOrQueryUserMeal
// ============================================================
const getAllOrQueryUserCoupon: RequestHandler = catchAsync(async (req, res) => {
    const providerId = req.user?.id as string;
    const parsed = parseCouponQuery(req.query as Record<string, unknown>);

    const result = await couponService.getAllOrQueryUserCouponFromDB(
        providerId,
        {
            search: parsed.search,
            code: parsed.code,
            is_active: parsed.is_active,
            is_platform: parsed.is_platform,
            provider_id: parsed.provider_id,
            page: parsed.page,
            limit: parsed.limit,
            skip: parsed.skip,
            sort_by: parsed.sort_by,
            sort_order: parsed.sort_order,
        }
    );

    res.status(200).json(result);
});

// ============================================================
// GET ALL — ADMIN (all coupons)
// GET /admin/coupons
// ============================================================
const getAllOrQueryAdminCoupon: RequestHandler = catchAsync(async (req, res) => {
    const parsed = parseCouponQuery(req.query as Record<string, unknown>);

    const result = await couponService.getAllOrQueryAdminCouponFromDB({
        search: parsed.search,
        code: parsed.code,
        is_active: parsed.is_active,
        is_platform: parsed.is_platform,
        provider_id: parsed.provider_id,
        page: parsed.page,
        limit: parsed.limit,
        skip: parsed.skip,
        sort_by: parsed.sort_by,
        sort_order: parsed.sort_order,
    });

    res.status(200).json(result);
});

// ============================================================
// TOGGLE active
// PATCH /user/coupons/:couponId/toggle-active
// ============================================================
const toggleCouponActive: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id as string;
    const { couponId } = req.params;

    const result = await couponService.toggleCouponActiveInDB({
        couponId: couponId as string,
        userId,
    });

    res.status(200).json(result);
});

// ============================================================
// VALIDATE — customer checkout preview
// POST /coupons/validate
// ============================================================
const validateCoupon: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id as string;
    const payload = req.body;

    const result = await couponService.validateCouponForCartFromDB(
        userId,
        payload
    );

    res.status(200).json(result);
});

export const couponController = {
    createCoupon,
    updateCouponById,
    deleteCouponById,
    getCouponById,
    getAllOrQueryCoupon,
    getAllOrQueryUserCoupon,
    getAllOrQueryAdminCoupon,
    toggleCouponActive,
    validateCoupon,
};