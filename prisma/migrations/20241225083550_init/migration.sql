/*
  Warnings:

  - You are about to drop the `type_shape` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `pills` DROP FOREIGN KEY `Pills_id_shape_fkey`;

-- DropTable
DROP TABLE `type_shape`;

-- CreateTable
CREATE TABLE `Types_Shape` (
    `id_types_shape` INTEGER NOT NULL AUTO_INCREMENT,
    `types_shape` VARCHAR(50) NOT NULL,

    PRIMARY KEY (`id_types_shape`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Pills` ADD CONSTRAINT `Pills_id_shape_fkey` FOREIGN KEY (`id_shape`) REFERENCES `Types_Shape`(`id_types_shape`) ON DELETE RESTRICT ON UPDATE CASCADE;
