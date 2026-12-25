-- CreateTable
CREATE TABLE "compare" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "compare_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compare_item" (
    "id" TEXT NOT NULL,
    "compare_id" TEXT NOT NULL,
    "meal_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compare_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "compare_user_id_key" ON "compare"("user_id");

-- CreateIndex
CREATE INDEX "compare_item_meal_id_idx" ON "compare_item"("meal_id");

-- CreateIndex
CREATE UNIQUE INDEX "compare_item_compare_id_meal_id_key" ON "compare_item"("compare_id", "meal_id");

-- AddForeignKey
ALTER TABLE "compare" ADD CONSTRAINT "compare_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compare_item" ADD CONSTRAINT "compare_item_compare_id_fkey" FOREIGN KEY ("compare_id") REFERENCES "compare"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compare_item" ADD CONSTRAINT "compare_item_meal_id_fkey" FOREIGN KEY ("meal_id") REFERENCES "meal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
