import { Prisma } from "../../../generated/prisma/client";
import type { MealWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import {
  IGetAllOrQueryComparePayload,
  IDeleteCompareItemPayload,
} from "./compare.interface";

const MAX_COMPARE_ITEMS = 4;

// ============================================================
// GET — compare list (always by session_id)
// ============================================================
const getAllOrQueryCompareFromDB = async (
  session_id: string,
  payload: IGetAllOrQueryComparePayload
) => {
  const { search, page, limit, skip, sort_by, sort_order } = payload;

  const mealSearch: MealWhereInput = search
    ? { title: { contains: search, mode: "insensitive" } }
    : {};

  const orderBy: Prisma.CompareItemOrderByWithRelationInput =
    sort_by === "title" || sort_by === "price"
      ? { meal: { [sort_by]: sort_order } }
      : { created_at: sort_order as Prisma.SortOrder };

  const result = await prisma.compare.findUnique({
    where: { session_id },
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

  const totalCount = await prisma.compareItem.count({
    where: {
      compare: { session_id },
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

// ============================================================
// POST — add meal to compare
// ============================================================
const createCompareInDB = async (
  session_id: string,
  payload: { meal_id: string }
) => {
  const { meal_id } = payload;

  const meal = await prisma.meal.findUnique({ where: { id: meal_id } });
  if (!meal) throw new Error("Meal not found");

  // Find or create the compare row for this session
  let compare = await prisma.compare.findUnique({
    where: { session_id },
  });
  if (!compare) {
    compare = await prisma.compare.create({
      data: { session_id },
    });
  }

  // Duplicate check first — better error than "max reached"
  const existing = await prisma.compareItem.findUnique({
    where: { compare_id_meal_id: { compare_id: compare.id, meal_id } },
  });
  if (existing) {
    throw new Error("This meal is already in your compare list");
  }

  // Max items guard
  const count = await prisma.compareItem.count({
    where: { compare_id: compare.id },
  });
  if (count >= MAX_COMPARE_ITEMS) {
    throw new Error(`You can compare up to ${MAX_COMPARE_ITEMS} meals at once`);
  }

  return prisma.compareItem.create({
    data: { compare_id: compare.id, meal_id },
  });
};

// ============================================================
// DELETE — remove item from compare
// ============================================================
const deleteCompareItemFromDB = async ({
  compare_id,
  session_id,
  meal_id,
}: IDeleteCompareItemPayload) => {
  const compare = await prisma.compare.findUnique({
    where: { id: compare_id },
  });
  if (!compare) throw new Error("Compare list not found");

  // Ownership — session_id must match
  if (compare.session_id !== session_id) {
    throw new Error("You are not allowed to modify this compare list");
  }

  const meal = await prisma.meal.findUnique({ where: { id: meal_id } });
  if (!meal) throw new Error("Meal not found");

  return prisma.compareItem.delete({
    where: { compare_id_meal_id: { compare_id, meal_id } },
  });
};

export const compareService = {
  getAllOrQueryCompareFromDB,
  createCompareInDB,
  deleteCompareItemFromDB,
};