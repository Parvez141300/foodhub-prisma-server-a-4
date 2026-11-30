import { DietaryWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import {
    ICreateDietaryPayload,
    IGetAllOrQueryDietaryPayload,
    IUpdateDietaryPayload,
} from "./dietary.interface";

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

const createDietaryIntoDB = async (
    creator_id: string,
    payload: ICreateDietaryPayload
) => {
    const isExistUser = await prisma.user.findFirst({
        where: { id: creator_id },
    });

    if (!isExistUser) {
        throw new Error("User does not exists");
    }

    const isExistDietary = await prisma.dietary.findUnique({
        where: { name: payload.name },
    });

    if (isExistDietary) {
        throw new Error("This dietary already exists");
    }

    const result = await prisma.dietary.create({
        data: {
            creator_id: creator_id,
            name: payload.name,
        },
    });

    return result;
}

const updateDietaryInDB = async (
    dietary_id: string,
    payload: IUpdateDietaryPayload
) => {
    const { name } = payload;

    const isExistDietary = await prisma.dietary.findUnique({
        where: { id: dietary_id },
    });

    if (!isExistDietary) {
        throw new Error("This dietary does not exists");
    }

    if (name && name !== isExistDietary.name) {
        const nameTaken = await prisma.dietary.findUnique({
            where: { name },
        });
        if (nameTaken) {
            throw new Error("A dietary with this name already exists");
        }
    }

    const result = await prisma.dietary.update({
        where: { id: dietary_id },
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
}

const deleteDietaryFromDB = async (dietary_id: string) => {
    const isExistDietary = await prisma.dietary.findUnique({
        where: { id: dietary_id },
    });

    if (!isExistDietary) {
        throw new Error("This dietary does not exists");
    }

    const result = await prisma.dietary.delete({
        where: { id: dietary_id },
    });

    return result;
}

export const dietaryService = {
    getAllOrQueryDietaryFromDB,
    createDietaryIntoDB,
    updateDietaryInDB,
    deleteDietaryFromDB,
}