export interface IGetAllOrQueryUserComparePayload {
    search?: string;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: "asc" | "desc" | string;
}

export interface IDeleteUserCompareItemPayload {
    compare_id: string;
    user_id: string;
    meal_id: string;
}