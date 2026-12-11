-- Ejecutar una sola vez con una cuenta administradora de MySQL.
CREATE DATABASE eventhub DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_as_ci;

CREATE USER 'eventhub_app'@'127.0.0.1' IDENTIFIED BY RANDOM PASSWORD;

GRANT SELECT, INSERT, UPDATE, DELETE ON eventhub.* TO 'eventhub_app'@'127.0.0.1';
