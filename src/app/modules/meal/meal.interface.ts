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
    dietery_id: string;          // 🔧 was "dietary_id" — aligned with DB

    title: string;
    slug?: string;               // 🔧 optional — auto-generated from title
    description: string;

    price: number | string;
    discount_price?: number | string | null;
    discount_start?: string | Date | null;
    discount_end?: string | Date | null;

    stock: number | string;
    sku?: string;
    is_available?: boolean;
    is_featured?: boolean;
    // 🔧 removed is_official — always server-controlled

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
    slug?: string;                     // 🔧 added
    description?: string;
    image_url?: string;

    price?: number | string;
    discount_price?: number | string | null;   // 🔧 added
    discount_start?: string | Date | null;     // 🔧 added
    discount_end?: string | Date | null;       // 🔧 added

    stock?: number | string;
    sku?: string | null;               // 🔧 added
    is_available?: boolean | string;
    is_featured?: boolean | string;

    delivery_fee?: number | string;    // 🔧 added
    delivery_time?: string | null;     // 🔧 added

    tags?: string[];                   // 🔧 added
    images?: IUpdateMealImagePayload[];
}