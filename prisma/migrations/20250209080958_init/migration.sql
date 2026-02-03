/*
  Warnings:

  - You are about to drop the column `fristname` on the `account` table. All the data in the column will be lost.
  - Added the required column `firstname` to the `Account` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `account` DROP COLUMN `fristname`,
    ADD COLUMN `firstname` VARCHAR(50) NOT NULL;
