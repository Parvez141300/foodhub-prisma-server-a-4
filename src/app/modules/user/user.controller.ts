import { RequestHandler } from "express";
import { userService } from "./user.service";
import { paginationAndSortingHelper } from "../../helpers/paginationAndSortingHelper";


const getAllProvider: RequestHandler = async (req, res) => {
    try {
        const result = await userService.getAllProviderFromDB();
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}

const getProviderWithMenu: RequestHandler = async (req, res) => {
    try {
        const { providerId } = req.params;
        const result = await userService.getProviderWithMenuFromDB(providerId as string);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}

const getAllOrQueryUser: RequestHandler = async (req, res) => {
    try {
        const { search, role, is_active } = req.query;

        const searchString = typeof search === "string" ? search : undefined;
        const roleString = typeof role === "string" ? role : undefined;
        const isActiveString = typeof is_active === "string" ? is_active : undefined;

        const { page, limit, skip, sort_by, sort_order } = paginationAndSortingHelper(req.query);

        const result = await userService.getAllOrQueryUsersFromDB({
            search: searchString,
            role: roleString,
            is_active: isActiveString,
            page,
            limit,
            skip,
            sort_by,
            sort_order,
        });

        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
};

const updateUserStatus: RequestHandler = async (req, res) => {
    try {
        const { userId } = req.params;
        const payload = req.body;
        const result = await userService.updateUserStatusInDB({ userId: userId as string, payload });
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" });
    }
}

const updateUserRole: RequestHandler = async (req, res) => {
    try {
        const { userId, role } = req.body;
        const result = await userService.updateUserRoleInDB({ userId, role });
        res.status(201).json(result);
    } catch (error) {
        res.status(500).json({ message: "Internal Server Error" })
    }
}

export const userController = {
    getAllProvider,
    getProviderWithMenu,
    getAllOrQueryUser,
    updateUserStatus,
    updateUserRole,
}