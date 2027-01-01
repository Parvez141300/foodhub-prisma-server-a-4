export interface IGetAllOrQueryMealPayload {
    search: string | undefined;
    category: string | undefined;
    cuisine: string | undefined;
    dietery: string | undefined;
    minPrice: number | undefined;
    maxPrice: number | undefined;
    is_available: boolean | undefined;
    is_featured: boolean | undefined;
    is_official: boolean | undefined;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

// meal.interface.ts
export interface IGetAllOrQueryProviderMealPayload {
    search: string | undefined;
    category: string | undefined;
    cuisine: string | undefined;
    dietery: string | undefined;
    minPrice: number | undefined;
    maxPrice: number | undefined;
    is_available: boolean | undefined;
    is_featured: boolean | undefined;
    is_official: boolean | undefined;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

export interface IGetAllOrQueryAdminMealPayload {
    search: string | undefined;
    category: string | undefined;
    cuisine: string | undefined;
    dietery: string | undefined;
    minPrice: number | undefined;
    maxPrice: number | undefined;
    is_available: boolean | undefined;
    is_featured: boolean | undefined;
    is_official: boolean | undefined;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

// meal.interface.ts

// meal.interface.ts

export interface IMealImageInput {
    image_url: string;
    alt_text?: string;
    sort_order?: number;
}

export interface IUpdateMealImagePayload {
    id?: string;           // present → update; absent → create new
    image_url: string;
    alt_text?: string;
    sort_order?: number;
}

export interface ICreateMealPayload {
    category_id: string;
    cuisine_id: string;
    dietery_id: string;

    title: string;
    slug?: string;
    description: string;

    price: number | string;
    discount_price?: number | string | null;
    discount_start?: string | Date | null;   // 🆕
    discount_end?: string | Date | null;     // 🆕

    stock: number | string;
    sku?: string;
    is_available?: boolean;
    is_featured?: boolean;

    delivery_fee?: number | string;
    delivery_time?: string;

    image_url: string;
    images?: IMealImageInput[];
    tags?: string[];
}

export interface IUpdateMealPayload {
    category_id?: string;
    cuisine_id?: string;
    dietery_id?: string;

    title?: string;
    slug?: string;
    description?: string;
    image_url?: string;

    price?: number | string;
    discount_price?: number | string | null;
    discount_start?: string | Date | null;   // 🆕
    discount_end?: string | Date | null;     // 🆕

    stock?: number | string;
    sku?: string | null;
    is_available?: boolean | string;
    is_featured?: boolean | string;

    delivery_fee?: number | string;
    delivery_time?: string | null;

    tags?: string[];
    images?: IUpdateMealImagePayload[];
}