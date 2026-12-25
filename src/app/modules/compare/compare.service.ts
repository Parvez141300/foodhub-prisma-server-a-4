import { Prisma } from "../../../generated/prisma/client";
import type { MealWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import {
    IDeleteUserCompareItemPayload,
    IGetAllOrQueryUserComparePayload,
} from "./compare.interface";

// Maximum meals a user can keep in their compare list
const MAX_COMPARE_ITEMS = 4;

// ------------------------------------------------------------
// GET — user's compare list (with search + pagination + sort)
// ------------------------------------------------------------
const getAllOrQueryUserCompareFromDB = async (
    userId: string,
    payload: IGetAllOrQueryUserComparePayload
) => {
    const { search, page, limit, skip, sort_by, sort_order } = payload;

    const userData = await prisma.user.findUnique({
        where: { id: userId },
    });
    if (!userData) {
        throw new Error("This user not found");
    }

    const mealSearch: MealWhereInput = search
        ? { title: { contains: search, mode: "insensitive" } }
        : {};

    // Defensive orderBy — CompareItem has no `title`/`price` fields.
    // Route title/price sorts through the meal relation, everything
    // else falls back to created_at (a real CompareItem column).
    const orderBy: Prisma.CompareItemOrderByWithRelationInput =
        sort_by === "title" || sort_by === "price"
            ? { meal: { [sort_by]: sort_order } }
            : { created_at: sort_order as Prisma.SortOrder };

    const result = await prisma.compare.findUnique({
        where: { user_id: userId },
        include: {
            compareItems: {
                where: Object.keys(mealSearch).length ? { meal: mealSearch } : {},
                take: limit,
                skip,
                orderBy,
                include: {
                    meal: {
                        include: {
                            category: { select: { id: true, name: true } },
                            cuisine: { select: { id: true, name: true } },
                            dietery: { select: { id: true, name: true } },
                        },
                    },
                },
            },
        },
    });

    // Count with the SAME filter — not the cart, not unfiltered
    const totalCount = await prisma.compareItem.count({
        where: {
            compare: { user_id: userId },
            ...(Object.keys(mealSearch).length ? { meal: mealSearch } : {}),
        },
    });

    return {
        data: result,
        pagination: {
            page,
            limit,
            total: totalCount,
            totalPage: Math.ceil(totalCount / limit),
        },
    };
};

// ------------------------------------------------------------
// POST — add a meal to the user's compare list
// ------------------------------------------------------------
const createCompareInDB = async (payload: {
    user_id: string;
    meal_id: string;
}) => {
    const { user_id, meal_id } = payload;

    const isExistingUser = await prisma.user.findUnique({
        where: { id: user_id },
    });
    if (!isExistingUser) {
        throw new Error("User not found");
    }

    const isExistMeal = await prisma.meal.findUnique({
        where: { id: meal_id },
    });
    if (!isExistMeal) {
        throw new Error("Meal not found");
    }

    // Find-or-create the parent Compare row
    let compare = await prisma.compare.findUnique({
        where: { user_id },
    });
    if (!compare) {
        compare = await prisma.compare.create({
            data: { user_id },
        });
    }

    // Already in compare → clear, specific error
    const existingItem = await prisma.compareItem.findUnique({
        where: {
            compare_id_meal_id: {
                compare_id: compare.id,
                meal_id,
            },
        },
    });
    if (existingItem) {
        throw new Error("This meal is already in your compare list");
    }

    // Enforce max count
    const currentCount = await prisma.compareItem.count({
        where: { compare_id: compare.id },
    });
    if (currentCount >= MAX_COMPARE_ITEMS) {
        throw new Error(
            `You can compare up to ${MAX_COMPARE_ITEMS} meals at once`
        );
    }

    const result = await prisma.compareItem.create({
        data: {
            compare_id: compare.id,
            meal_id,
        },
    });
    return result;
};

// ------------------------------------------------------------
// DELETE — remove a meal from the compare list
// ------------------------------------------------------------
const deleteCompareItemFromDB = async ({
    compare_id,
    user_id,
    meal_id,
}: IDeleteUserCompareItemPayload) => {
    const isExistingUser = await prisma.user.findUnique({
        where: { id: user_id },
    });
    if (!isExistingUser) {
        throw new Error("User not found");
    }

    const isExistingCompare = await prisma.compare.findUnique({
        where: { id: compare_id },
    });
    if (!isExistingCompare) {
        throw new Error("Compare list not found");
    }
    // Ownership check — a user can only delete from their own compare list
    if (isExistingCompare.user_id !== user_id) {
        throw new Error("You are not allowed to modify this compare list");
    }

    const isExistMeal = await prisma.meal.findUnique({
        where: { id: meal_id },
    });
    if (!isExistMeal) {
        throw new Error("Meal not found");
    }

    const result = await prisma.compareItem.delete({
        where: {
            compare_id_meal_id: {
                compare_id,
                meal_id,
            },
        },
    });
    return result;
};

export const compareService = {
    getAllOrQueryUserCompareFromDB,
    createCompareInDB,
    deleteCompareItemFromDB,
};