/*
  Warnings:

  - A unique constraint covering the columns `[bookId,userId]` on the table `Review` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "Review_bookId_userId_key" ON "Review"("bookId", "userId");

-- Enforce valid book review ratings.
ALTER TABLE "Review"
ADD CONSTRAINT "Review_rating_range_check"
CHECK ("rating" >= 1 AND "rating" <= 5);
