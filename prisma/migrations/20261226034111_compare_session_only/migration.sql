/*
  Warnings:

  - You are about to drop the column `user_id` on the `compare` table. All the data in the column will be lost.
  - Made the column `session_id` on table `compare` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "compare" DROP CONSTRAINT "compare_user_id_fkey";

-- DropIndex
DROP INDEX "compare_user_id_key";

-- AlterTable
ALTER TABLE "compare" DROP COLUMN "user_id",
ALTER COLUMN "session_id" SET NOT NULL;
