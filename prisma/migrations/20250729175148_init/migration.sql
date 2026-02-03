/*
  Warnings:

  - A unique constraint covering the columns `[name]` on the table `Product` will be added. If there are existing duplicate values, this will fail.
  - Made the column `label` on table `productstatus` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE `product` DROP FOREIGN KEY `Product_statusId_fkey`;

-- DropIndex
DROP INDEX `Product_statusId_fkey` ON `product`;

-- AlterTable
ALTER TABLE `product` MODIFY `statusId` INTEGER NULL;

-- AlterTable
ALTER TABLE `productstatus` MODIFY `label` VARCHAR(191) NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX `Product_name_key` ON `Product`(`name`);

-- AddForeignKey
ALTER TABLE `Product` ADD CONSTRAINT `Product_statusId_fkey` FOREIGN KEY (`statusId`) REFERENCES `ProductStatus`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
