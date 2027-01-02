// src/modules/coupon/coupon.interface.ts

export type DiscountType = "PERCENTAGE" | "FIXED";

// ---------- GET ALL — PUBLIC (browse active coupons) ----------
export interface IGetAllOrQueryCouponPayload {
    search: string | undefined;
    code: string | undefined;
    is_platform: boolean | undefined;   // true → only platform-wide
    provider_id: string | undefined;    // filter by specific provider
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

// ---------- GET ALL — PROVIDER (own coupons) ----------
export interface IGetAllOrQueryProviderCouponPayload {
    search: string | undefined;
    code: string | undefined;
    is_active: boolean | undefined;
    is_platform: boolean | undefined;
    provider_id: string | undefined;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

// ---------- GET ALL — ADMIN (all coupons) ----------
export interface IGetAllOrQueryAdminCouponPayload {
    search: string | undefined;
    code: string | undefined;
    is_active: boolean | undefined;
    is_platform: boolean | undefined;
    provider_id: string | undefined;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

// ---------- CREATE ----------
export interface ICreateCouponPayload {
    code: string;
    description?: string;

    discount_type: DiscountType;
    discount_value: number | string;

    min_order_amount?: number | string | null;
    max_discount?: number | string | null;

    start_date: string | Date;
    end_date: string | Date;

    usage_limit?: number | string | null;
    per_user_limit?: number | string;
    can_stack_with_product_discount?: boolean;
    is_active?: boolean;

    // scope — PROVIDER দিলে ignore/force হবে নিজের id দিয়ে
    meal_id?: string | null;
    provider_id?: string | null;
}

// ---------- UPDATE ----------
export interface IUpdateCouponPayload {
    description?: string;

    discount_type?: DiscountType;
    discount_value?: number | string;

    min_order_amount?: number | string | null;
    max_discount?: number | string | null;

    start_date?: string | Date;
    end_date?: string | Date;

    usage_limit?: number | string | null;
    per_user_limit?: number | string;
    can_stack_with_product_discount?: boolean;
    is_active?: boolean;

    // ADMIN only
    meal_id?: string | null;
    provider_id?: string | null;
}

// ---------- VALIDATE ----------
export interface IValidateCouponPayload {
    code: string;
    cartItems: Array<{
        meal_id: string;
        quantity: number;
    }>;
}