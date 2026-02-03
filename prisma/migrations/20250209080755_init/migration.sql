-- CreateTable
CREATE TABLE `Pill_Acc_check` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `acc_id` INTEGER NOT NULL,
    `pill_id` INTEGER NOT NULL,
    `status` INTEGER NOT NULL DEFAULT 0,
    `imgPath` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `Pill_Acc_check` ADD CONSTRAINT `Pill_Acc_check_acc_id_fkey` FOREIGN KEY (`acc_id`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Pill_Acc_check` ADD CONSTRAINT `Pill_Acc_check_pill_id_fkey` FOREIGN KEY (`pill_id`) REFERENCES `Pills`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
