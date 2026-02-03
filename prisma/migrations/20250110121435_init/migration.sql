/*
  Warnings:

  - The primary key for the `pills` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id_pills` on the `pills` table. All the data in the column will be lost.
  - The primary key for the `types_shape` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - You are about to drop the column `id_types_shape` on the `types_shape` table. All the data in the column will be lost.
  - Added the required column `id` to the `Pills` table without a default value. This is not possible if the table is not empty.
  - Added the required column `id` to the `Types_Shape` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE `pills` DROP FOREIGN KEY `Pills_id_shape_fkey`;

-- AlterTable
ALTER TABLE `pills` DROP PRIMARY KEY,
    DROP COLUMN `id_pills`,
    ADD COLUMN `id` INTEGER NOT NULL AUTO_INCREMENT,
    ADD PRIMARY KEY (`id`);

-- AlterTable
ALTER TABLE `types_shape` DROP PRIMARY KEY,
    DROP COLUMN `id_types_shape`,
    ADD COLUMN `id` INTEGER NOT NULL AUTO_INCREMENT,
    ADD PRIMARY KEY (`id`);

-- CreateTable
CREATE TABLE `UserToPills` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `id_pills` INTEGER NOT NULL,
    `id_user` INTEGER NOT NULL,
    `day_count` INTEGER NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Pills` ADD CONSTRAINT `Pills_id_shape_fkey` FOREIGN KEY (`id_shape`) REFERENCES `Types_Shape`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserToPills` ADD CONSTRAINT `UserToPills_id_user_fkey` FOREIGN KEY (`id_user`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `UserToPills` ADD CONSTRAINT `UserToPills_id_pills_fkey` FOREIGN KEY (`id_pills`) REFERENCES `Pills`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
