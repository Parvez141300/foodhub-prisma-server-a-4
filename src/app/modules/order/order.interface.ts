export interface IGetAllOrQueryOrderPayload {
    search: string;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
    order_status?: string;
    payment_status?: string;
    payment_gateway?: string;
}