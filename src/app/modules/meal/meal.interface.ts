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

export interface ICreateMealPayload {
    category_id: string;
    cuisine_id: string;
    dietary_id: string;

    title: string;
    slug: string;
    description: string;

    price: number | string;
    discount_price?: number | string | null;
    discount_start?: string | Date | null;
    discount_end?: string | Date | null;

    stock: number | string;
    sku?: string;
    is_available?: boolean;
    is_featured?: boolean;
    is_official?: boolean;

    delivery_fee?: number | string;
    delivery_time?: string;

    image_url: string;
    images?: IMealImageInput[];
    tags?: string[];
}

export interface IMealImageInput {
    image_url: string;
    alt_text?: string;
    sort_order?: number;
}

export interface IUpdateMealImagePayload {
    id?: string | undefined;        // present → update this row; absent → create new
    image_url: string;
    alt_text?: string | undefined;
    sort_order?: number | undefined;
}

export interface IUpdateMealPayload {
    title?: string | undefined;
    description?: string | undefined;
    image_url?: string | undefined; // thumbnail (separate from carousel!)
    price?: number | string | undefined;
    stock?: number | string | undefined;
    is_available?: boolean | string | undefined;
    is_featured?: boolean | string | undefined;
    category_id?: string | undefined;
    cuisine_id?: string | undefined;
    dietery_id?: string | undefined;
    images?: IUpdateMealImagePayload[] | undefined; // 🆕 carousel
}