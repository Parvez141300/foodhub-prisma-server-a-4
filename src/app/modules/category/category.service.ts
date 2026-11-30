import { Category } from "../../../generated/prisma/client";
import { CategoryWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma"
import { IGetAllOrQueryCategoryPayload, IUpdateCategoryPayload } from "./category.interface";

const getAllOrQueryCategoryFromDB = async (payload: IGetAllOrQueryCategoryPayload) => {
    const { search, page, limit, skip, sort_by, sort_order } = payload;

    const addCondition: CategoryWhereInput[] = [];

    if (search) {
        addCondition.push({
            name: { contains: search, mode: "insensitive" }
        })
    }

    const result = await prisma.category.findMany({
        where: {
            AND: addCondition,
        },
        take: limit,
        skip: skip,
        orderBy: {
            [sort_by]: sort_order,
        },
        include: {
            creator: {
                select: {
                    id: true,
                    name: true,
                    role: true,
                }
            },
            meals: true,
        },
    });
    const categoryCount = await prisma.category.count({
        where: {
            AND: addCondition,
        }
    })

    return {
        data: result,
        pagination: {
            page: page,
            limit: limit,
            total: categoryCount,
            totalPage: Math.ceil(categoryCount / limit),
        }
    };
}

const createCategoryIntoDB = async (payload: Category) => {

    const categoryData = await prisma.category.findUnique({
        where: {
            name: payload.name,
        },
    });
    if (categoryData) {
        return { message: "Category already exists" };
    }
    const result = await prisma.category.create({
        data: payload,
    });
    return result;
}

const updateCategoryInDB = async (
    category_id: string,
    payload: IUpdateCategoryPayload
) => {
    const { name } = payload;

    const isExistCategory = await prisma.category.findUnique({
        where: { id: category_id },
    });

    if (!isExistCategory) {
        throw new Error("This category does not exists");
    }

    // Prevent name collision with another category
    if (name && name !== isExistCategory.name) {
        const nameTaken = await prisma.category.findUnique({
            where: { name },
        });
        if (nameTaken) {
            throw new Error("A category with this name already exists");
        }
    }

    const result = await prisma.category.update({
        where: { id: category_id },
        data: {
            ...(name !== undefined && { name }),
        },
        include: {
            creator: {
                select: {
                    id: true,
                    name: true,
                    role: true,
                },
            },
        },
    });

    return result;
};

const deleteCategoryFromDb = async (category_id: string) => {
    const isExistCategory = await prisma.category.findUnique({
        where: {
            id: category_id,
        }
    });
    if (!isExistCategory) {
        throw new Error("This category does not exists");
        return;
    }
    const result = await prisma.category.delete({
        where: {
            id: category_id,
        }
    });

    return result;
}

export const categoryService = {
    getAllOrQueryCategoryFromDB,
    createCategoryIntoDB,
    deleteCategoryFromDb,
    updateCategoryInDB,
}