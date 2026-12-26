export interface IGetAllOrQueryComparePayload {
  search?: string;
  page: number;
  limit: number;
  skip: number;
  sort_by: string;
  sort_order: "asc" | "desc" | string;
}

export interface IDeleteCompareItemPayload {
  compare_id: string;
  session_id: string;
  meal_id: string;
}