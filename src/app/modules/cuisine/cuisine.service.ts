import { Cuisine } from "../../../generated/prisma/client"
import { CuisineWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import { IGetAllOrQueryCuisinePayload } from "./cuisine.interface";

const getAllOrQueryCuisineFromDB = async (payload: IGetAllOrQueryCuisinePayload) => {
    const { search, page, limit, skip, sort_by, sort_order } = payload;

    const addCondition: CuisineWhereInput[] = [];

    if (search) {
        addCondition.push({
            name: { contains: search, mode: "insensitive" }
        })
    }

    const result = await prisma.cuisine.findMany({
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
    const cuisineCount = await prisma.cuisine.count({
        where: {
            AND: addCondition,
        }
    })

    return {
        data: result,
        pagination: {
            page: page,
            limit: limit,
            total: cuisineCount,
            totalPage: Math.ceil(cuisineCount / limit),
        }
    };
}

const createCuisineInDB = async (cuisineData: Cuisine) => {
    const existingCuisine = await prisma.cuisine.findUnique({
        where: {
            name: cuisineData.name,
        },
    });
    if (existingCuisine) {
        return { message: "Cuisine already exists" };
    }
    const result = await prisma.cuisine.create({
        data: cuisineData,
    });
    return result;
}

const deleteCuisineFromDB = async (cuisine_id: string) => {
    const isExistCuisine = await prisma.cuisine.findUnique({
        where: {
            id: cuisine_id
        }
    });

    if (!isExistCuisine) {
        throw new Error("This cuisine does not exists");
        return;
    }

    const result = await prisma.cuisine.delete({
        where: {
            id: cuisine_id,
        }
    });

    return result;
}

export const cuisineService = {
    getAllOrQueryCuisineFromDB,
    createCuisineInDB,
    deleteCuisineFromDB,
}