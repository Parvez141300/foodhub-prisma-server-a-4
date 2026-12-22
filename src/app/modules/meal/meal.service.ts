import { Meal, UserRole } from "../../../generated/prisma/client"
import { MealUncheckedUpdateInput, MealWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma"
import { ICreateMealPayload, IGetAllOrQueryMealPayload, IGetAllOrQueryProviderMealPayload, IMealImageInput, IUpdateMealPayload } from "./meal.interface";

const getAllOrQueryMealFromDB = async (payload: IGetAllOrQueryMealPayload) => {
    const {
        search,
        category,
        cuisine,
        dietery,
        minPrice,
        maxPrice,
        is_available,
        is_featured,
        is_official,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    } = payload;

    const addCondition: MealWhereInput[] = [];

    if (search) {
        addCondition.push({
            OR: [
                { title: { contains: search as string, mode: "insensitive" } },
                { description: { contains: search as string, mode: "insensitive" } },
                { category: { name: { contains: search as string, mode: "insensitive" } } },
            ],
        });
    }
    if (category) {
        addCondition.push({
            category_id: { in: category.split(",") },
        });
    }
    if (cuisine) {
        addCondition.push({
            cuisine_id: { in: cuisine.split(",") },
        });
    }
    if (dietery) {
        addCondition.push({
            dietery_id: { in: dietery.split(",") },
        });
    }

    if (minPrice || maxPrice) {
        addCondition.push({
            price: {
                gte: minPrice || 0,
                lte: maxPrice || 10000,
            },
        });
    }

    // 🆕 Status filters (is_available is intentionally NOT taken from payload — public endpoint)
    if (is_featured !== undefined) addCondition.push({ is_featured });
    if (is_official !== undefined) addCondition.push({ is_official });

    const safeSortOrder = sort_order.toLowerCase() === "desc" ? "desc" : "asc";

    // ✅ is_available: true is FORCED — public endpoint should never expose offline meals,
    //    regardless of what the client sends as ?is_available=
    const where: MealWhereInput = {
        AND: addCondition,
        is_available: true,
    };

    const [result, totalItems] = await Promise.all([
        prisma.meal.findMany({
            skip,
            take: limit,
            where,
            orderBy: [
                { is_official: "desc" },
                { [sort_by]: safeSortOrder },
            ],
            include: {
                category: { select: { id: true, name: true } },
                cuisine: { select: { id: true, name: true } },
                dietery: { select: { id: true, name: true } },
                images: { orderBy: { sort_order: "asc" } },
            },
        }),
        prisma.meal.count({ where }), // ✅ reuses same where — fixes your pagination bug
    ]);

    return {
        data: result,
        pagination: {
            totalItems,
            currentPage: page,
            limit: limit,
            totalPages: Math.ceil(totalItems / limit),
        },
    };
};

const getAllFeaturedMealsFromDB = async () => {
    const result = await prisma.meal.findMany({
        where: {
            is_featured: true,
        }
    });

    return result;
}

const getMealByIdFromDB = async (mealId: string) => {
    const result = await prisma.meal.findUnique({
        where: {
            id: mealId
        },
        include: {
            provider: true,
            category: true,
            cuisine: true,
            dietery: true,
            images: { orderBy: { sort_order: "asc" } },
        }
    });

    return result;
}

const ALLOWED_PROVIDER_SORTS = [
    "created_at",
    "updated_at",
    "price",
    "avg_rating",
    "sold_count",
    "stock",
    "title",
] as const;

const getAllOrQueryUserMealFromDB = async (
    providerId: string,
    payload: IGetAllOrQueryProviderMealPayload
) => {
    const {
        search, category, cuisine, dietery,
        minPrice, maxPrice,
        is_available, is_featured, is_official,
        page, limit, skip,
        sort_by, sort_order,
    } = payload;

    const userData = await prisma.user.findUnique({
        where: { id: providerId },
        select: { id: true, role: true },
    });

    if (!userData) {
        throw new Error("This user does not exist");
    }

    const addCondition: MealWhereInput[] = [];

    if (search) {
        addCondition.push({
            OR: [
                { title: { contains: search, mode: "insensitive" } },
                { description: { contains: search, mode: "insensitive" } },
            ],
        });
    }
    if (category) {
        addCondition.push({
            category_id: {
                in: category.split(","),
            },
        });
    }
    if (cuisine) {
        addCondition.push({
            cuisine_id: {
                in: cuisine.split(","),
            },
        });
    }
    if (dietery) {
        addCondition.push({
            dietery_id: {
                in: dietery.split(","),
            },
        });
    }

    if (minPrice != null || maxPrice != null) {
        addCondition.push({
            price: {
                ...(minPrice != null && { gte: minPrice }),
                ...(maxPrice != null && { lte: maxPrice }),
            },
        });
    }

    if (is_available !== undefined) addCondition.push({ is_available });
    if (is_featured !== undefined) addCondition.push({ is_featured });
    if (is_official !== undefined) addCondition.push({ is_official });

    const safeSortBy = (ALLOWED_PROVIDER_SORTS as readonly string[]).includes(sort_by)
        ? sort_by
        : "created_at";
    const safeSortOrder = (sort_order ?? "desc").toLowerCase() === "asc" ? "asc" : "desc";

    const where: MealWhereInput = {
        provider_id: providerId,
        AND: addCondition,
    };

    const [result, totalItems] = await Promise.all([
        prisma.meal.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [safeSortBy]: safeSortOrder },
            include: {
                images: { orderBy: { sort_order: "asc" } },
                category: { select: { id: true, name: true } },
                cuisine: { select: { id: true, name: true } },
                dietery: { select: { id: true, name: true } },
            },
        }),
        prisma.meal.count({ where }),
    ]);

    return {
        data: result,
        pagination: {
            totalItems,
            currentPage: page,
            limit,
            totalPages: Math.ceil(totalItems / limit),
        },
    };
};

const createMealIntoDB = async (user_id: string, payload: ICreateMealPayload) => {
    const user = await prisma.user.findUnique({
        where: { id: user_id },
        select: { id: true, role: true },
    });

    if (!user) {
        throw new Error("User can't be found to create meal");
    }

    // 🔍 Validate title (required, length)
    if (!payload?.title || typeof payload.title !== "string") {
        throw new Error("Title is required");
    }
    const title = payload.title.trim();
    if (title.length < 3) {
        throw new Error("Title must be at least 3 characters long");
    }
    if (title.length > 250) {
        throw new Error("Title must not exceed 250 characters");
    }

    // 🔍 Prepare optional unique values
    const sku = payload.sku?.trim() || null;
    const slug = payload.slug?.trim();

    // 🔍 Duplicate check — title (scoped to this provider)
    const existingTitle = await prisma.meal.findFirst({
        where: {
            provider_id: user.id,
            title: { equals: title, mode: "insensitive" },
        },
        select: { id: true },
    });
    if (existingTitle) {
        throw new Error(`You already have a meal titled "${title}"`);
    }

    // 🔍 Duplicate check — SKU (global)
    if (sku) {
        const existingSku = await prisma.meal.findUnique({
            where: { sku },
            select: { id: true },
        });
        if (existingSku) {
            throw new Error(`SKU "${sku}" is already in use`);
        }
    }

    // 🔍 Duplicate check — slug (global)
    if (slug) {
        const existingSlug = await prisma.meal.findUnique({
            where: { slug },
            select: { id: true },
        });
        if (existingSlug) {
            throw new Error(`Slug "${slug}" is already in use`);
        }
    }

    const isOfficial = user.role === UserRole.ADMIN;

    const result = await prisma.meal.create({
        data: {
            // Relations / foreign keys
            provider_id: user.id,
            category_id: payload.category_id,
            cuisine_id: payload.cuisine_id,
            dietery_id: payload.dietary_id,

            // Basic info
            title,
            slug,
            description: payload.description,

            // Pricing & offers
            price: Number(payload.price),
            discount_price:
                payload.discount_price != null ? Number(payload.discount_price) : null,
            discount_start: payload.discount_start
                ? new Date(payload.discount_start)
                : null,
            discount_end: payload.discount_end ? new Date(payload.discount_end) : null,

            // Stock & stats
            stock: Number(payload.stock),
            sku,
            is_available: payload.is_available ?? true,
            is_featured: payload.is_featured ?? false,
            is_official: isOfficial,

            // Delivery
            delivery_fee:
                payload.delivery_fee != null ? Number(payload.delivery_fee) : 0,
            delivery_time: payload.delivery_time ?? null,

            // Media
            image_url: payload.image_url,
            tags: payload.tags ?? [],

            ...(payload.images?.length
                ? {
                    images: {
                        create: payload.images.map((img: IMealImageInput, idx: number) => ({
                            image_url: img.image_url,
                            alt_text: img.alt_text ?? null,
                            sort_order: img.sort_order ?? idx,
                        })),
                    },
                }
                : {}),
        },
        include: { images: true },
    });

    return result;
};

const updateMealByIdInDB = async ({
    mealId,
    userId,
    payload,
}: {
    mealId: string;
    userId: string;
    payload: IUpdateMealPayload;
}) => {
    // 1. Fetch meal
    const mealData = await prisma.meal.findUnique({
        where: { id: mealId },
        include: { images: { select: { id: true } } },
    });
    if (!mealData) {
        throw new Error("Meal does not exist");
    }

    const isExistsUser = await prisma.user.findFirst({
        where: {
            id: userId,
        }
    });

    if (!isExistsUser) {
        throw new Error("User not found!!!")
    }

    // 2. 🔒 Authorization — owner OR admin
    const isAdmin = isExistsUser.role === UserRole.ADMIN;
    if (!isAdmin && mealData.provider_id !== userId) {
        throw new Error("You are not authorized to update this meal");
    }

    // 3. Validate FK references only if changed
    if (payload.category_id) {
        await prisma.category.findUniqueOrThrow({ where: { id: payload.category_id } });
    }
    if (payload.cuisine_id) {
        await prisma.cuisine.findUniqueOrThrow({ where: { id: payload.cuisine_id } });
    }
    if (payload.dietery_id) {
        await prisma.dietary.findUniqueOrThrow({ where: { id: payload.dietery_id } });
    }

    // 4. Parse helpers
    const toBool = (v: unknown): boolean | undefined => {
        if (v === true || v === "true") return true;
        if (v === false || v === "false") return false;
        return undefined;
    };
    const toNum = (v: unknown): number | undefined => {
        if (v === undefined || v === null || v === "") return undefined;
        const n = Number(v);
        return Number.isFinite(n) ? n : undefined;
    };

    const stockNum = toNum(payload.stock);
    const priceNum = toNum(payload.price);
    const isAvailable = toBool(payload.is_available);
    const isFeatured = toBool(payload.is_featured);

    if (stockNum !== undefined && stockNum < 0) {
        throw new Error("Stock cannot be negative");
    }
    if (priceNum !== undefined && priceNum < 0) {
        throw new Error("Price cannot be negative");
    }

    // 5. Build scalar update data
    const data: MealUncheckedUpdateInput = {
        ...(payload.title !== undefined && { title: payload.title }),
        ...(payload.description !== undefined && { description: payload.description }),
        ...(payload.image_url !== undefined && { image_url: payload.image_url }),
        ...(stockNum !== undefined && { stock: stockNum }),
        ...(priceNum !== undefined && { price: priceNum }),
        ...(isAvailable !== undefined && { is_available: isAvailable }),
        ...(isFeatured !== undefined && { is_featured: isFeatured }),
        ...(payload.category_id !== undefined && { category_id: payload.category_id }),
        ...(payload.cuisine_id !== undefined && { cuisine_id: payload.cuisine_id }),
        ...(payload.dietery_id !== undefined && { dietery_id: payload.dietery_id }),
    };

    // 6. Images upsert (undefined = untouched, [] = delete all)
    if (payload.images !== undefined) {
        const ownedIds = new Set(mealData.images.map((img) => img.id));
        for (const img of payload.images) {
            if (img.id && !ownedIds.has(img.id)) {
                throw new Error(`Image ${img.id} does not belong to this meal`);
            }
        }

        const toUpdate = payload.images.filter((img) => img.id);
        const toCreate = payload.images.filter((img) => !img.id);
        const keepIds = toUpdate.map((img) => img.id as string);

        data.images = {
            deleteMany: { id: { notIn: keepIds } },
            ...(toUpdate.length && {
                update: toUpdate.map((img) => ({
                    where: { id: img.id! },
                    data: {
                        image_url: img.image_url,
                        alt_text: img.alt_text ?? null,
                        sort_order: img.sort_order ?? 0,
                    },
                })),
            }),
            ...(toCreate.length && {
                create: toCreate.map((img, idx) => ({
                    image_url: img.image_url,
                    alt_text: img.alt_text ?? null,
                    sort_order: img.sort_order ?? idx,
                })),
            }),
        };
    }

    if (Object.keys(data).length === 0) {
        throw new Error("No fields to update");
    }

    // 7. Update
    const result = await prisma.meal.update({
        where: { id: mealId },
        data,
        include: {
            images: { orderBy: { sort_order: "asc" } },
            category: { select: { id: true, name: true } },
            cuisine: { select: { id: true, name: true } },
            dietery: { select: { id: true, name: true } },
        },
    });

    return result;
};

const deleteMealByIdInDB = async ({
    mealId,
    userId,
}: {
    mealId: string;
    userId: string;
}) => {
    // 1. Fetch meal (need provider_id for auth)
    const mealData = await prisma.meal.findUnique({
        where: { id: mealId },
        select: { id: true, provider_id: true },
    });

    if (!mealData) {
        throw new Error("Meal does not exist");
    }

    // 2. Fetch user (fresh role from DB — matches update pattern)
    const isExistsUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
    });

    if (!isExistsUser) {
        throw new Error("User not found");
    }

    // 3. 🔒 Authorization — owner OR admin
    const isAdmin = isExistsUser.role === UserRole.ADMIN;
    if (!isAdmin && mealData.provider_id !== userId) {
        throw new Error("You are not authorized to delete this meal");
    }

    // 4. Delete — cascade handles images / reviews / cart items / etc.
    //    (based on onDelete: Cascade in your schema)
    const result = await prisma.meal.delete({
        where: { id: mealId },
        select: {
            id: true,
            title: true,
            image_url: true,
            category: { select: { id: true, name: true } },
        },
    });

    return result;
};

export const mealService = {
    getAllOrQueryMealFromDB,
    getAllFeaturedMealsFromDB,
    getMealByIdFromDB,
    getAllOrQueryUserMealFromDB,
    createMealIntoDB,
    updateMealByIdInDB,
    deleteMealByIdInDB,
}