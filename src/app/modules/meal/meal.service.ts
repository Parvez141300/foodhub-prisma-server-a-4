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

// ---------- Helpers ----------
const slugify = (text: string): string =>
    text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");

const validateSlug = (slug: string): string => {
    const cleaned = slug.trim().toLowerCase();
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleaned)) {
        throw new Error(
            "Slug must be lowercase alphanumeric with single dashes only"
        );
    }
    if (cleaned.length < 3 || cleaned.length > 120) {
        throw new Error("Slug must be between 3 and 120 characters");
    }
    return cleaned;
};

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

const parseDate = (v: unknown, field: string): Date | null => {
    if (v === undefined || v === null || v === "") return null;
    const d = new Date(v as string);
    if (isNaN(d.getTime())) throw new Error(`Invalid ${field}`);
    return d;
};

// ============================================================
// CREATE
// ============================================================
const createMealIntoDB = async (
    user_id: string,
    payload: ICreateMealPayload
) => {
    // 1. User check
    const user = await prisma.user.findUnique({
        where: { id: user_id },
        select: { id: true, role: true },
    });
    if (!user) throw new Error("User can't be found to create meal");

    // 2. Title
    if (!payload?.title || typeof payload.title !== "string") {
        throw new Error("Title is required");
    }
    const title = payload.title.trim();
    if (title.length < 3 || title.length > 250) {
        throw new Error("Title must be between 3 and 250 characters");
    }

    // 3. Description
    if (!payload.description || typeof payload.description !== "string") {
        throw new Error("Description is required");
    }
    const description = payload.description.trim();
    if (description.length < 10) {
        throw new Error("Description must be at least 10 characters");
    }

    // 4. Price & Stock
    const price = Number(payload.price);
    if (!Number.isFinite(price) || price < 0) {
        throw new Error("A valid non-negative price is required");
    }
    const stock = Number(payload.stock);
    if (!Number.isFinite(stock) || stock < 0) {
        throw new Error("A valid non-negative stock is required");
    }

    // 5. Discount validation
    let discount_price: number | null = null;
    if (payload.discount_price !== undefined && payload.discount_price !== null && payload.discount_price !== "") {
        discount_price = Number(payload.discount_price);
        if (!Number.isFinite(discount_price) || discount_price < 0) {
            throw new Error("Invalid discount_price");
        }
        if (discount_price >= price) {
            throw new Error("discount_price must be less than price");
        }
    }

    let discount_start: Date | null = null;
    let discount_end: Date | null = null;
    if (discount_price !== null) {
        discount_start = parseDate(payload.discount_start, "discount_start");
        discount_end = parseDate(payload.discount_end, "discount_end");
        if (!discount_start || !discount_end) {
            throw new Error(
                "discount_start and discount_end are required when discount_price is set"
            );
        }
        if (discount_end <= discount_start) {
            throw new Error("discount_end must be after discount_start");
        }
    }

    // 6. Delivery fee
    const delivery_fee =
        payload.delivery_fee !== undefined && payload.delivery_fee !== null
            ? Number(payload.delivery_fee)
            : 0;
    if (!Number.isFinite(delivery_fee) || delivery_fee < 0) {
        throw new Error("Invalid delivery_fee");
    }

    // 7. Slug — validate or auto-generate
    let slug: string;
    if (payload.slug) {
        slug = validateSlug(payload.slug);
    } else {
        const base = slugify(title);
        if (!base || base.length < 3) {
            throw new Error("Could not generate slug from title; provide slug explicitly");
        }
        slug = base;
        // Retry on collision (max 5)
        let attempts = 0;
        while (
            await prisma.meal.findUnique({ where: { slug }, select: { id: true } })
        ) {
            attempts++;
            if (attempts > 5) {
                throw new Error("Could not generate unique slug; please provide one");
            }
            slug = `${base}-${Math.random().toString(36).slice(2, 6)}`;
        }
    }

    // 8. SKU
    const sku = payload.sku?.trim() || null;

    // 9. FK validation
    const [category, cuisine, dietary] = await Promise.all([
        prisma.category.findUnique({ where: { id: payload.category_id }, select: { id: true } }),
        prisma.cuisine.findUnique({ where: { id: payload.cuisine_id }, select: { id: true } }),
        prisma.dietary.findUnique({ where: { id: payload.dietery_id }, select: { id: true } }),
    ]);
    if (!category) throw new Error("Invalid category_id");
    if (!cuisine) throw new Error("Invalid cuisine_id");
    if (!dietary) throw new Error("Invalid dietery_id");

    // 10. Duplicate checks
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

    if (sku) {
        const existingSku = await prisma.meal.findUnique({
            where: { sku },
            select: { id: true },
        });
        if (existingSku) throw new Error(`SKU "${sku}" is already in use`);
    }

    // (slug collision already handled above; final check for user-provided slug)
    if (payload.slug) {
        const existingSlug = await prisma.meal.findUnique({
            where: { slug },
            select: { id: true },
        });
        if (existingSlug) throw new Error(`Slug "${slug}" is already in use`);
    }

    // 11. is_official — server-controlled
    const is_official = user.role === UserRole.ADMIN;

    // 12. Atomic create
    const result = await prisma.$transaction(async (tx) => {
        return tx.meal.create({
            data: {
                provider_id: user.id,
                category_id: payload.category_id,
                cuisine_id: payload.cuisine_id,
                dietery_id: payload.dietery_id,

                title,
                slug,
                description,

                price,
                discount_price,
                discount_start,
                discount_end,

                stock,
                sku,
                is_available: payload.is_available ?? true,
                is_featured: payload.is_featured ?? false,
                is_official,

                delivery_fee,
                delivery_time: payload.delivery_time?.trim() || null,

                image_url: payload.image_url,
                tags: payload.tags ?? [],

                ...(payload.images?.length
                    ? {
                        images: {
                            create: payload.images.map((img, idx) => ({
                                image_url: img.image_url,
                                alt_text: img.alt_text ?? null,
                                sort_order: img.sort_order ?? idx,
                            })),
                        },
                    }
                    : {}),
            },
            include: {
                images: { orderBy: { sort_order: "asc" } },
                category: { select: { id: true, name: true } },
                cuisine: { select: { id: true, name: true } },
                dietery: { select: { id: true, name: true } },
            },
        });
    });

    return result;
};

// ============================================================
// UPDATE
// ============================================================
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
    if (!mealData) throw new Error("Meal does not exist");

    // 2. Fetch user
    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
    });
    if (!user) throw new Error("User not found");

    // 3. Authorization
    const isAdmin = user.role === UserRole.ADMIN;
    if (!isAdmin && mealData.provider_id !== userId) {
        throw new Error("You are not authorized to update this meal");
    }

    // 4. FK validation if changed
    if (payload.category_id !== undefined) {
        const c = await prisma.category.findUnique({
            where: { id: payload.category_id },
            select: { id: true },
        });
        if (!c) throw new Error("Invalid category_id");
    }
    if (payload.cuisine_id !== undefined) {
        const c = await prisma.cuisine.findUnique({
            where: { id: payload.cuisine_id },
            select: { id: true },
        });
        if (!c) throw new Error("Invalid cuisine_id");
    }
    if (payload.dietery_id !== undefined) {
        const d = await prisma.dietary.findUnique({
            where: { id: payload.dietery_id },
            select: { id: true },
        });
        if (!d) throw new Error("Invalid dietery_id");
    }

    // 5. Build scalar update data
    const data: MealUncheckedUpdateInput = {};

    // --- Title ---
    if (payload.title !== undefined) {
        if (typeof payload.title !== "string") throw new Error("Invalid title");
        const t = payload.title.trim();
        if (t.length < 3 || t.length > 250) {
            throw new Error("Title must be between 3 and 250 characters");
        }
        const dup = await prisma.meal.findFirst({
            where: {
                provider_id: mealData.provider_id,
                title: { equals: t, mode: "insensitive" },
                id: { not: mealId },
            },
            select: { id: true },
        });
        if (dup) throw new Error(`You already have a meal titled "${t}"`);
        data.title = t;
    }

    // --- Description ---
    if (payload.description !== undefined) {
        if (
            typeof payload.description !== "string" ||
            payload.description.trim().length < 10
        ) {
            throw new Error("Description must be at least 10 characters");
        }
        data.description = payload.description.trim();
    }

    // --- image_url (thumbnail) ---
    if (payload.image_url !== undefined) {
        if (typeof payload.image_url !== "string" || !payload.image_url.trim()) {
            throw new Error("Invalid image_url");
        }
        data.image_url = payload.image_url.trim();
    }

    // --- Slug ---
    if (payload.slug !== undefined) {
        const s = validateSlug(payload.slug);
        if (s !== mealData.slug) {
            const dup = await prisma.meal.findUnique({
                where: { slug: s },
                select: { id: true },
            });
            if (dup) throw new Error(`Slug "${s}" is already in use`);
        }
        data.slug = s;
    }

    // --- Price ---
    const price = toNum(payload.price);
    if (payload.price !== undefined && price === undefined) {
        throw new Error("Invalid price");
    }
    if (price !== undefined) {
        if (price < 0) throw new Error("Price cannot be negative");
        data.price = price;
    }

    // --- Stock ---
    const stock = toNum(payload.stock);
    if (payload.stock !== undefined && stock === undefined) {
        throw new Error("Invalid stock");
    }
    if (stock !== undefined) {
        if (stock < 0) throw new Error("Stock cannot be negative");
        data.stock = stock;
    }

    // --- Discount price ---
    if (payload.discount_price !== undefined) {
        if (payload.discount_price === null || payload.discount_price === "") {
            data.discount_price = null;
        } else {
            const dp = Number(payload.discount_price);
            if (!Number.isFinite(dp) || dp < 0) {
                throw new Error("Invalid discount_price");
            }
            const finalPrice =
                data.price !== undefined ? (data.price as number) : mealData.price;
            if (dp >= finalPrice) {
                throw new Error("discount_price must be less than price");
            }
            data.discount_price = dp;
        }
    }

    // --- Discount dates ---
    if (payload.discount_start !== undefined) {
        data.discount_start = parseDate(payload.discount_start, "discount_start");
    }
    if (payload.discount_end !== undefined) {
        data.discount_end = parseDate(payload.discount_end, "discount_end");
    }

    // Cross-validate final discount state
    {
        const finalStart =
            data.discount_start !== undefined
                ? data.discount_start
                : mealData.discount_start;
        const finalEnd =
            data.discount_end !== undefined
                ? data.discount_end
                : mealData.discount_end;
        const finalDiscount =
            data.discount_price !== undefined
                ? data.discount_price
                : mealData.discount_price;

        if (finalStart && finalEnd && (finalEnd as Date) <= (finalStart as Date)) {
            throw new Error("discount_end must be after discount_start");
        }
        if (finalDiscount !== null && finalDiscount !== undefined) {
            if (!finalStart || !finalEnd) {
                throw new Error(
                    "discount_start and discount_end are required when discount_price is set"
                );
            }
        }
    }

    // --- Delivery fee ---
    const deliveryFee = toNum(payload.delivery_fee);
    if (payload.delivery_fee !== undefined && deliveryFee === undefined) {
        throw new Error("Invalid delivery_fee");
    }
    if (deliveryFee !== undefined) {
        if (deliveryFee < 0) throw new Error("delivery_fee cannot be negative");
        data.delivery_fee = deliveryFee;
    }

    // --- Delivery time ---
    if (payload.delivery_time !== undefined) {
        data.delivery_time = payload.delivery_time?.trim() || null;
    }

    // --- SKU ---
    if (payload.sku !== undefined) {
        if (payload.sku === null || payload.sku === "") {
            data.sku = null;
        } else {
            const s = payload.sku.trim();
            if (s !== mealData.sku) {
                const dup = await prisma.meal.findUnique({
                    where: { sku: s },
                    select: { id: true },
                });
                if (dup) throw new Error(`SKU "${s}" is already in use`);
            }
            data.sku = s;
        }
    }

    // --- Boolean flags ---
    const isAvailable = toBool(payload.is_available);
    if (isAvailable !== undefined) data.is_available = isAvailable;

    const isFeatured = toBool(payload.is_featured);
    if (isFeatured !== undefined) data.is_featured = isFeatured;

    // --- FK fields ---
    if (payload.category_id !== undefined) data.category_id = payload.category_id;
    if (payload.cuisine_id !== undefined) data.cuisine_id = payload.cuisine_id;
    if (payload.dietery_id !== undefined) data.dietery_id = payload.dietery_id;

    // --- Tags ---
    if (payload.tags !== undefined) {
        if (!Array.isArray(payload.tags)) throw new Error("tags must be an array");
        data.tags = payload.tags.map((t) => t.trim()).filter(Boolean);
    }

    // --- Images ---
    if (payload.images !== undefined) {
        if (!Array.isArray(payload.images)) {
            throw new Error("images must be an array");
        }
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
            // ⚠️ images: [] will delete ALL existing images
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

    // 6. Atomic update
    const result = await prisma.$transaction(async (tx) => {
        return tx.meal.update({
            where: { id: mealId },
            data,
            include: {
                images: { orderBy: { sort_order: "asc" } },
                category: { select: { id: true, name: true } },
                cuisine: { select: { id: true, name: true } },
                dietery: { select: { id: true, name: true } },
            },
        });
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