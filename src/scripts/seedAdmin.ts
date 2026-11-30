import { prisma } from "../app/lib/prisma";
import { envVars } from "../app/utils/env";
import { UserRole } from "../generated/prisma/enums";

const seedAdmin = async () => {
    try {
        const adminData = {
            name: envVars.ADMIN_NAME as string,
            email: envVars.ADMIN_EMAIL as string,
            password: envVars.ADMIN_PASSWORD as string,
            role: UserRole.ADMIN,
        }
        const userData = await prisma.user.findUnique({
            where: {
                email: adminData.email,
            }
        });
        if (userData?.email) {
            throw new Error("User already exists!!!");
        }

        const signUpAdmin = await fetch(`${process.env.BACKEND_URL}/api/auth/sign-up/email`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Origin: process.env.FRONTEND_URL as string,
            },
            body: JSON.stringify(adminData)
        });

        if (signUpAdmin.ok) {
            await prisma.user.update({
                where: {
                    email: adminData.email
                },
                data: {
                    emailVerified: true
                }
            });
        }
    } catch (error) {
        console.log(error);
    }
}

seedAdmin();