/*
  Warnings:

  - You are about to alter the column `evening_time` on the `user_to_pills` table. The data in that column could be lost. The data in that column will be cast from `DateTime(3)` to `DateTime`.
  - You are about to alter the column `morning_time` on the `user_to_pills` table. The data in that column could be lost. The data in that column will be cast from `DateTime(3)` to `DateTime`.
  - You are about to alter the column `noon_time` on the `user_to_pills` table. The data in that column could be lost. The data in that column will be cast from `DateTime(3)` to `DateTime`.
  - You are about to alter the column `sleep_time` on the `user_to_pills` table. The data in that column could be lost. The data in that column will be cast from `DateTime(3)` to `DateTime`.

*/
-- AlterTable
ALTER TABLE `user_to_pills` MODIFY `evening_time` DATETIME NULL,
    MODIFY `morning_time` DATETIME NULL,
    MODIFY `noon_time` DATETIME NULL,
    MODIFY `sleep_time` DATETIME NULL;
