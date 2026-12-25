import { RequestHandler } from "express";
import { compareService } from "./compare.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";
import type { Request } from "express";

/**
 * Build the identity object from req:
 * - Authenticated → prefer user_id (ignore session_id)
 * - Guest → use session_id from body/query
 */
const getIdentity = (req: Request) => {
    if (req.user?.id) {
        return { user_id: req.user.id };
    }
    const session_id =
        (req.body?.session_id as string | undefined) ??
        (req.query?.session_id as string | undefined);
    return { session_id };
};

// ============================================================
// GET /compare
// ============================================================
const getAllOrQueryCompare: RequestHandler = catchAsync(async (req, res) => {
    const identity = getIdentity(req);
    const search = req.query.search;
    const { page, limit, skip, sort_by, sort_order } =
        paginationAndSortingHelper(req.query);

    const result = await compareService.getAllOrQueryCompareFromDB(identity, {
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
    const identity = getIdentity(req);
    const { meal_id } = req.body;

    const result = await compareService.createCompareInDB(identity, { meal_id });
    res.status(201).json(result);
});

// ============================================================
// DELETE /compare/:compareId
// ============================================================
const deleteCompareItem: RequestHandler = catchAsync(async (req, res) => {
    const { compareId } = req.params;
    const identity = getIdentity(req);
    const { meal_id } = req.body;

    const result = await compareService.deleteCompareItemFromDB({
        compare_id: compareId as string,
        user_id: identity.user_id,
        session_id: identity.session_id,
        meal_id,
    });
    res.status(200).json(result);
});

// ============================================================
// POST /compare/merge — called after login
// ============================================================
const mergeGuestCompare: RequestHandler = catchAsync(async (req, res) => {
    const { user_id, session_id } = req.body;

    const result = await compareService.mergeGuestCompareIntoUserInDB({
        user_id,
        session_id,
    });
    res.status(200).json(result);
});

export const compareController = {
    getAllOrQueryCompare,
    createCompare,
    deleteCompareItem,
    mergeGuestCompare,
};