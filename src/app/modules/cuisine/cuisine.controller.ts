import { RequestHandler } from "express";
import { cuisineService } from "./cuisine.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";

const getAllOrQueryCuisine: RequestHandler = catchAsync(async (req, res) => {
    const search = req.query.search ? req.query.search as string : "";

    const { page, limit, skip, sort_by, sort_order } = paginationAndSortingHelper(req.query);

    const result = await cuisineService.getAllOrQueryCuisineFromDB({
        search,
        page,
        limit,
        skip,
        sort_by,
        sort_order
    });
    res.status(200).json(result);
});

const createCuisine: RequestHandler = async (req, res) => {
    try {
        const payload = req.body;
        const result = await cuisineService.createCuisineInDB(payload);
        res.status(201).json(result);
    } catch (error: any) {
        res.status(500).json({ message: error.message || "Internal server error" });
    }
}

const deleteCuisine: RequestHandler = async (req, res) => {
    try {
        const { cuisineId } = req.params;
        const cuisine_id = cuisineId as string;
        const result = await cuisineService.deleteCuisineFromDB(cuisine_id);
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ message: "Internal server error" });
    }
}

export const cuisineController = {
    getAllOrQueryCuisine,
    createCuisine,
    deleteCuisine,
}

