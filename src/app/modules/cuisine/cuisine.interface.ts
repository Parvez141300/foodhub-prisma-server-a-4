export interface IGetAllOrQueryCuisinePayload {
    search: string;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

export interface ICreateCuisinePayload {
    name: string;
}

export interface IUpdateCuisinePayload {
    name?: string;
}