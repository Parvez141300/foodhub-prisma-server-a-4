import { prisma } from "../app/lib/prisma";
import { envVars } from "../app/utils/env";


const FOOD_CATEGORIES = [
    "Appetizers",
    "Main Course",
    "Desserts",
    "Beverages",
    "Snacks",
    "Salads",
    "Soups",
    "Breakfast",
    "Side Dishes",
    "Breads",
    "Seafood",
    "Grilled",
    "Fried",
    "Baked",
    "Fast Food",
    "Street Food",
];

export const seedCategory = async () => {
    let created = 0;
    let skipped = 0;
    const creator = await prisma.user.findFirst({
        where: {
            name: envVars.ADMIN_NAME,
        }
    });

    if (!creator) {
        throw new Error("Cannot seed categories: no user exists to assign as creator");
    }

    for (const name of FOOD_CATEGORIES) {
        const exists = await prisma.category.findUnique({
            where: {
                name: name,
            }
        });

        if (exists) {
            skipped++;
            continue;
        }

        await prisma.category.create({
            data: { name: name, creator_id: creator.id }
        });
        created++;
    }

    console.log(`🍽️  Categories → ${created} created, ${skipped} already existed`);
    return { created, skipped };
};