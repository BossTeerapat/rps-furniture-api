-- AlterTable
ALTER TABLE `account` ADD COLUMN `id_care` INTEGER NULL;

-- AddForeignKey
ALTER TABLE `Account` ADD CONSTRAINT `Account_id_care_fkey` FOREIGN KEY (`id_care`) REFERENCES `Account`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;
