export interface ICompareIdentity {
  user_id?: string | undefined;
  session_id?: string | undefined;
}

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
  user_id?: string | undefined;
  session_id?: string | undefined;
  meal_id: string;
}

export interface IMergeGuestComparePayload {
  user_id: string;
  session_id: string;
}