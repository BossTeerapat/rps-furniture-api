/*
  Warnings:

  - You are about to drop the `usertopills` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `meal_time` to the `Pills` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `usertopills` DROP FOREIGN KEY `UserToPills_id_pills_fkey`;

-- DropForeignKey
ALTER TABLE `usertopills` DROP FOREIGN KEY `UserToPills_id_user_fkey`;

-- AlterTable
ALTER TABLE `pills` ADD COLUMN `meal_time` VARCHAR(50) NOT NULL;

-- DropTable
DROP TABLE `usertopills`;

-- CreateTable
CREATE TABLE `User_To_Pills` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_pills` INTEGER NOT NULL,
    `id_user` INTEGER NOT NULL,
    `day_count` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `User_To_Pills` ADD CONSTRAINT `User_To_Pills_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `User_To_Pills` ADD CONSTRAINT `User_To_Pills_id_pills_fkey` FOREIGN KEY (`id_pills`) REFERENCES `Pills`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
