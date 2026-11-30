import { RequestHandler } from "express";
import { cuisineService } from "./cuisine.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";
import { IUpdateCuisinePayload } from "./cuisine.interface";

const getAllOrQueryCuisine: RequestHandler = catchAsync(async (req, res) => {
    const search = req.query.search ? req.query.search as string : "";

    const { page, limit, skip, sort_by, sort_order } = paginationAndSortingHelper(req.query);

    const result = await cuisineService.getAllOrQueryCuisineFromDB({
        search,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    });
    res.status(200).json(result);
});

const createCuisine: RequestHandler = catchAsync(async (req, res) => {
    const creator_id = req.user?.id as string;
    const payload = req.body;
    const result = await cuisineService.createCuisineIntoDB(creator_id, payload);
    res.status(201).json(result);
});

const updateCuisine: RequestHandler = catchAsync(async (req, res) => {
    const { cuisineId } = req.params;
    const cuisine_id = cuisineId as string;
    const payload = req.body as IUpdateCuisinePayload;

    const result = await cuisineService.updateCuisineInDB(cuisine_id, payload);

    res.status(200).json(result);
});

const deleteCuisine: RequestHandler = catchAsync(async (req, res) => {
    const { cuisineId } = req.params;
    const cuisine_id = cuisineId as string;
    const result = await cuisineService.deleteCuisineFromDB(cuisine_id);
    res.status(200).json(result);
});

export const cuisineController = {
    getAllOrQueryCuisine,
    createCuisine,
    updateCuisine,
    deleteCuisine,
}