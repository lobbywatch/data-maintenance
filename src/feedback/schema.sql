CREATE TABLE `feedback_requests` (
  `id` binary(32) NOT NULL,
  `state` enum('new','failed','sent','partial','completed') NOT NULL,
  `personId` int(11) NOT NULL,
  `personType` enum('mp','lobbyist') NOT NULL,
  `createdAt` timestamp NOT NULL DEFAULT current_timestamp(),
  `updatedAt` timestamp NULL DEFAULT NULL,
  `sentAt` timestamp NULL DEFAULT NULL,
  `failedAt` timestamp NULL DEFAULT NULL,
  `message` tinytext DEFAULT NULL,
  `formData` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`formData`)),
  `version` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `valid_id` CHECK (octet_length(hex(`id`)) = 64)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci

