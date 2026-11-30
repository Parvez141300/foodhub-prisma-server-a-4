import { CuisineWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma";
import {
    ICreateCuisinePayload,
    IGetAllOrQueryCuisinePayload,
    IUpdateCuisinePayload,
} from "./cuisine.interface";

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

const createCuisineIntoDB = async (
    creator_id: string,
    payload: ICreateCuisinePayload
) => {
    const isExistUser = await prisma.user.findFirst({
        where: { id: creator_id },
    });

    if (!isExistUser) {
        throw new Error("User does not exists");
    }

    const isExistCuisine = await prisma.cuisine.findUnique({
        where: { name: payload.name },
    });

    if (isExistCuisine) {
        throw new Error("This cuisine already exists");
    }

    const result = await prisma.cuisine.create({
        data: {
            creator_id: creator_id,
            name: payload.name,
        },
    });

    return result;
}

const updateCuisineInDB = async (
    cuisine_id: string,
    payload: IUpdateCuisinePayload
) => {
    const { name } = payload;

    const isExistCuisine = await prisma.cuisine.findUnique({
        where: { id: cuisine_id },
    });

    if (!isExistCuisine) {
        throw new Error("This cuisine does not exists");
    }

    if (name && name !== isExistCuisine.name) {
        const nameTaken = await prisma.cuisine.findUnique({
            where: { name },
        });
        if (nameTaken) {
            throw new Error("A cuisine with this name already exists");
        }
    }

    const result = await prisma.cuisine.update({
        where: { id: cuisine_id },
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

const deleteCuisineFromDB = async (cuisine_id: string) => {
    const isExistCuisine = await prisma.cuisine.findUnique({
        where: { id: cuisine_id },
    });

    if (!isExistCuisine) {
        throw new Error("This cuisine does not exists");
    }

    const result = await prisma.cuisine.delete({
        where: { id: cuisine_id },
    });

    return result;
}

export const cuisineService = {
    getAllOrQueryCuisineFromDB,
    createCuisineIntoDB,
    updateCuisineInDB,
    deleteCuisineFromDB,
}