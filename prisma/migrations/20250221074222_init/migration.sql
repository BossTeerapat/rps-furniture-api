-- CreateTable
CREATE TABLE `saveToken` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `acc_id` INTEGER NOT NULL,
    `fcm_token` VARCHAR(191) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `saveToken` ADD CONSTRAINT `saveToken_acc_id_fkey` FOREIGN KEY (`acc_id`) REFERENCES `Account`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
