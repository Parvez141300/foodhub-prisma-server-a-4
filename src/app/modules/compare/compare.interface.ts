export interface ICompareIdentity {
  user_id?: string;
  session_id?: string;
}

export interface IGetAllOrQueryComparePayload {
  search?: string;
  page: number;
  limit: number;
  skip: number;
  sort_by: string;
  sort_order: "asc" | "desc";
}

export interface IDeleteCompareItemPayload {
  compare_id: string;
  user_id?: string;
  session_id?: string;
  meal_id: string;
}

export interface IMergeGuestComparePayload {
  user_id: string;
  session_id: string;
}