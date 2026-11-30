
import { Dietary } from "../../../generated/prisma/client";
import { DietaryWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import { IGetAllOrQueryDietaryPayload } from "./dietary.interface";

const getAllOrQueryDietaryFromDB = async (payload: IGetAllOrQueryDietaryPayload) => {
    const { search, page, limit, skip, sort_by, sort_order } = payload;

    const addCondition: DietaryWhereInput[] = [];

    if (search) {
        addCondition.push({
            name: { contains: search, mode: "insensitive" }
        })
    }

    const result = await prisma.dietary.findMany({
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
    const dietaryCount = await prisma.dietary.count({
        where: {
            AND: addCondition,
        }
    })

    return {
        data: result,
        pagination: {
            page: page,
            limit: limit,
            total: dietaryCount,
            totalPage: Math.ceil(dietaryCount / limit),
        }
    };
}

const createDietaryInDB = async (dietery: Dietary) => {
    const isExisting = await prisma.dietary.findUnique({
        where: {
            name: dietery.name,
        },
    });
    if (isExisting) {
        return { message: "Dietery already exists" };
    }
    const result = await prisma.dietary.create({
        data: dietery,
    });
    return result;
}

const deleteDieteryFromDB = async (dietery_id: string) => {
    const isExistDietery = await prisma.dietary.findUnique({
        where: {
            id: dietery_id
        }
    });
    if (!isExistDietery) {
        throw new Error("This dietery does not exists");
        return;
    }
    const result = await prisma.dietary.delete({
        where: {
            id: dietery_id
        }
    });

    return result;
}

export const dietaryService = {
    getAllOrQueryDietaryFromDB,
    createDietaryInDB,
    deleteDieteryFromDB,
}