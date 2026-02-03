/*
  Warnings:

  - You are about to drop the `typr_shape` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropTable
DROP TABLE `typr_shape`;

-- CreateTable
CREATE TABLE `Type_Shape` (
    `id_types_shape` INTEGER NOT NULL AUTO_INCREMENT,
    `type_shape` VARCHAR(50) NOT NULL,
    `round_pill` VARCHAR(50) NOT NULL,
    `Ovel_pill` VARCHAR(50) NOT NULL,
    `color_capsule` VARCHAR(50) NOT NULL,
    `square_pill` VARCHAR(50) NOT NULL,

    PRIMARY KEY (`id_types_shape`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
