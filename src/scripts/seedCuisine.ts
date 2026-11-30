import { prisma } from "../app/lib/prisma";
import { envVars } from "../app/utils/env";


const CUISINES = [
    "Italian",
    "Chinese",
    "Indian",
    "Mexican",
    "Japanese",
    "Thai",
    "American",
    "French",
    "Greek",
    "Spanish",
    "Korean",
    "Vietnamese",
    "Mediterranean",
    "Middle Eastern",
    "Turkish",
    "Brazilian",
    "Lebanese",
    "Bengali",
];

export const seedCuisine = async () => {
    let created = 0;
    let skipped = 0;

    const creator = await prisma.user.findFirst({
        where: {
            name: envVars.ADMIN_NAME,
        }
    });

    if (!creator) {
        throw new Error("Cannot seed cuisines: no user exists to assign as creator");
    }

    for (const name of CUISINES) {
        const exists = await prisma.cuisine.findUnique({
            where: {
                name: name,
            }
        });

        if (exists) {
            skipped++;
            continue;
        }

        await prisma.cuisine.create({
            data: { name: name, creator_id: creator.id }
        });
        created++;
    }

    console.log(`🌍 Cuisines → ${created} created, ${skipped} already existed`);
    return { created, skipped };
};