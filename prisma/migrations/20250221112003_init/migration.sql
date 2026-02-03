-- AlterTable
ALTER TABLE `user_to_pills` MODIFY `evening_time` DATETIME(3) NULL,
    MODIFY `morning_time` DATETIME(3) NULL,
    MODIFY `noon_time` DATETIME(3) NULL,
    MODIFY `sleep_time` DATETIME(3) NULL;
