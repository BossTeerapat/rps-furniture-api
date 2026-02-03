-- AlterTable
ALTER TABLE `pills` ADD COLUMN `annotation` VARCHAR(255) NOT NULL DEFAULT '';

-- AlterTable
ALTER TABLE `user_to_pills` ADD COLUMN `evening_time` DATETIME(3) NULL,
    ADD COLUMN `morning_time` DATETIME(3) NULL,
    ADD COLUMN `noon_time` DATETIME(3) NULL,
    ADD COLUMN `sleep_time` DATETIME(3) NULL;
