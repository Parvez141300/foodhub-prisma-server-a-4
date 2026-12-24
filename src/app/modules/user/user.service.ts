import { UserRole } from "../../../generated/prisma/enums";
import { UserWhereInput } from "../../../generated/prisma/models";
import { prisma } from "../../lib/prisma"
import { IGetAllOrQueryUserPayload } from "./user.interface";


const getAllProviderFromDB = async () => {
    const result = await prisma.user.findMany({
        where: {
            role: {
                in: ["PROVIDER", "ADMIN"]
            },
        }
    });
    return result;
}

const getProviderWithMenuFromDB = async (providerId: string) => {
    const result = await prisma.user.findUnique({
        where: {
            id: providerId,
        },
        include: {
            meals: true,
            profile: true,
        }
    });
    return result;
}


const ALLOWED_USER_SORTS = [
    "createdAt",
    "updatedAt",
    "name",
    "email",
] as const;

const getAllOrQueryUsersFromDB = async (payload: IGetAllOrQueryUserPayload) => {
    const {
        search,
        role,
        is_active,
        page,
        limit,
        skip,
        sort_by,
        sort_order,
    } = payload;

    const addCondition: UserWhereInput[] = [];

    // 🔍 search — name / email / user.phone / profile.phone
    if (search) {
        addCondition.push({
            OR: [
                { name: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } },
                { phone: { contains: search } },
                { profile: { phone: { contains: search } } },
            ],
        });
    }

    // 🎭 role filter
    if (role) {
        addCondition.push({ role: role as any });
    }

    // ✅ is_active — string exact match ("ACTIVE" / "INACTIVE")
    if (is_active) {
        addCondition.push({ is_active });
    }

    const safeSortBy = (ALLOWED_USER_SORTS as readonly string[]).includes(sort_by)
        ? sort_by
        : "createdAt";
    const safeSortOrder = (sort_order ?? "desc").toLowerCase() === "asc" ? "asc" : "desc";

    const where: UserWhereInput = {
        AND: addCondition,
    };

    const [users, totalItems] = await Promise.all([
        prisma.user.findMany({
            where,
            skip,
            take: limit,
            orderBy: { [safeSortBy]: safeSortOrder },
            include: {
                profile: true,
                rider: true,
            },
        }),
        prisma.user.count({ where }),
    ]);

    return {
        data: users,
        pagination: {
            total: totalItems,
            totalPage: Math.ceil(totalItems / limit),
            page,
            limit,
        },
    };
};

const updateUserStatusInDB = async ({
    userId,
    payload,
}: {
    userId: string;
    payload: { is_active: string };
}) => {
    // 1. Fetch target user (need role to decide if status change is allowed)
    const userData = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
    });

    if (!userData) {
        throw new Error("User not found");
    }

    // 2. 🔒 ADMIN-এর status পরিবর্তন করা যাবে না
    if (userData.role === UserRole.ADMIN) {
        throw new Error("Admin status cannot be changed");
    }

    // 3. is_active must be provided
    if (!payload?.is_active) {
        throw new Error("is_active value is required");
    }

    // 4. Optional — allowed values whitelist (typo/spam প্রতিরোধ)
    const ALLOWED_STATUSES = ["ACTIVE", "INACTIVE"];
    if (!ALLOWED_STATUSES.includes(payload.is_active)) {
        throw new Error(`Invalid status. Allowed: ${ALLOWED_STATUSES.join(", ")}`);
    }

    // 5. Update
    const result = await prisma.user.update({
        where: { id: userId },
        data: { is_active: payload.is_active },
        select: {
            id: true,
            name: true,
            email: true,
            is_active: true,
            role: true,
        },
    });

    return result;
};

const deleteUserFromDB = async ({
    userId,
    requesterId,
}: {
    userId: string;
    requesterId: string;
}) => {
    // 1. Target user fetch
    const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, role: true },
    });

    if (!targetUser) {
        throw new Error("User not found");
    }

    // 2. 🔒 ADMIN account কখনো delete হবে না
    if (targetUser.role === UserRole.ADMIN) {
        throw new Error("Admin accounts cannot be deleted");
    }

    // 3. Requester fetch (role দরকার)
    const requester = await prisma.user.findUnique({
        where: { id: requesterId },
        select: { id: true, role: true },
    });

    if (!requester) {
        throw new Error("Requester not found");
    }

    // 4. 🔒 Non-admin শুধু নিজের account delete করতে পারবে
    const isAdmin = requester.role === UserRole.ADMIN;
    if (!isAdmin && userId !== requesterId) {
        throw new Error("You can only delete your own account");
    }

    // 5. Delete
    const result = await prisma.user.delete({
        where: { id: userId },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
        },
    });

    return result;
};

export const userService = {
    getAllProviderFromDB,
    getProviderWithMenuFromDB,
    getAllOrQueryUsersFromDB,
    updateUserStatusInDB,
    deleteUserFromDB,
}