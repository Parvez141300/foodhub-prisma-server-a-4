/*
  Warnings:

  - You are about to drop the `meal_tag` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "meal_tag" DROP CONSTRAINT "meal_tag_meal_id_fkey";

-- AlterTable
ALTER TABLE "meal" ADD COLUMN     "tags" TEXT[];

-- DropTable
DROP TABLE "meal_tag";
