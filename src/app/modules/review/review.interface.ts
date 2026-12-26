export interface IGetReviewsPayload {
    search?: string;
    sort_by?: "newest" | "oldest" | "highest" | "lowest" | string;
    page: number;
    limit: number;
    skip: number;
}

export interface ICreateReviewPayload {
    author_id: string;
    meal_id?: string; // optional — derived from parent when replying
    rating?: number | null;
    comment: string;
    parent_id?: string | null;
}

export interface IUpdateReviewPayload {
    comment?: string;
    rating?: number | null;
}