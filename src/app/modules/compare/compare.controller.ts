import { RequestHandler, Request } from "express";
import { compareService } from "./compare.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";

/**
 * Extract session_id from body or query.
 * Required — if missing, throw (caught by catchAsync → 500).
 */
const getSessionId = (req: Request): string => {
  const session_id =
    (req.body?.session_id as string | undefined) ??
    (req.query?.session_id as string | undefined);
  if (!session_id) {
    throw new Error("session_id is required");
  }
  return session_id;
};

// ============================================================
// GET /compare
// ============================================================
const getAllOrQueryCompare: RequestHandler = catchAsync(async (req, res) => {
  const session_id = getSessionId(req);
  const search = req.query.search;
  const { page, limit, skip, sort_by, sort_order } =
    paginationAndSortingHelper(req.query);

  const result = await compareService.getAllOrQueryCompareFromDB(session_id, {
    search: search as string,
    page,
    limit,
    skip,
    sort_by,
    sort_order,
  });

  res.status(200).json(result);
});

// ============================================================
// POST /compare
// ============================================================
const createCompare: RequestHandler = catchAsync(async (req, res) => {
  const session_id = getSessionId(req);
  const { meal_id } = req.body;

  const result = await compareService.createCompareInDB(session_id, {
    meal_id,
  });
  res.status(201).json(result);
});

// ============================================================
// DELETE /compare/:compareId
// ============================================================
const deleteCompareItem: RequestHandler = catchAsync(async (req, res) => {
  const { compareId } = req.params;
  const session_id = getSessionId(req);
  const { meal_id } = req.body;

  const result = await compareService.deleteCompareItemFromDB({
    compare_id: compareId as string,
    session_id,
    meal_id,
  });
  res.status(200).json(result);
});

export const compareController = {
  getAllOrQueryCompare,
  createCompare,
  deleteCompareItem,
};