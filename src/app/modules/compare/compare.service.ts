import { Prisma } from "../../../generated/prisma/client";
import type { MealWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import {
  IGetAllOrQueryComparePayload,
  ICompareIdentity,
  IDeleteCompareItemPayload,
  IMergeGuestComparePayload,
} from "./compare.interface";

const MAX_COMPARE_ITEMS = 4;

// ============================================================
// Helpers — narrow identity → Prisma where / create payload
// ============================================================
const getCompareWhere = (
  identity: ICompareIdentity
): Prisma.CompareWhereInput => {
  if (identity.user_id) return { user_id: identity.user_id };
  if (identity.session_id) return { session_id: identity.session_id };
  throw new Error("Either user_id or session_id must be provided");
};

const getCompareCreateData = (
  identity: ICompareIdentity
): Prisma.CompareUncheckedCreateInput => {
  if (identity.user_id) return { user_id: identity.user_id };
  if (identity.session_id) return { session_id: identity.session_id };
  throw new Error("Either user_id or session_id must be provided");
};

// ---------- internal helper ----------
const findCompare = async (identity: ICompareIdentity) => {
  return prisma.compare.findFirst({
    where: getCompareWhere(identity),
  });
};

// ============================================================
// GET — compare list (works for user OR guest)
// ============================================================
const getAllOrQueryCompareFromDB = async (
  identity: ICompareIdentity,
  payload: IGetAllOrQueryComparePayload
) => {
  const { search, page, limit, skip, sort_by, sort_order } = payload;

  // Validate up-front (throws if neither is set)
  const where = getCompareWhere(identity);

  if (identity.user_id) {
    const user = await prisma.user.findUnique({
      where: { id: identity.user_id },
    });
    if (!user) throw new Error("User not found");
  }

  const mealSearch: MealWhereInput = search
    ? { title: { contains: search, mode: "insensitive" } }
    : {};

  // CompareItem has no title/price → route through meal relation
  const orderBy: Prisma.CompareItemOrderByWithRelationInput =
    sort_by === "title" || sort_by === "price"
      ? { meal: { [sort_by]: sort_order } }
      : { created_at: sort_order as Prisma.SortOrder };

  const result = await prisma.compare.findFirst({
    where,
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
      compare: where,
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
  identity: ICompareIdentity,
  payload: { meal_id: string }
) => {
  const { meal_id } = payload;

  // Throws if neither id is present
  const where = getCompareWhere(identity);

  if (identity.user_id) {
    const user = await prisma.user.findUnique({
      where: { id: identity.user_id },
    });
    if (!user) throw new Error("User not found");
  }

  const meal = await prisma.meal.findUnique({ where: { id: meal_id } });
  if (!meal) throw new Error("Meal not found");

  // Find or create the compare row
  let compare = await prisma.compare.findFirst({ where });
  if (!compare) {
    compare = await prisma.compare.create({
      data: getCompareCreateData(identity),
    });
  }

  // Duplicate check FIRST (better error message than "max reached")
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
  const result = await prisma.compareItem.create({
    data: { compare_id: compare.id, meal_id },
  });

  return result;
};

// ============================================================
// DELETE — remove item from compare
// ============================================================
const deleteCompareItemFromDB = async (payload: IDeleteCompareItemPayload) => {
  const { compare_id, user_id, session_id, meal_id } = payload;

  const compare = await prisma.compare.findUnique({
    where: { id: compare_id },
  });
  if (!compare) throw new Error("Compare list not found");

  // Ownership — must match whatever identity they have
  const isOwner = user_id
    ? compare.user_id === user_id
    : !!session_id && compare.session_id === session_id;
  if (!isOwner) {
    throw new Error("You are not allowed to modify this compare list");
  }

  const meal = await prisma.meal.findUnique({ where: { id: meal_id } });
  if (!meal) throw new Error("Meal not found");

  return prisma.compareItem.delete({
    where: { compare_id_meal_id: { compare_id, meal_id } },
  });
};

// ============================================================
// MERGE — guest → user, called after login
// ============================================================
const mergeGuestCompareIntoUserInDB = async (
  payload: IMergeGuestComparePayload
) => {
  const { user_id, session_id } = payload;

  const sessionCompare = await prisma.compare.findUnique({
    where: { session_id },
    include: { compareItems: true },
  });

  // Nothing to merge — clean up the empty session row if it exists
  if (!sessionCompare || sessionCompare.compareItems.length === 0) {
    if (sessionCompare) {
      await prisma.compare.delete({ where: { id: sessionCompare.id } });
    }
    return { merged: 0 };
  }

  // Find or create the user's compare row
  let userCompare = await prisma.compare.findUnique({ where: { user_id } });
  if (!userCompare) {
    userCompare = await prisma.compare.create({ data: { user_id } });
  }

  // Copy session items → user items (skip duplicates)
  let merged = 0;
  for (const item of sessionCompare.compareItems) {
    const exists = await prisma.compareItem.findUnique({
      where: {
        compare_id_meal_id: {
          compare_id: userCompare.id,
          meal_id: item.meal_id,
        },
      },
    });
    if (!exists) {
      await prisma.compareItem.create({
        data: { compare_id: userCompare.id, meal_id: item.meal_id },
      });
      merged++;
    }
  }

  // Remove the session compare row (cascades its items)
  await prisma.compare.delete({ where: { id: sessionCompare.id } });

  return { merged };
};

export const compareService = {
  getAllOrQueryCompareFromDB,
  createCompareInDB,
  deleteCompareItemFromDB,
  mergeGuestCompareIntoUserInDB,
};