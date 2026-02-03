/*
  Warnings:

  - Added the required column `cost` to the `Product` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `product` ADD COLUMN `cost` DOUBLE NOT NULL,
    ADD COLUMN `salePrice` DOUBLE NULL;
