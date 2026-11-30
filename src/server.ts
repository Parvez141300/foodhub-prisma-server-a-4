
import { envVars } from "./app/utils/env";
import { prisma } from "./app/lib/prisma";
import { app } from "./app";
import { seedCategory } from "./scripts/seedCategory";
import { seedCuisine } from "./scripts/seedCuisine";
import { seedDietary } from "./scripts/seedDietary";


const PORT = envVars.PORT || 5000;

const main = async () => {
    try {
        await prisma.$connect();
        console.log("connected to db successfully");
        // seed category, cuisine, dietary when server is run first time
        // await seedCategory();
        // await seedCuisine();
        // await seedDietary();
        app.listen(PORT, () => {
            console.log(`FoodHub Server is running on this port: ${PORT}`);
        });
    } catch (error) {
        console.log(error);
        await prisma.$disconnect();
        process.exit(1);
    }
}

main();