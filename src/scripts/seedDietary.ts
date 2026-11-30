import { prisma } from "../app/lib/prisma";
import { envVars } from "../app/utils/env";


const DIETARY_PREFERENCES = [
    "Vegetarian",
    "Vegan",
    "Gluten-Free",
    "Dairy-Free",
    "Nut-Free",
    "Halal",
    "Kosher",
    "Low-Carb",
    "Keto",
    "Paleo",
    "Pescatarian",
    "Sugar-Free",
    "Low-Sodium",
    "Organic",
];

export const seedDietary = async () => {
    let created = 0;
    let skipped = 0;

    const creator = await prisma.user.findFirst({
        where: {
            name: envVars.ADMIN_NAME,
        }
    });

    if (!creator) {
        throw new Error("Cannot seed dietary preferences: no user exists to assign as creator");
    }

    for (const name of DIETARY_PREFERENCES) {
        const exists = await prisma.dietary.findUnique({
            where: {
                name: name,
            }
        });

        if (exists) {
            skipped++;
            continue;
        }

        await prisma.dietary.create({
            data: { name: name, creator_id: creator.id }
        });
        created++;
    }

    console.log(`🥗 Dietary → ${created} created, ${skipped} already existed`);
    return { created, skipped };
};