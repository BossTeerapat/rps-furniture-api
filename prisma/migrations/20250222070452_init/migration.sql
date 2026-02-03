/*
  Warnings:

  - A unique constraint covering the columns `[pills_name]` on the table `Pills` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX `Pills_pills_name_key` ON `Pills`(`pills_name`);
