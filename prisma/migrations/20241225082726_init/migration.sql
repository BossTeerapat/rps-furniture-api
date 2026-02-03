/*
  Warnings:

  - You are about to drop the column `id_type_shape` on the `pills` table. All the data in the column will be lost.
  - You are about to drop the column `Ovel_pill` on the `type_shape` table. All the data in the column will be lost.
  - You are about to drop the column `color_capsule` on the `type_shape` table. All the data in the column will be lost.
  - You are about to drop the column `round_pill` on the `type_shape` table. All the data in the column will be lost.
  - You are about to drop the column `square_pill` on the `type_shape` table. All the data in the column will be lost.
  - You are about to drop the column `type_shape` on the `type_shape` table. All the data in the column will be lost.
  - Added the required column `id_shape` to the `Pills` table without a default value. This is not possible if the table is not empty.
  - Added the required column `types_shape` to the `Type_Shape` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `pills` DROP COLUMN `id_type_shape`,
    ADD COLUMN `id_shape` INTEGER NOT NULL;

-- AlterTable
ALTER TABLE `type_shape` DROP COLUMN `Ovel_pill`,
    DROP COLUMN `color_capsule`,
    DROP COLUMN `round_pill`,
    DROP COLUMN `square_pill`,
    DROP COLUMN `type_shape`,
    ADD COLUMN `types_shape` VARCHAR(50) NOT NULL;

-- AddForeignKey
ALTER TABLE `Pills` ADD CONSTRAINT `Pills_id_shape_fkey` FOREIGN KEY (`id_shape`) REFERENCES `Type_Shape`(`id_types_shape`) ON DELETE RESTRICT ON UPDATE CASCADE;
