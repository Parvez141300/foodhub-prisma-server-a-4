/*
  Warnings:

  - A unique constraint covering the columns `[session_id]` on the table `compare` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "compare" ADD COLUMN     "session_id" TEXT,
ALTER COLUMN "user_id" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "compare_session_id_key" ON "compare"("session_id");
