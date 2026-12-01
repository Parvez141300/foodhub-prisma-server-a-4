export interface IGetAllOrQueryMealPayload {
    search: string | undefined;
    category: string | undefined;
    cuisine: string | undefined;
    dietery: string | undefined;
    minPrice: number | undefined;
    maxPrice: number | undefined;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}