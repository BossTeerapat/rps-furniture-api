/*
  Warnings:

  - Added the required column `properties` to the `Pills` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `pills` ADD COLUMN `properties` VARCHAR(255) NOT NULL;
