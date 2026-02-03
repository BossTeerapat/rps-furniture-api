-- CreateTable
CREATE TABLE `Pills` (
    `id_pills` INTEGER NOT NULL AUTO_INCREMENT,
    `pills_name` VARCHAR(50) NOT NULL,
    `pills_take` INTEGER NOT NULL,
    `times_per_day` INTEGER NOT NULL,
    `time_take` VARCHAR(50) NOT NULL,
    `id_type_shape` VARCHAR(50) NOT NULL,

    PRIMARY KEY (`id_pills`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
