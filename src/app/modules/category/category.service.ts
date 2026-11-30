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

const createCategoryIntoDB = async (creator_id: string ,payload: Category) => {

    const isExistUser = await prisma.user.findFirst({
        where: {
            id: creator_id,
        }
    })

    if(!isExistUser){
        throw new Error("User does not exists");
    }

    const categoryData = await prisma.category.findUnique({
        where: {
            name: payload.name,
        },
    });
    if (categoryData) {
        throw new Error("This category already exists");
    }
    const result = await prisma.category.create({
        data: {
            creator_id: creator_id,
            name: payload.name,
        },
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