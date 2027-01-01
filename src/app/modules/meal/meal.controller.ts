
import { RequestHandler } from "express";
import { mealService } from "./meal.service"
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";
import { catchAsync } from "../../middleware/catchAsync";

const getAllOrQueryMeal: RequestHandler = catchAsync(async (req, res) => {
    const { search, category, cuisine, dietery, minPrice, maxPrice, is_available, is_featured, is_official } = req.query;

    const searchString = typeof search === "string" ? search : undefined;
    const categoryString = typeof category === "string" ? category : undefined;
    const cuisineString = typeof cuisine === "string" ? cuisine : undefined;
    const dieteryString = typeof dietery === "string" ? dietery : undefined;
    const minP = minPrice ? Number(minPrice) : undefined;
    const maxP = maxPrice ? Number(maxPrice) : undefined;
    const isAvailable = is_available === "true" ? true : is_available === "false" ? false : undefined;
    const isFeatured = is_featured === "true" ? true : is_featured === "false" ? false : undefined;
    const isOfficial = is_official === "true" ? true : is_official === "false" ? false : undefined;

    const { page, limit, skip, sort_by, sort_order } = paginationAndSortingHelper(req.query);

    const result = await mealService.getAllOrQueryMealFromDB({
        search: searchString,
        category: categoryString,
        cuisine: cuisineString,
        dietery: dieteryString,
        minPrice: minP,
        maxPrice: maxP,
        is_available: isAvailable,
        is_featured: isFeatured,
        is_official: isOfficial,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    });

    res.status(200).json(result);
});

const getAllOrQueryUserMeal: RequestHandler = catchAsync(async (req, res) => {
    const providerId = req.user?.id as string;

    const { search, category, cuisine, dietery, minPrice, maxPrice, is_available, is_featured, is_official } = req.query;

    const searchString = typeof search === "string" ? search : undefined;
    const categoryString = typeof category === "string" ? category : undefined;
    const cuisineString = typeof cuisine === "string" ? cuisine : undefined;
    const dieteryString = typeof dietery === "string" ? dietery : undefined;
    const minP = minPrice ? Number(minPrice) : undefined;
    const maxP = maxPrice ? Number(maxPrice) : undefined;
    const isAvailable = is_available === "true" ? true : is_available === "false" ? false : undefined;
    const isFeatured = is_featured === "true" ? true : is_featured === "false" ? false : undefined;
    const isOfficial = is_official === "true" ? true : is_official === "false" ? false : undefined;

    const { page, limit, skip, sort_by, sort_order } = paginationAndSortingHelper(req.query);

    const result = await mealService.getAllOrQueryUserMealFromDB(
        providerId,
        {
            search: searchString,
            category: categoryString,
            cuisine: cuisineString,
            dietery: dieteryString,
            minPrice: minP,
            maxPrice: maxP,
            is_available: isAvailable,
            is_featured: isFeatured,
            is_official: isOfficial,
            page,
            limit,
            skip,
            sort_by,
            sort_order,
        });

    res.status(200).json(result);
});

const getAllFeaturedMeals: RequestHandler = catchAsync(async (req, res) => {
    const result = await mealService.getAllFeaturedMealsFromDB();
    res.status(201).json(result);
});

const getMealById: RequestHandler = catchAsync(async (req, res) => {
    const { mealId } = req.params;

    const result = await mealService.getMealByIdFromDB(mealId as string);
    res.status(201).json(result);
});

const createMeal: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const result = await mealService.createMealIntoDB(userId, req.body);

    res.status(201).json({
        success: true,
        message: "Meal created successfully",
        data: result,
    });
});

const updateMealById: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id;
    if (!userId) {
        return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const { mealId } = req.params;
    if (!mealId) {
        return res.status(400).json({ success: false, message: "mealId is required" });
    }

    const result = await mealService.updateMealByIdInDB({
        mealId: mealId as string,
        userId,
        payload: req.body,
    });

    res.status(200).json({
        success: true,
        message: "Meal updated successfully",
        data: result,
    });
});

const deleteMealById: RequestHandler = catchAsync(async (req, res) => {
    const userId = req.user?.id as string;
    if (!userId) {
        return res.status(401).json({ message: "Unauthorized" });
    }

    const { mealId } = req.params;

    const result = await mealService.deleteMealByIdInDB({
        mealId: mealId as string,
        userId,
    });

    res.status(200).json(result); // ✅ 200, not 201
});

export const mealController = {
    getAllOrQueryMeal,
    getAllFeaturedMeals,
    getMealById,
    getAllOrQueryUserMeal,
    createMeal,
    updateMealById,
    deleteMealById,
}