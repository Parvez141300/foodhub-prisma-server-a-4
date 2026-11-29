import { Order_Status, Payment_Gateway, Payment_Status } from "../../../generated/prisma/enums";

export interface IGetAllOrQueryOrderPayload {
    search: string;
    page: number;
    limit: number;
    skip: number;
    sort_by: string;
    sort_order: string;
    order_status: Order_Status;
    payment_status: Payment_Status;
    payment_gateway: Payment_Gateway;
}