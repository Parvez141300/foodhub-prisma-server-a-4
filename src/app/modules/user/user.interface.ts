export interface IGetAllOrQueryUserPayload {
    search: string | undefined;
    role: string | undefined;
    is_active: string | undefined;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
}