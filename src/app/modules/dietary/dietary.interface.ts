export interface IGetAllOrQueryDietaryPayload {
    search: string;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}

export interface ICreateDietaryPayload {
    name: string;
}

export interface IUpdateDietaryPayload {
    name?: string;
}