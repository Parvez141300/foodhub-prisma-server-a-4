import { RequestHandler } from "express";
import { dietaryService } from "./dietary.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";
import { IUpdateDietaryPayload } from "./dietary.interface";

const getAllOrQueryDietary: RequestHandler = catchAsync(async (req, res) => {
    const search = req.query.search ? req.query.search as string : "";

    const { page, limit, skip, sort_by, sort_order } = paginationAndSortingHelper(req.query);

    const result = await dietaryService.getAllOrQueryDietaryFromDB({
        search,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    });
    res.status(200).json(result);
});

const createDietary: RequestHandler = catchAsync(async (req, res) => {
    const creator_id = req.user?.id as string;
    const payload = req.body;
    const result = await dietaryService.createDietaryIntoDB(creator_id, payload);
    res.status(201).json(result);
});

const updateDietary: RequestHandler = catchAsync(async (req, res) => {
    const { dietaryId } = req.params;
    const dietary_id = dietaryId as string;
    const payload = req.body as IUpdateDietaryPayload;

    const result = await dietaryService.updateDietaryInDB(dietary_id, payload);

    res.status(200).json(result);
});

const deleteDietary: RequestHandler = catchAsync(async (req, res) => {
    const { dietaryId } = req.params;
    const dietary_id = dietaryId as string;
    const result = await dietaryService.deleteDietaryFromDB(dietary_id);
    res.status(200).json(result);
});

export const dietaryController = {
    getAllOrQueryDietary,
    createDietary,
    updateDietary,
    deleteDietary,
}