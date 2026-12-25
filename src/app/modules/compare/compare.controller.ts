import { RequestHandler } from "express";
import { compareService } from "./compare.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";

const getAllOrQueryUserCompare: RequestHandler = catchAsync(
    async (req, res) => {
        const userId = req.user?.id;
        const search = req.query.search;
        const { page, limit, skip, sort_by, sort_order } =
            paginationAndSortingHelper(req.query);

        const result = await compareService.getAllOrQueryUserCompareFromDB(
            userId as string,
            {
                search: search as string,
                page,
                limit,
                skip,
                sort_by,
                sort_order,
            }
        );

        // Matches the cart controller's response status for consistency
        res.status(201).json(result);
    }
);

const createCompare: RequestHandler = catchAsync(async (req, res) => {
    const payload = req.body;
    const result = await compareService.createCompareInDB(payload);
    res.status(200).json(result);
});

const deleteCompareItem: RequestHandler = catchAsync(async (req, res) => {
    const { compareId } = req.params;
    const userId = req.user?.id;
    const { meal_id } = req.body;

    const result = await compareService.deleteCompareItemFromDB({
        compare_id: compareId as string,
        user_id: userId as string,
        meal_id,
    });
    res.status(200).json(result);
});

export const compareController = {
    getAllOrQueryUserCompare,
    createCompare,
    deleteCompareItem,
};