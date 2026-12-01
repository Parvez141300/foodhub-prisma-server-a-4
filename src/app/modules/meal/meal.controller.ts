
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

const getAllFeaturedMeals: RequestHandler = async (req, res) => {
    try {
        const result = await mealService.getAllFeaturedMealsFromDB();
        res.status(201).json(result);
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Internal server error" });
    }
}

const getMealById: RequestHandler = async (req, res) => {
    try {
        const { mealId } = req.params;

        const result = await mealService.getMealByIdFromDB(mealId as string);
        res.status(201).json(result);
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Internal server error" });
    }
}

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

const createMeal: RequestHandler = async (req, res) => {
    try {
        const user_id = req.user?.id as string;
        const payload = req.body;
        const result = await mealService.createMealIntoDB(user_id, payload);
        res.status(201).json(result);
    } catch (error: any) {
        console.log(error.message);
        res.status(500).json({ message: error.message || "Internal server error" });
    }
}

const updateMealById: RequestHandler = async (req, res) => {
    try {
        const userId = req.user?.id as string;
        const userRole = req.user?.role as string;
        if (!userId) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        const { mealId } = req.params;
        const payload = req.body;

        const result = await mealService.updateMealByIdInDB({
            mealId: mealId as string,
            userId,
            userRole,
            payload,
        });

        res.status(200).json(result); // ✅ 200, not 201
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Internal server error" });
    }
};

const deleteMealById: RequestHandler = async (req, res) => {
    try {
        const { mealId } = req.params;
        const result = await mealService.deleteMealByIdInDB({ mealId: mealId as string });
        res.status(201).json(result);
    } catch (error: any) {
        res.status(500).json({ message: error?.message || "Internal server error" });
    }
}

export const mealController = {
    getAllOrQueryMeal,
    getAllFeaturedMeals,
    getMealById,
    getAllOrQueryUserMeal,
    createMeal,
    updateMealById,
    deleteMealById,
}