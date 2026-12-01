import { Meal, UserRole } from "../../../generated/prisma/client"
import { MealWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma"
import { ICreateMealPayload, IGetAllOrQueryMealPayload, IGetAllOrQueryProviderMealPayload, IMealImageInput } from "./meal.interface";

const getAllOrQueryMealFromDB = async (payload: IGetAllOrQueryMealPayload) => {
    const {
        search,
        category,
        cuisine,
        dietery,
        minPrice,
        maxPrice,
        page,
        limit,
        skip,
        sort_by,
        sort_order
    } = payload

    const addCondition: MealWhereInput[] = [];

    if (search) {
        addCondition.push({
            OR: [
                {
                    title: {
                        contains: search as string,
                        mode: "insensitive"
                    },
                },
                {
                    description: {
                        contains: search as string,
                        mode: "insensitive"
                    },
                },
                {
                    category: {
                        name: {
                            contains: search as string,
                            mode: "insensitive"
                        }
                    },
                },
            ]
        });
    }
    if (category) {
        addCondition.push({
            category_id: {
                in: category.split(","),
            }
        })
    }
    if (cuisine) {
        addCondition.push({
            cuisine_id: {
                in: cuisine.split(","),
            }
        })
    }
    if (dietery) {
        addCondition.push({
            dietery_id: {
                in: dietery.split(","),
            }
        })
    }

    if (minPrice || maxPrice) {
        addCondition.push({
            price: {
                gte: minPrice || 0,
                lte: maxPrice || 10000,
            }
        })
    }

    const safeSortOrder = sort_order.toLowerCase() === 'desc' ? 'desc' : 'asc';
    const result = await prisma.meal.findMany({
        skip: skip,
        take: limit,
        where: {
            AND: addCondition,
            is_available: true,
        },
        orderBy: {
            [sort_by]: safeSortOrder,
        },
        include: {
            category: {
                select: {
                    id: true,
                    name: true
                }
            },
            cuisine: {
                select: {
                    id: true,
                    name: true
                }
            },
            dietery: {
                select: {
                    id: true,
                    name: true
                }
            },
        },
    });

    const totalItems = await prisma.meal.count({
        where: {
            AND: addCondition,
        }
    });

    return {
        data: result,
        pagination: {
            totalItems,
            currentPage: page,
            limit: limit,
            totalPages: Math.ceil(totalItems / limit),
        }
    };
}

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

const getAllOrQueryProviderMealFromDB = async (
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
            skip,
            take: limit,
            where,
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

    const isOfficial = user.role === UserRole.ADMIN;

    const result = await prisma.meal.create({
        data: {
            // Relations / foreign keys
            provider_id: user.id,
            category_id: payload.category_id,
            cuisine_id: payload.cuisine_id,
            dietery_id: payload.dietary_id, // map dietary_id -> dietery_id

            // Basic info
            title: payload.title,
            slug: payload.slug,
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
            sku: payload.sku ?? null,
            is_available: payload.is_available ?? true,
            is_featured: payload.is_featured ?? false,
            is_official: isOfficial, // 🔒 controlled by role only

            // Delivery
            delivery_fee:
                payload.delivery_fee != null ? Number(payload.delivery_fee) : 0,
            delivery_time: payload.delivery_time ?? null,

            // Media
            image_url: payload.image_url,
            tags: payload.tags ?? [],

            // ✅ Only add `images` key when there are images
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

const updateMealByIdInDB = async ({ mealId, payload }: {
    mealId: string, payload: {
        title: string,
        description: string,
        image_url: string,
        price: string,
        stock: string,
        is_available: string,
        category_id: string,
        cuisine_id: string,
        dietery_id: string,
    }
}) => {
    const mealData = await prisma.meal.findUnique({
        where: {
            id: mealId
        },
    });
    if (!mealData?.id) {
        throw new Error("To update Meal this meal does not exist");
        return;
    }

    const providerData = await prisma.user.findUnique({
        where: {
            id: mealData?.provider_id as string,
        },
        select: {
            id: true,
        }
    });
    if (providerData?.id !== mealData.provider_id) {
        throw new Error("creator is not valid to update meal's data");
        return;
    }

    await prisma.category.findUniqueOrThrow({
        where: {
            id: payload.category_id,
        }
    });
    await prisma.cuisine.findUniqueOrThrow({
        where: {
            id: payload.cuisine_id,
        }
    });
    await prisma.dietary.findUniqueOrThrow({
        where: {
            id: payload.dietery_id,
        }
    });

    const result = await prisma.meal.update({
        where: {
            id: mealId
        },
        data: {
            title: payload.title || mealData.title,
            description: payload.description || mealData.description,
            image_url: payload.image_url || mealData.image_url,
            stock: Number(payload?.stock) || Number(mealData.stock),
            price: Number(payload?.price) || Number(mealData.price),
            is_available: Boolean(payload?.is_available) || Boolean(mealData.is_available),
            category: { connect: { id: payload.category_id || mealData.category_id } },
            cuisine: { connect: { id: payload.cuisine_id || mealData.cuisine_id } },
            dietery: { connect: { id: payload.dietery_id || mealData.dietery_id } },
        },
    });

    return result;
}

const deleteMealByIdInDB = async ({ mealId }: { mealId: string }) => {

    const mealData = await prisma.meal.findUnique({
        where: {
            id: mealId
        },
        select: {
            id: true,
            provider_id: true,
        }
    });

    if (!mealData?.id) {
        return { message: "To delete Meal this meal does not exist" };
    }

    const providerData = await prisma.user.findUnique({
        where: {
            id: mealData?.provider_id as string,
        },
        select: {
            id: true,
        }
    });

    if (providerData?.id !== mealData.provider_id) {
        return { message: "creator is not valid to delete meal's data" };
    }

    const result = await prisma.meal.delete({
        where: {
            id: mealId
        },
        select: {
            id: true,
            title: true,
            category: {
                select: {
                    id: true,
                    name: true,
                }
            },
        }
    });
    return result;
}

export const mealService = {
    getAllOrQueryMealFromDB,
    getAllFeaturedMealsFromDB,
    getMealByIdFromDB,
    getAllOrQueryProviderMealFromDB,
    createMealIntoDB,
    updateMealByIdInDB,
    deleteMealByIdInDB,
}