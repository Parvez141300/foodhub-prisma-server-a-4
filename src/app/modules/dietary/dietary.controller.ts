import { RequestHandler } from "express";
import { dietaryService } from "./dietary.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";

const getAllOrQueryDietary: RequestHandler = catchAsync(async (req, res) => {
    const search = req.query.search ? req.query.search as string : "";

    const { page, limit, skip, sort_by, sort_order } = paginationAndSortingHelper(req.query);

    const result = await dietaryService.getAllOrQueryDietaryFromDB({
        search,
        page,
        limit,
        skip,
        sort_by,
        sort_order
    });
    res.status(200).json(result);
});

const createDietary: RequestHandler = async (req, res) => {
    try {
        const payload = req.body;
        const result = await dietaryService.createDietaryInDB(payload);
        res.status(201).json(result);
    } catch (error: any) {
        res.status(500).json({ message: error.message || "Internal server error" });
    }
}

const deleteDietary: RequestHandler = async (req, res) => {
    try {
        const { dietaryId } = req.params;
        const dietary_id = dietaryId as string;
        const result = await dietaryService.deleteDieteryFromDB(dietary_id);
        res.status(201).json(result);
    } catch (error: any) {
        res.status(500).json({ message: error.message || "Internal server error" });
    }
}

export const dietaryController = {
    getAllOrQueryDietary,
    createDietary,
    deleteDietary,
}