export interface IGetAllOrQueryUserCartPayload {
    search: string;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

export interface IDeleteUserCartItemPayload {
    cart_id: string;
    user_id: string;
    meal_id: string;
}