/*
  Warnings:

  - You are about to drop the column `name` on the `account` table. All the data in the column will be lost.
  - Added the required column `fristname` to the `Account` table without a default value. This is not possible if the table is not empty.
  - Added the required column `id_account` to the `Account` table without a default value. This is not possible if the table is not empty.
  - Added the required column `phone` to the `Account` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `account` DROP COLUMN `name`,
    ADD COLUMN `fristname` VARCHAR(50) NOT NULL,
    ADD COLUMN `id_account` VARCHAR(100) NOT NULL,
    ADD COLUMN `phone` VARCHAR(191) NOT NULL;
