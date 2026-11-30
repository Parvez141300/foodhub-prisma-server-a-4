
import { RequestHandler } from "express";
import { categoryService } from "./category.service";
import { catchAsync } from "../../middleware/catchAsync";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";
import { IUpdateCategoryPayload } from "./category.interface";

const getAllOrQueryCategory: RequestHandler = catchAsync(async (req, res) => {
    const search = req.query.search ? req.query.search as string : "";

    const { page, limit, skip, sort_by, sort_order } = paginationAndSortingHelper(req.query);

    const result = await categoryService.getAllOrQueryCategoryFromDB({
        search,
        page,
        limit,
        skip,
        sort_by,
        sort_order
    });
    res.status(200).json(result);
});

const createCategory: RequestHandler = catchAsync(async (req, res) => {
    const creator_id = req.user?.id as string;
    const payload = req.body;
    const result = await categoryService.createCategoryIntoDB(creator_id, payload);
    res.status(201).json(result);
});

const updateCategory: RequestHandler = catchAsync(async (req, res) => {
    const { categoryId } = req.params;
    const category_id = categoryId as string;
    const payload = req.body as IUpdateCategoryPayload;

    const result = await categoryService.updateCategoryInDB(category_id, payload);

    res.status(200).json(result);
});

const deleteCategory: RequestHandler = catchAsync(async (req, res) => {
    const { categoryId } = req.params;
    const category_id = categoryId as string;
    const result = await categoryService.deleteCategoryFromDb(category_id);
    res.status(200).json(result);
});

export const categoryController = {
    getAllOrQueryCategory,
    createCategory,
    updateCategory,
    deleteCategory,
}