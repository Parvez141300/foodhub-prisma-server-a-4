// src/modules/coupon/coupon.service.ts   ← meal-এর সাথে same depth
// (src/app/modules/coupon/ থেকে চালালে path: ../../../shared/prisma)
// ⚠️ meal.service এর path অনুযায়ী adjust

import { UserRole } from "../../../generated/prisma/enums";
import { CouponUncheckedUpdateInput, CouponWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import {
    ICreateCouponPayload,
    IGetAllOrQueryAdminCouponPayload,
    IGetAllOrQueryCouponPayload,
    IGetAllOrQueryProviderCouponPayload,
    IUpdateCouponPayload,
    IValidateCouponPayload,
} from "./coupon.interface";

// ============================================================
// Constants & helpers
// ============================================================
const ALLOWED_COUPON_SORTS = [
    "created_at",
    "updated_at",
    "start_date",
    "end_date",
    "used_count",
    "discount_value",
] as const;

type DiscountType = "PERCENTAGE" | "FIXED";

const normalizeCode = (code: string) => code.trim().toUpperCase();

const validateCode = (code: string): string => {
    const c = normalizeCode(code);
    if (!/^[A-Z0-9_-]{3,30}$/.test(c)) {
        throw new Error("Code must be 3-30 chars (A-Z, 0-9, _ or -)");
    }
    return c;
};

const parseDate = (v: unknown, field: string): Date => {
    if (v === undefined || v === null || v === "") {
        throw new Error(`${field} is required`);
    }
    const d = new Date(v as string | Date);
    if (Number.isNaN(d.getTime())) throw new Error(`Invalid ${field}`);
    return d;
};

const toNum = (v: unknown): number | undefined => {
    if (v === undefined || v === null || v === "") return undefined;
    const n = Number(v);
    return Number.isFinite(n) ? n : undefined;
};

const isDiscountType = (v: unknown): v is DiscountType =>
    v === "PERCENTAGE" || v === "FIXED";

const assertDiscountShape = (
    type: DiscountType,
    value: number,
    maxDiscount: number | null | undefined
) => {
    if (!Number.isFinite(value) || value <= 0) {
        throw new Error("discount_value must be a positive number");
    }
    if (type === "PERCENTAGE" && value > 100) {
        throw new Error("Percentage discount cannot exceed 100");
    }
    if (maxDiscount !== null && maxDiscount !== undefined) {
        if (type !== "PERCENTAGE") {
            throw new Error("max_discount only applies to PERCENTAGE coupons");
        }
        if (!Number.isFinite(maxDiscount) || maxDiscount <= 0) {
            throw new Error("max_discount must be > 0");
        }
    }
};

const isOwnerOrAdmin = (
    couponProviderId: string | null,
    userId: string,
    role: UserRole
) => role === UserRole.ADMIN || couponProviderId === userId;

const safeSort = (
    sort_by: string,
    sort_order: string
): Record<string, "asc" | "desc"> => {
    const field = (ALLOWED_COUPON_SORTS as readonly string[]).includes(sort_by)
        ? sort_by
        : "created_at";
    const order = (sort_order ?? "desc").toLowerCase() === "asc" ? "asc" : "desc";
    return { [field]: order };
};

// ============================================================
// CREATE
// ============================================================
const createCouponIntoDB = async (
    user_id: string,
    payload: ICreateCouponPayload
) => {
    const user = await prisma.user.findUnique({
        where: { id: user_id },
        select: { id: true, role: true },
    });
    if (!user) throw new Error("User can't be found to create coupon");
    if (user.role !== UserRole.ADMIN && user.role !== UserRole.PROVIDER) {
        throw new Error("Only ADMIN or PROVIDER can create coupons");
    }

    if (!payload?.code || typeof payload.code !== "string") {
        throw new Error("Coupon code is required");
    }
    const code = validateCode(payload.code);
    const existingCode = await prisma.coupon.findUnique({
        where: { code },
        select: { id: true },
    });
    if (existingCode) throw new Error(`Coupon code "${code}" is already in use`);

    if (!isDiscountType(payload.discount_type)) {
        throw new Error("discount_type must be PERCENTAGE or FIXED");
    }
    const discount_value = Number(payload.discount_value);
    const max_discount = toNum(payload.max_discount) ?? null;
    assertDiscountShape(payload.discount_type, discount_value, max_discount);

    const start_date = parseDate(payload.start_date, "start_date");
    const end_date = parseDate(payload.end_date, "end_date");
    if (end_date <= start_date) {
        throw new Error("end_date must be after start_date");
    }
    if (end_date <= new Date()) {
        throw new Error("end_date must be in the future");
    }

    const min_order_amount = toNum(payload.min_order_amount) ?? null;
    if (min_order_amount !== null && min_order_amount < 0) {
        throw new Error("min_order_amount must be >= 0");
    }

    const usage_limit = toNum(payload.usage_limit) ?? null;
    if (usage_limit !== null && usage_limit < 1) {
        throw new Error("usage_limit must be >= 1");
    }

    const per_user_limit = toNum(payload.per_user_limit) ?? 1;
    if (per_user_limit < 1) {
        throw new Error("per_user_limit must be >= 1");
    }

    let provider_id: string | null = payload.provider_id ?? null;
    let meal_id: string | null = payload.meal_id ?? null;

    if (user.role === UserRole.PROVIDER) {
        if (payload.provider_id && payload.provider_id !== user.id) {
            throw new Error("Providers can only create coupons for themselves");
        }
        provider_id = user.id;

        if (meal_id) {
            const meal = await prisma.meal.findUnique({
                where: { id: meal_id },
                select: { id: true, provider_id: true },
            });
            if (!meal) throw new Error("Meal not found");
            if (meal.provider_id !== user.id) {
                throw new Error("You can only create a coupon for your own meal");
            }
        }
    } else {
        if (meal_id) {
            const meal = await prisma.meal.findUnique({
                where: { id: meal_id },
                select: { id: true, provider_id: true },
            });
            if (!meal) throw new Error("Meal not found");
            if (provider_id && meal.provider_id !== provider_id) {
                throw new Error("Meal does not belong to the specified provider");
            }
            provider_id = meal.provider_id;
        } else if (provider_id) {
            const provider = await prisma.user.findUnique({
                where: { id: provider_id },
                select: { id: true },
            });
            if (!provider) throw new Error("Provider not found");
        }
    }

    return prisma.coupon.create({
        data: {
            code,
            description: payload.description?.trim() || null,
            discount_type: payload.discount_type,
            discount_value,
            min_order_amount,
            max_discount,
            start_date,
            end_date,
            is_active: payload.is_active ?? true,
            usage_limit,
            per_user_limit,
            can_stack_with_product_discount:
                payload.can_stack_with_product_discount ?? true,
            meal_id,
            provider_id,
        },
        include: {
            meal: { select: { id: true, title: true } },
        },
    });
};

// ============================================================
// UPDATE
// ============================================================
const updateCouponByIdInDB = async ({
    couponId,
    userId,
    payload,
}: {
    couponId: string;
    userId: string;
    payload: IUpdateCouponPayload;
}) => {
    const couponData = await prisma.coupon.findUnique({
        where: { id: couponId },
    });
    if (!couponData) throw new Error("Coupon does not exist");

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
    });
    if (!user) throw new Error("User not found");

    if (!isOwnerOrAdmin(couponData.provider_id, userId, user.role as UserRole)) {
        throw new Error("You are not authorized to update this coupon");
    }

    const data: CouponUncheckedUpdateInput = {};

    if (payload.description !== undefined) {
        data.description = payload.description?.trim() || null;
    }

    let finalType: DiscountType = couponData.discount_type as DiscountType;
    if (payload.discount_type !== undefined) {
        if (!isDiscountType(payload.discount_type)) {
            throw new Error("discount_type must be PERCENTAGE or FIXED");
        }
        finalType = payload.discount_type;
        data.discount_type = payload.discount_type;
    }

    let finalValue: number = couponData.discount_value;
    if (payload.discount_value !== undefined) {
        const v = Number(payload.discount_value);
        if (!Number.isFinite(v) || v <= 0) {
            throw new Error("discount_value must be > 0");
        }
        finalValue = v;
        data.discount_value = v;
    }

    let finalMaxDiscount: number | null = couponData.max_discount;
    if (payload.max_discount !== undefined) {
        if (payload.max_discount === null || payload.max_discount === "") {
            finalMaxDiscount = null;
            data.max_discount = null;
        } else {
            const v = Number(payload.max_discount);
            if (!Number.isFinite(v) || v <= 0) {
                throw new Error("max_discount must be > 0");
            }
            finalMaxDiscount = v;
            data.max_discount = v;
        }
    }
    assertDiscountShape(finalType, finalValue, finalMaxDiscount);

    let finalStart: Date = couponData.start_date;
    let finalEnd: Date = couponData.end_date;

    if (payload.start_date !== undefined) {
        finalStart = parseDate(payload.start_date, "start_date");
        data.start_date = finalStart;
    }
    if (payload.end_date !== undefined) {
        finalEnd = parseDate(payload.end_date, "end_date");
        data.end_date = finalEnd;
        if (finalEnd <= new Date()) {
            throw new Error("end_date must be in the future");
        }
    }
    if (finalEnd <= finalStart) {
        throw new Error("end_date must be after start_date");
    }

    if (payload.min_order_amount !== undefined) {
        if (payload.min_order_amount === null || payload.min_order_amount === "") {
            data.min_order_amount = null;
        } else {
            const v = Number(payload.min_order_amount);
            if (!Number.isFinite(v) || v < 0) {
                throw new Error("min_order_amount must be >= 0");
            }
            data.min_order_amount = v;
        }
    }

    if (payload.usage_limit !== undefined) {
        if (payload.usage_limit === null || payload.usage_limit === "") {
            data.usage_limit = null;
        } else {
            const v = Number(payload.usage_limit);
            if (!Number.isFinite(v) || v < 1) {
                throw new Error("usage_limit must be >= 1");
            }
            if (v < couponData.used_count) {
                throw new Error(
                    `usage_limit cannot be less than already-used count (${couponData.used_count})`
                );
            }
            data.usage_limit = v;
        }
    }

    if (payload.per_user_limit !== undefined) {
        const v = Number(payload.per_user_limit);
        if (!Number.isFinite(v) || v < 1) {
            throw new Error("per_user_limit must be >= 1");
        }
        data.per_user_limit = v;
    }

    if (payload.is_active !== undefined) data.is_active = payload.is_active;
    if (payload.can_stack_with_product_discount !== undefined) {
        data.can_stack_with_product_discount =
            payload.can_stack_with_product_discount;
    }

    if (payload.provider_id !== undefined || payload.meal_id !== undefined) {
        if (user.role !== UserRole.ADMIN) {
            const sameProvider =
                payload.provider_id === undefined ||
                payload.provider_id === couponData.provider_id;
            const sameMeal =
                payload.meal_id === undefined ||
                payload.meal_id === couponData.meal_id;
            if (!sameProvider || !sameMeal) {
                throw new Error("Only admin can change coupon scope");
            }
        } else {
            let nextProviderId =
                payload.provider_id !== undefined
                    ? payload.provider_id
                    : couponData.provider_id;
            let nextMealId =
                payload.meal_id !== undefined
                    ? payload.meal_id
                    : couponData.meal_id;

            if (nextMealId) {
                const meal = await prisma.meal.findUnique({
                    where: { id: nextMealId },
                    select: { provider_id: true },
                });
                if (!meal) throw new Error("Meal not found");
                if (nextProviderId && meal.provider_id !== nextProviderId) {
                    throw new Error("Meal does not belong to the specified provider");
                }
                nextProviderId = meal.provider_id;
            } else if (nextProviderId) {
                const provider = await prisma.user.findUnique({
                    where: { id: nextProviderId },
                    select: { id: true },
                });
                if (!provider) throw new Error("Provider not found");
            }

            data.provider_id = nextProviderId;
            data.meal_id = nextMealId;
        }
    }

    if (Object.keys(data).length === 0) {
        throw new Error("No fields to update");
    }

    return prisma.coupon.update({
        where: { id: couponId },
        data,
        include: {
            meal: { select: { id: true, title: true } },
        },
    });
};

// ============================================================
// DELETE
// ============================================================
const deleteCouponByIdInDB = async ({
    couponId,
    userId,
}: {
    couponId: string;
    userId: string;
}) => {
    const couponData = await prisma.coupon.findUnique({
        where: { id: couponId },
        select: { id: true, provider_id: true, used_count: true },
    });
    if (!couponData) throw new Error("Coupon does not exist");

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
    });
    if (!user) throw new Error("User not found");

    if (!isOwnerOrAdmin(couponData.provider_id, userId, user.role as UserRole)) {
        throw new Error("You are not authorized to delete this coupon");
    }

    if (couponData.used_count > 0) {
        throw new Error(
            "Cannot delete a used coupon — deactivate it instead (is_active = false)"
        );
    }

    return prisma.coupon.delete({ where: { id: couponId } });
};

// ============================================================
// GET ONE
// ============================================================
const getCouponByIdFromDB = async (couponId: string, userId: string) => {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
    });
    if (!user) throw new Error("User not found");

    const coupon = await prisma.coupon.findUnique({
        where: { id: couponId },
        include: {
            meal: { select: { id: true, title: true } },
            _count: { select: { usages: true } },
        },
    });
    if (!coupon) throw new Error("Coupon does not exist");

    if (!isOwnerOrAdmin(coupon.provider_id, userId, user.role as UserRole)) {
        throw new Error("You are not authorized to view this coupon");
    }

    return coupon;
};

// ============================================================
// GET ALL — PUBLIC
// ============================================================
const getAllOrQueryCouponFromDB = async (
    payload: IGetAllOrQueryCouponPayload
) => {
    const {
        search,
        code,
        is_platform,
        provider_id,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    } = payload;

    const addCondition: CouponWhereInput[] = [];
    const now = new Date();

    addCondition.push({ is_active: true });
    addCondition.push({ start_date: { lte: now } });
    addCondition.push({ end_date: { gte: now } });

    if (search) {
        addCondition.push({
            OR: [
                { code: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
            ],
        });
    }
    if (code) {
        addCondition.push({ code: { equals: normalizeCode(code) } });
    }
    if (provider_id) {
        addCondition.push({ provider_id });
    }
    if (is_platform !== undefined) {
        addCondition.push({
            provider_id: is_platform ? null : { not: null },
        });
    }

    const where: CouponWhereInput = { AND: addCondition };

    const [result, totalItems] = await Promise.all([
        prisma.coupon.findMany({
            where,
            skip,
            take: limit,
            orderBy: safeSort(sort_by, sort_order),
            include: {
                meal: { select: { id: true, title: true } },
            },
        }),
        prisma.coupon.count({ where }),
    ]);

    return {
        data: result,
        pagination: {
            totalItems,
            currentPage: page,
            limit,
            totalPages: Math.ceil(totalItems / limit),
        },
    };
};

// ============================================================
// GET ALL — PROVIDER (own)
// ============================================================
const getAllOrQueryUserCouponFromDB = async (
    providerId: string,
    payload: IGetAllOrQueryProviderCouponPayload
) => {
    const {
        search,
        code,
        is_active,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    } = payload;

    const userData = await prisma.user.findUnique({
        where: { id: providerId },
        select: { id: true, role: true },
    });
    if (!userData) throw new Error("This user does not exist");

    const addCondition: CouponWhereInput[] = [];

    if (search) {
        addCondition.push({
            OR: [
                { code: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
            ],
        });
    }
    if (code) {
        addCondition.push({ code: { equals: normalizeCode(code) } });
    }
    if (is_active !== undefined) {
        addCondition.push({ is_active });
    }

    const where: CouponWhereInput = {
        provider_id: providerId,
        AND: addCondition,
    };

    const [result, totalItems] = await Promise.all([
        prisma.coupon.findMany({
            where,
            skip,
            take: limit,
            orderBy: safeSort(sort_by, sort_order),
            include: {
                meal: { select: { id: true, title: true } },
                _count: { select: { usages: true } },
            },
        }),
        prisma.coupon.count({ where }),
    ]);

    return {
        data: result,
        pagination: {
            totalItems,
            currentPage: page,
            limit,
            totalPages: Math.ceil(totalItems / limit),
        },
    };
};

// ============================================================
// GET ALL — ADMIN
// ============================================================
const getAllOrQueryAdminCouponFromDB = async (
    payload: IGetAllOrQueryAdminCouponPayload
) => {
    const {
        search,
        code,
        is_active,
        is_platform,
        provider_id,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    } = payload;

    const addCondition: CouponWhereInput[] = [];

    if (search) {
        addCondition.push({
            OR: [
                { code: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
            ],
        });
    }
    if (code) {
        addCondition.push({ code: { equals: normalizeCode(code) } });
    }
    if (is_active !== undefined) {
        addCondition.push({ is_active });
    }
    if (provider_id) {
        addCondition.push({ provider_id });
    }
    if (is_platform !== undefined) {
        addCondition.push({
            provider_id: is_platform ? null : { not: null },
        });
    }

    const where: CouponWhereInput = { AND: addCondition };

    const [result, totalItems] = await Promise.all([
        prisma.coupon.findMany({
            where,
            skip,
            take: limit,
            orderBy: safeSort(sort_by, sort_order),
            include: {
                meal: { select: { id: true, title: true } },
                _count: { select: { usages: true } },
            },
        }),
        prisma.coupon.count({ where }),
    ]);

    return {
        data: result,
        pagination: {
            totalItems,
            currentPage: page,
            limit,
            totalPages: Math.ceil(totalItems / limit),
        },
    };
};

// ============================================================
// TOGGLE active
// ============================================================
const toggleCouponActiveInDB = async ({
    couponId,
    userId,
}: {
    couponId: string;
    userId: string;
}) => {
    const coupon = await prisma.coupon.findUnique({
        where: { id: couponId },
        select: { id: true, is_active: true, provider_id: true },
    });
    if (!coupon) throw new Error("Coupon does not exist");

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
    });
    if (!user) throw new Error("User not found");

    if (!isOwnerOrAdmin(coupon.provider_id, userId, user.role as UserRole)) {
        throw new Error("You are not authorized to update this coupon");
    }

    return prisma.coupon.update({
        where: { id: couponId },
        data: { is_active: !coupon.is_active },
    });
};

// ============================================================
// VALIDATE
// ============================================================
const validateCouponForCartFromDB = async (
    userId: string,
    payload: IValidateCouponPayload
) => {
    const cartItems = payload?.cartItems ?? [];

    const fail = (reason: string, subtotal = 0) => ({
        valid: false,
        reason,
        discount_amount: 0,
        subtotal,
        final_amount: subtotal,
        coupon: null as null | {
            id: string;
            code: string;
            description: string | null;
            discount_type: DiscountType;
            discount_value: number;
        },
    });

    if (!cartItems.length) return fail("Cart is empty");
    if (!payload?.code || typeof payload.code !== "string") {
        return fail("Coupon code is required");
    }

    const code = normalizeCode(payload.code);

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon) return fail("Invalid coupon code");
    if (!coupon.is_active) return fail("Coupon is not active");

    const now = new Date();
    if (now < coupon.start_date) return fail("Coupon has not started yet");
    if (now > coupon.end_date) return fail("Coupon has expired");

    if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) {
        return fail("Coupon usage limit reached");
    }

    const userUsage = await prisma.couponUsage.count({
        where: { coupon_id: coupon.id, user_id: userId },
    });
    if (userUsage >= coupon.per_user_limit) {
        return fail("You have already used this coupon");
    }

    const mealIds = [...new Set(cartItems.map((i) => i.meal_id).filter(Boolean))];
    if (!mealIds.length) return fail("Cart is empty");

    const meals = await prisma.meal.findMany({
        where: { id: { in: mealIds } },
        select: {
            id: true,
            price: true,
            discount_price: true,
            discount_start: true,
            discount_end: true,
            provider_id: true,
            is_available: true,
        },
    });

    // ⚠️ explicit type যাতে `m` implicit any না হয়
    type MealLite = {
        id: string;
        price: number;
        discount_price: number | null;
        discount_start: Date | null;
        discount_end: Date | null;
        provider_id: string;
        is_available: boolean;
    };
    const mealMap = new Map<string, MealLite>(
        meals.map((m: MealLite) => [m.id, m])
    );

    type Enriched = {
        meal_id: string;
        quantity: number;
        originalPrice: number;
        effectivePrice: number;
        hasActiveMealDiscount: boolean;
        provider_id: string;
    };
    const enriched: Enriched[] = [];

    for (const it of cartItems) {
        const meal = mealMap.get(it.meal_id);
        if (!meal) return fail(`Meal "${it.meal_id}" not found`);
        if (!meal.is_available) return fail("One of the meals is not available");

        const qty = Number(it.quantity);
        if (!Number.isFinite(qty) || qty < 1) {
            return fail("Invalid quantity");
        }

        const mealDiscountActive =
            meal.discount_price !== null &&
            meal.discount_price < meal.price &&
            (!meal.discount_start || meal.discount_start <= now) &&
            (!meal.discount_end || meal.discount_end >= now);

        enriched.push({
            meal_id: it.meal_id,
            quantity: qty,
            originalPrice: meal.price,
            effectivePrice: mealDiscountActive
                ? (meal.discount_price as number)
                : meal.price,
            hasActiveMealDiscount: mealDiscountActive,
            provider_id: meal.provider_id,
        });
    }

    if (coupon.meal_id) {
        const hasMatch = enriched.some((it) => it.meal_id === coupon.meal_id);
        if (!hasMatch) {
            return fail("Coupon is not applicable to items in your cart");
        }
    }

    if (coupon.provider_id) {
        const allMatch = enriched.every(
            (it) => it.provider_id === coupon.provider_id
        );
        if (!allMatch) {
            return fail("Coupon only applies to this provider's meals");
        }
    }

    const subtotalEffective = enriched.reduce(
        (sum, it) => sum + it.effectivePrice * it.quantity,
        0
    );
    const subtotalOriginal = enriched.reduce(
        (sum, it) => sum + it.originalPrice * it.quantity,
        0
    );

    if (
        !coupon.can_stack_with_product_discount &&
        enriched.some((it) => it.hasActiveMealDiscount)
    ) {
        return fail(
            "Coupon cannot be combined with meal discounts",
            subtotalEffective
        );
    }

    const baseSubtotal = coupon.can_stack_with_product_discount
        ? subtotalEffective
        : subtotalOriginal;

    if (
        coupon.min_order_amount !== null &&
        baseSubtotal < coupon.min_order_amount
    ) {
        return fail(
            `Minimum order amount ৳${coupon.min_order_amount} required (current: ৳${baseSubtotal})`,
            subtotalEffective
        );
    }

    let discount_amount = 0;
    if (coupon.discount_type === "PERCENTAGE") {
        discount_amount = Math.floor((baseSubtotal * coupon.discount_value) / 100);
        if (coupon.max_discount !== null && discount_amount > coupon.max_discount) {
            discount_amount = coupon.max_discount;
        }
    } else {
        discount_amount = Math.min(coupon.discount_value, baseSubtotal);
    }

    const final_amount = Math.max(0, subtotalEffective - discount_amount);

    return {
        valid: true,
        reason: null as string | null,
        discount_amount,
        subtotal: subtotalEffective,
        final_amount,
        coupon: {
            id: coupon.id,
            code: coupon.code,
            description: coupon.description,
            discount_type: coupon.discount_type as DiscountType,
            discount_value: coupon.discount_value,
        },
    };
};

// ============================================================
// Export
// ============================================================
export const couponService = {
    createCouponIntoDB,
    updateCouponByIdInDB,
    deleteCouponByIdInDB,
    getCouponByIdFromDB,
    getAllOrQueryCouponFromDB,
    getAllOrQueryUserCouponFromDB,
    getAllOrQueryAdminCouponFromDB,
    toggleCouponActiveInDB,
    validateCouponForCartFromDB,
};