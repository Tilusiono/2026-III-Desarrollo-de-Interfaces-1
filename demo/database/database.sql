-- ============================================================================
-- DATABASE_FINAL.sql | INSTALACIÓN DESDE CERO DE InterfacesDB
-- Motor: MySQL 8.0.16+ / InnoDB
-- ADVERTENCIA: contiene DROP TABLE; se perderán los datos existentes.
-- Ejecutar SOLO este archivo en una base de PRÁCTICA.
-- Composición: 001 + 002 + 003 + ampliación de datos + validaciones.
-- No se ejecuta 004: 003 ya incorpora los 16 ítems; repetir 004 duplicaría IDs.
-- ============================================================================

-- =========================================================
-- 1. BASE DE DATOS
-- =========================================================

CREATE DATABASE IF NOT EXISTS InterfacesDB
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE InterfacesDB;

-- =========================================================
-- 2. REINSTALACIÓN LIMPIA: BORRA TODAS LAS TABLAS DE PRÁCTICA
-- ATENCIÓN: elimina todos los datos previos de InterfacesDB.
-- Orden: detalles, ventas, especializaciones, ítems, catálogos,
-- productos y personas/categorías.
-- =========================================================
DROP TABLE IF EXISTS DETALLE_VENTA;
DROP TABLE IF EXISTS VENTA;
DROP TABLE IF EXISTS OPERADOR_MOVISTAR;
DROP TABLE IF EXISTS OPERADOR_CLARO;
DROP TABLE IF EXISTS OPERADOR_ENTEL;
DROP TABLE IF EXISTS OPERADOR_BITEL;
DROP TABLE IF EXISTS OPERADOR_ITEM;
DROP TABLE IF EXISTS OPERADOR;
DROP TABLE IF EXISTS PRODUCTO;
DROP TABLE IF EXISTS USUARIO;
DROP TABLE IF EXISTS CATEGORIA;

-- =========================================================
-- 3. CREAR TABLAS
-- Incluye claves, restricciones e índices en la creación.
-- =========================================================

CREATE TABLE IF NOT EXISTS CATEGORIA (
    CAT         INT          NOT NULL,
    DESCRIPCION VARCHAR(100) NOT NULL,
    ACTIVO      BOOLEAN      NOT NULL DEFAULT TRUE,

    PRIMARY KEY (CAT)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS USUARIO (
    PK_COD_USU       INT          NOT NULL AUTO_INCREMENT,
    NOM              VARCHAR(100) NOT NULL,
    APE              VARCHAR(100) NOT NULL,
    CORREO           VARCHAR(150) NOT NULL,
    FECHA_NACIMIENTO DATE         NULL,
    ACTIVO           BOOLEAN      NOT NULL DEFAULT TRUE,
    FECHA_REGISTRO   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (PK_COD_USU),
    CONSTRAINT UQ_USUARIO_CORREO UNIQUE (CORREO)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS PRODUCTO (
    PK_PRO       INT           NOT NULL AUTO_INCREMENT,
    FK_CAT       INT           NOT NULL,
    NOM          VARCHAR(100)  NOT NULL,
    PREC         DECIMAL(12,2) NOT NULL,
    DESCRIPCION  VARCHAR(500)  NULL,
    STOCK        INT           NOT NULL DEFAULT 0,
    PESO_KG      DOUBLE        NULL,
    CALIFICACION FLOAT         NULL,
    ACTIVO       BOOLEAN       NOT NULL DEFAULT TRUE,
    FOTO_URL     VARCHAR(500)  NULL,

    PRIMARY KEY (PK_PRO),

    CONSTRAINT FK_CATEGORIA_TO_PRODUCTO
        FOREIGN KEY (FK_CAT)
        REFERENCES CATEGORIA (CAT)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS VENTA (
    PK_ID_VENTA    INT           NOT NULL AUTO_INCREMENT,
    FK_COD_CLIENTE INT           NOT NULL,
    FK_COD_CAJERO  INT           NOT NULL,
    FECHA          DATE          NOT NULL,
    TOTAL          DECIMAL(12,2) NOT NULL DEFAULT 0,
    HORA           TIME          NOT NULL,
    SUBTOTAL       DECIMAL(12,2) NOT NULL DEFAULT 0,
    DESCUENTO      DECIMAL(12,2) NOT NULL DEFAULT 0,
    IMPUESTO       DECIMAL(12,2) NOT NULL DEFAULT 0,
    ESTADO         VARCHAR(20)   NOT NULL DEFAULT 'REGISTRADA',
    OBSERVACION    VARCHAR(500)  NULL,

    PRIMARY KEY (PK_ID_VENTA),
    INDEX IDX_VENTA_FECHA (FECHA),

    CONSTRAINT FK_USUARIO_TO_VENTA
        FOREIGN KEY (FK_COD_CLIENTE)
        REFERENCES USUARIO (PK_COD_USU)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT FK_USUARIO_TO_VENTA1
        FOREIGN KEY (FK_COD_CAJERO)
        REFERENCES USUARIO (PK_COD_USU)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS DETALLE_VENTA (
    ID_VENTA    INT           NOT NULL,
    ID_PRO      INT           NOT NULL,
    CANTIDAD    INT           NOT NULL,
    PRECIO      DECIMAL(12,2) NOT NULL,
    DESCUENTO   DECIMAL(12,2) NOT NULL DEFAULT 0,
    IMPORTE     DECIMAL(12,2) NULL,
    OBSERVACION VARCHAR(500)  NULL,

    PRIMARY KEY (ID_VENTA, ID_PRO),

    CONSTRAINT FK_VENTA_TO_DETALLE_VENTA
        FOREIGN KEY (ID_VENTA)
        REFERENCES VENTA (PK_ID_VENTA)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT,

    CONSTRAINT FK_PRODUCTO_TO_DETALLE_VENTA
        FOREIGN KEY (ID_PRO)
        REFERENCES PRODUCTO (PK_PRO)
        ON DELETE RESTRICT
        ON UPDATE RESTRICT
) ENGINE = InnoDB;

-- =========================================================
-- 4. INSERTAR DATOS
-- =========================================================

START TRANSACTION;

-- CATEGORÍAS

INSERT INTO CATEGORIA (CAT, DESCRIPCION, ACTIVO)
VALUES
(1, 'Computadoras', TRUE),
(2, 'Periféricos', TRUE),
(3, 'Monitores', TRUE),
(4, 'Almacenamiento', TRUE),
(5, 'Accesorios', TRUE);

-- USUARIOS
-- En estos ejemplos, los usuarios 9 y 10 actúan como cajeros.

INSERT INTO USUARIO
(PK_COD_USU, NOM, APE, CORREO, FECHA_NACIMIENTO, ACTIVO)
VALUES
(1,  'Ana',     'Torres López',    'ana.torres@example.com',     '1998-04-12', TRUE),
(2,  'Luis',    'García Pérez',    'luis.garcia@example.com',    '1995-07-23', TRUE),
(3,  'María',   'Rojas Díaz',      'maria.rojas@example.com',    '2000-01-15', TRUE),
(4,  'Carlos',  'Mendoza Ruiz',    'carlos.mendoza@example.com', '1992-11-08', TRUE),
(5,  'Lucía',   'Vargas Castro',   'lucia.vargas@example.com',   '1999-09-30', TRUE),
(6,  'Jorge',   'Flores Ramos',    'jorge.flores@example.com',   '1996-02-17', TRUE),
(7,  'Camila',  'Herrera Soto',    'camila.herrera@example.com', '2001-06-05', TRUE),
(8,  'Diego',   'Medina Silva',    'diego.medina@example.com',   '1997-12-20', TRUE),
(9,  'Valeria', 'Paredes Núñez',   'valeria.paredes@example.com','1994-03-11', TRUE),
(10, 'Pedro',   'Salazar Aguilar', 'pedro.salazar@example.com',  '1993-08-25', TRUE);

-- PRODUCTOS
-- FOTO_URL contiene rutas de ejemplo; debes agregar las imágenes.

INSERT INTO PRODUCTO
(PK_PRO, FK_CAT, NOM, PREC, DESCRIPCION, STOCK,
 PESO_KG, CALIFICACION, ACTIVO, FOTO_URL)
VALUES
(1, 1, 'Laptop de oficina', 2200.00,
 'Laptop con 16 GB RAM y SSD de 512 GB', 15,
 1.70, 4.5, TRUE, '/img/productos/laptop-oficina.jpg'),

(2, 1, 'Laptop para diseño', 4500.00,
 'Laptop con 32 GB RAM y tarjeta gráfica dedicada', 8,
 2.20, 4.8, TRUE, '/img/productos/laptop-diseno.jpg'),

(3, 1, 'PC de escritorio', 1800.00,
 'Computadora de escritorio con 16 GB RAM', 12,
 6.50, 4.4, TRUE, '/img/productos/pc-escritorio.jpg'),

(4, 1, 'Mini PC', 1500.00,
 'Computadora compacta con SSD de 512 GB', 10,
 0.65, 4.3, TRUE, '/img/productos/mini-pc.jpg'),

(5, 2, 'Mouse inalámbrico', 45.00,
 'Mouse óptico inalámbrico con receptor USB', 80,
 0.09, 4.4, TRUE, '/img/productos/mouse-inalambrico.jpg'),

(6, 2, 'Teclado mecánico', 180.00,
 'Teclado mecánico con iluminación', 35,
 0.85, 4.7, TRUE, '/img/productos/teclado-mecanico.jpg'),

(7, 2, 'Audífonos con micrófono', 120.00,
 'Audífonos para clases y reuniones virtuales', 40,
 0.25, 4.5, TRUE, '/img/productos/audifonos.jpg'),

(8, 2, 'Cámara web Full HD', 150.00,
 'Cámara USB con resolución de 1080p', 25,
 0.15, 4.2, TRUE, '/img/productos/camara-web.jpg'),

(9, 3, 'Monitor de 24 pulgadas', 550.00,
 'Monitor Full HD con panel IPS', 20,
 3.10, 4.6, TRUE, '/img/productos/monitor-24.jpg'),

(10, 3, 'Monitor de 27 pulgadas', 850.00,
 'Monitor QHD con panel IPS', 15,
 4.20, 4.7, TRUE, '/img/productos/monitor-27.jpg'),

(11, 3, 'Monitor de 32 pulgadas', 1200.00,
 'Monitor QHD de gran formato', 10,
 5.80, 4.5, TRUE, '/img/productos/monitor-32.jpg'),

(12, 3, 'Monitor portátil', 700.00,
 'Monitor de 15.6 pulgadas con conexión USB-C', 12,
 0.85, 4.3, TRUE, '/img/productos/monitor-portatil.jpg'),

(13, 4, 'SSD de 1 TB', 280.00,
 'Unidad SSD SATA de 1 TB', 50,
 0.05, 4.8, TRUE, '/img/productos/ssd-1tb.jpg'),

(14, 4, 'SSD NVMe de 1 TB', 350.00,
 'Unidad SSD M.2 NVMe de 1 TB', 40,
 0.02, 4.9, TRUE, '/img/productos/nvme-1tb.jpg'),

(15, 4, 'Disco externo de 2 TB', 320.00,
 'Disco duro externo USB de 2 TB', 30,
 0.23, 4.5, TRUE, '/img/productos/disco-externo.jpg'),

(16, 4, 'Memoria USB de 64 GB', 35.00,
 'Memoria portátil USB 3.0', 100,
 0.01, 4.4, TRUE, '/img/productos/usb-64gb.jpg'),

(17, 5, 'Hub USB-C', 95.00,
 'Adaptador multipuerto USB-C', 45,
 0.08, 4.3, TRUE, '/img/productos/hub-usbc.jpg'),

(18, 5, 'Soporte para laptop', 75.00,
 'Soporte ajustable de aluminio', 50,
 0.60, 4.6, TRUE, '/img/productos/soporte-laptop.jpg'),

(19, 5, 'Cable HDMI', 25.00,
 'Cable HDMI de 2 metros', 120,
 0.12, 4.5, TRUE, '/img/productos/cable-hdmi.jpg'),

(20, 5, 'Mouse pad grande', 40.00,
 'Mouse pad con base antideslizante', 70,
 0.30, 4.7, TRUE, '/img/productos/mousepad.jpg');

-- VENTAS
-- Los importes de cabecera se calculan después desde el detalle.

INSERT INTO VENTA
(PK_ID_VENTA, FK_COD_CLIENTE, FK_COD_CAJERO,
 FECHA, HORA, ESTADO, OBSERVACION)
VALUES
(1, 1, 9,  '2026-11-01', '09:15:00', 'REGISTRADA', 'Compra para oficina'),
(2, 2, 10, '2026-11-02', '10:30:00', 'REGISTRADA', 'Compra de periféricos'),
(3, 3, 9,  '2026-11-03', '12:45:00', 'REGISTRADA', 'Actualización de equipo'),
(4, 4, 10, '2026-11-04', '15:20:00', 'REGISTRADA', 'Compra de almacenamiento'),
(5, 5, 9,  '2026-11-05', '17:10:00', 'REGISTRADA', 'Equipo para trabajo remoto');

-- DETALLES
-- DESCUENTO representa un monto por línea, no un porcentaje.
-- IMPORTE = (CANTIDAD * PRECIO) - DESCUENTO.
-- Para este ejemplo, los precios se consideran sin impuesto.

INSERT INTO DETALLE_VENTA
(ID_VENTA, ID_PRO, CANTIDAD, PRECIO, DESCUENTO, OBSERVACION)
VALUES
(1, 1,  1, 2200.00, 100.00, 'Descuento promocional'),
(1, 5,  2,   45.00,   0.00, NULL),
(1, 18, 1,   75.00,   0.00, NULL),

(2, 6,  1,  180.00,  10.00, 'Descuento promocional'),
(2, 7,  1,  120.00,   0.00, NULL),
(2, 20, 2,   40.00,   0.00, NULL),

(3, 9,  2,  550.00,  50.00, 'Descuento por compra'),
(3, 14, 1,  350.00,   0.00, NULL),
(3, 19, 2,   25.00,   0.00, NULL),

(4, 13, 1,  280.00,   0.00, NULL),
(4, 15, 1,  320.00,  20.00, 'Descuento promocional'),
(4, 16, 3,   35.00,   0.00, NULL),

(5, 4,  1, 1500.00,  50.00, 'Descuento promocional'),
(5, 12, 1,  700.00,   0.00, NULL),
(5, 17, 1,   95.00,   0.00, NULL);

-- =========================================================
-- 5. CALCULAR IMPORTES Y TOTALES
-- Tasa del 18% usada únicamente para los datos de ejemplo.
-- =========================================================

UPDATE DETALLE_VENTA
SET IMPORTE = ROUND((CANTIDAD * PRECIO) - DESCUENTO, 2)
WHERE ID_VENTA IN (1, 2, 3, 4, 5);

UPDATE VENTA AS v
INNER JOIN (
    SELECT
        ID_VENTA,
        SUM(CANTIDAD * PRECIO) AS SUBTOTAL,
        SUM(DESCUENTO) AS DESCUENTO,
        SUM(IMPORTE) AS BASE_IMPONIBLE
    FROM DETALLE_VENTA
    WHERE ID_VENTA IN (1, 2, 3, 4, 5)
    GROUP BY ID_VENTA
) AS d ON d.ID_VENTA = v.PK_ID_VENTA
SET
    v.SUBTOTAL = d.SUBTOTAL,
    v.DESCUENTO = d.DESCUENTO,
    v.IMPUESTO = ROUND(d.BASE_IMPONIBLE * 0.18, 2),
    v.TOTAL = d.BASE_IMPONIBLE
              + ROUND(d.BASE_IMPONIBLE * 0.18, 2)
WHERE v.PK_ID_VENTA IN (1, 2, 3, 4, 5);

-- DESCONTAR DEL STOCK LAS UNIDADES VENDIDAS

UPDATE PRODUCTO AS p
INNER JOIN (
    SELECT
        ID_PRO,
        SUM(CANTIDAD) AS UNIDADES_VENDIDAS
    FROM DETALLE_VENTA
    WHERE ID_VENTA IN (1, 2, 3, 4, 5)
    GROUP BY ID_PRO
) AS d ON d.ID_PRO = p.PK_PRO
SET p.STOCK = p.STOCK - d.UNIDADES_VENDIDAS
WHERE p.PK_PRO BETWEEN 1 AND 20;

COMMIT;

-- =========================================================
-- 6. CONSULTAS DE VERIFICACIÓN
-- =========================================================

SELECT 'CATEGORIA' AS TABLA, COUNT(*) AS REGISTROS FROM CATEGORIA
UNION ALL
SELECT 'USUARIO', COUNT(*) FROM USUARIO
UNION ALL
SELECT 'PRODUCTO', COUNT(*) FROM PRODUCTO
UNION ALL
SELECT 'VENTA', COUNT(*) FROM VENTA
UNION ALL
SELECT 'DETALLE_VENTA', COUNT(*) FROM DETALLE_VENTA;

SELECT
    v.PK_ID_VENTA,
    CONCAT(cli.NOM, ' ', cli.APE) AS CLIENTE,
    CONCAT(caj.NOM, ' ', caj.APE) AS CAJERO,
    v.FECHA,
    v.HORA,
    v.SUBTOTAL,
    v.DESCUENTO,
    v.IMPUESTO,
    v.TOTAL,
    v.ESTADO
FROM VENTA AS v
INNER JOIN USUARIO AS cli
    ON cli.PK_COD_USU = v.FK_COD_CLIENTE
INNER JOIN USUARIO AS caj
    ON caj.PK_COD_USU = v.FK_COD_CAJERO
ORDER BY v.PK_ID_VENTA;

SELECT
    d.ID_VENTA,
    p.NOM AS PRODUCTO,
    d.CANTIDAD,
    d.PRECIO,
    d.DESCUENTO,
    d.IMPORTE
FROM DETALLE_VENTA AS d
INNER JOIN PRODUCTO AS p
    ON p.PK_PRO = d.ID_PRO
ORDER BY d.ID_VENTA, d.ID_PRO;

-- ==================== 002: CATÁLOGOS DE OPERADORES ====================
-- Ampliación del esquema original de cinco tablas. MySQL 8.0.16+.
-- Una vez. Los catálogos se administran; no se insertan al registrar ventas.
USE InterfacesDB;

ALTER TABLE USUARIO
  ADD COLUMN DNI CHAR(8) NULL,
  ADD CONSTRAINT UQ_USUARIO_DNI UNIQUE (DNI);

CREATE TABLE OPERADOR (
  ID_OPERADOR INT NOT NULL AUTO_INCREMENT,
  CODIGO VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  NOMBRE VARCHAR(60) NOT NULL,
  ACTIVO BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (ID_OPERADOR),
  CONSTRAINT UQ_OPERADOR_CODIGO UNIQUE (CODIGO),
  CONSTRAINT UQ_OPERADOR_ID_CODIGO UNIQUE (ID_OPERADOR, CODIGO)
) ENGINE=InnoDB;

-- Identidad común del plan/configuración maestra, no de una venta.
CREATE TABLE OPERADOR_ITEM (
  ID_ITEM INT NOT NULL AUTO_INCREMENT,
  ID_OPERADOR INT NOT NULL,
  CODIGO_OPERADOR VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL,
  NOMBRE VARCHAR(100) NOT NULL,
  ACTIVO BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (ID_ITEM),
  CONSTRAINT UQ_ITEM_OPERADOR UNIQUE (ID_ITEM, ID_OPERADOR),
  CONSTRAINT UQ_ITEM_TIPO UNIQUE (ID_ITEM, CODIGO_OPERADOR),
  CONSTRAINT FK_ITEM_CATALOGO FOREIGN KEY (ID_OPERADOR, CODIGO_OPERADOR)
    REFERENCES OPERADOR(ID_OPERADOR, CODIGO),
  CONSTRAINT CK_ITEM_NOMBRE CHECK (CHAR_LENGTH(TRIM(NOMBRE)) BETWEEN 2 AND 100)
) ENGINE=InnoDB;

CREATE TABLE OPERADOR_MOVISTAR (
  ID_ITEM INT NOT NULL,
  CODIGO_OPERADOR VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT 'movistar',
  PLAN VARCHAR(80) NOT NULL,
  DESCUENTO_FIJO DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (ID_ITEM),
  CONSTRAINT CK_OM_TIPO CHECK (CODIGO_OPERADOR = 'movistar'),
  CONSTRAINT CK_OM_PLAN CHECK (CHAR_LENGTH(TRIM(PLAN)) BETWEEN 2 AND 80),
  CONSTRAINT CK_OM_DESCUENTO CHECK (DESCUENTO_FIJO >= 0),
  CONSTRAINT FK_OM_ITEM FOREIGN KEY (ID_ITEM, CODIGO_OPERADOR)
    REFERENCES OPERADOR_ITEM(ID_ITEM, CODIGO_OPERADOR)
) ENGINE=InnoDB;

CREATE TABLE OPERADOR_CLARO (
  ID_ITEM INT NOT NULL,
  CODIGO_OPERADOR VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT 'claro',
  PAQUETE VARCHAR(80) NOT NULL,
  PORCENTAJE_DESCUENTO INT NOT NULL,
  PRIMARY KEY (ID_ITEM),
  CONSTRAINT CK_OC_TIPO CHECK (CODIGO_OPERADOR = 'claro'),
  CONSTRAINT CK_OC_PAQUETE CHECK (CHAR_LENGTH(TRIM(PAQUETE)) BETWEEN 2 AND 80),
  CONSTRAINT CK_OC_PORCENTAJE CHECK (PORCENTAJE_DESCUENTO BETWEEN 0 AND 100),
  CONSTRAINT FK_OC_ITEM FOREIGN KEY (ID_ITEM, CODIGO_OPERADOR)
    REFERENCES OPERADOR_ITEM(ID_ITEM, CODIGO_OPERADOR)
) ENGINE=InnoDB;

CREATE TABLE OPERADOR_ENTEL (
  ID_ITEM INT NOT NULL,
  CODIGO_OPERADOR VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT 'entel',
  MESES_GARANTIA INT NOT NULL,
  COSTO_GARANTIA DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (ID_ITEM),
  CONSTRAINT CK_OE_TIPO CHECK (CODIGO_OPERADOR = 'entel'),
  CONSTRAINT CK_OE_MESES CHECK (MESES_GARANTIA BETWEEN 1 AND 36),
  CONSTRAINT CK_OE_COSTO CHECK (COSTO_GARANTIA >= 0),
  CONSTRAINT FK_OE_ITEM FOREIGN KEY (ID_ITEM, CODIGO_OPERADOR)
    REFERENCES OPERADOR_ITEM(ID_ITEM, CODIGO_OPERADOR)
) ENGINE=InnoDB;

CREATE TABLE OPERADOR_BITEL (
  ID_ITEM INT NOT NULL,
  CODIGO_OPERADOR VARCHAR(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL DEFAULT 'bitel',
  GB_BONO INT NOT NULL,
  COSTO_ACTIVACION DECIMAL(12,2) NOT NULL,
  PRIMARY KEY (ID_ITEM),
  CONSTRAINT CK_OB_TIPO CHECK (CODIGO_OPERADOR = 'bitel'),
  CONSTRAINT CK_OB_GB CHECK (GB_BONO BETWEEN 1 AND 1000),
  CONSTRAINT CK_OB_COSTO CHECK (COSTO_ACTIVACION >= 0),
  CONSTRAINT FK_OB_ITEM FOREIGN KEY (ID_ITEM, CODIGO_OPERADOR)
    REFERENCES OPERADOR_ITEM(ID_ITEM, CODIGO_OPERADOR)
) ENGINE=InnoDB;

ALTER TABLE VENTA
  ADD COLUMN CARGO_OPERADOR DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN TASA_IMPUESTO DECIMAL(5,2) NOT NULL DEFAULT 18.00,
  ADD COLUMN ID_OPERADOR INT NULL,
  ADD COLUMN ID_ITEM_OPERADOR INT NULL,
  ADD CONSTRAINT CK_VENTA_SELECCION_OPERADOR CHECK (
    (ID_OPERADOR IS NULL AND ID_ITEM_OPERADOR IS NULL)
    OR (ID_OPERADOR IS NOT NULL AND ID_ITEM_OPERADOR IS NOT NULL)),
  ADD CONSTRAINT FK_VENTA_ITEM_OPERADOR FOREIGN KEY (ID_ITEM_OPERADOR, ID_OPERADOR)
    REFERENCES OPERADOR_ITEM(ID_ITEM, ID_OPERADOR);

INSERT INTO OPERADOR (ID_OPERADOR, CODIGO, NOMBRE) VALUES
(1, 'movistar', 'Movistar'), (2, 'claro', 'Claro'), (3, 'entel', 'Entel'), (4, 'bitel', 'Bitel');

-- ==================== 003: SEMILLA MÓVIL ====================
-- Ejecutar una vez después de 001 + 002. No ejecutar después de DATABASE_FINAL.sql:
-- el archivo consolidado ya incluye estos mismos datos.
USE InterfacesDB;
START TRANSACTION;
INSERT INTO CATEGORIA (CAT, DESCRIPCION, ACTIVO) VALUES (6, 'Celulares', TRUE);
INSERT INTO PRODUCTO (FK_CAT, NOM, PREC, STOCK, ACTIVO)
VALUES (6, 'Celular de prueba', 1000.00, 50, TRUE);
SELECT LAST_INSERT_ID() AS ID_CELULAR_PRUEBA;
-- DNI ficticio para el ejercicio.
UPDATE USUARIO SET DNI = '01234567' WHERE PK_COD_USU = 1 AND DNI IS NULL;

-- Maestros de ejemplo: cuatro ítems por operador. Vender no modifica estos registros.
INSERT INTO OPERADOR_ITEM (ID_ITEM, ID_OPERADOR, CODIGO_OPERADOR, NOMBRE) VALUES
(1, 1, 'movistar', 'Plan Aula Movistar'),
(2, 2, 'claro', 'Paquete Aula Claro'),
(3, 3, 'entel', 'Garantía Entel 12 meses'),
(4, 4, 'bitel', 'Bono Bitel 20 GB'),
(5, 1, 'movistar', 'Plan Básico Movistar'),
(6, 1, 'movistar', 'Plan Plus Movistar'),
(7, 1, 'movistar', 'Plan Premium Movistar'),
(8, 2, 'claro', 'Paquete Básico Claro'),
(9, 2, 'claro', 'Paquete Plus Claro'),
(10, 2, 'claro', 'Paquete Premium Claro'),
(11, 3, 'entel', 'Garantía Entel 6 meses'),
(12, 3, 'entel', 'Garantía Entel 24 meses'),
(13, 3, 'entel', 'Garantía Entel 36 meses'),
(14, 4, 'bitel', 'Bono Bitel 10 GB'),
(15, 4, 'bitel', 'Bono Bitel 40 GB'),
(16, 4, 'bitel', 'Bono Bitel 80 GB');
INSERT INTO OPERADOR_MOVISTAR (ID_ITEM, PLAN, DESCUENTO_FIJO) VALUES
(1, 'Plan Aula', '100.00'),
(5, 'Plan Básico', '50.00'),
(6, 'Plan Plus', '150.00'),
(7, 'Plan Premium', '200.00');
INSERT INTO OPERADOR_CLARO (ID_ITEM, PAQUETE, PORCENTAJE_DESCUENTO) VALUES
(2, 'Paquete Aula', 10),
(8, 'Paquete Básico', 5),
(9, 'Paquete Plus', 15),
(10, 'Paquete Premium', 20);
INSERT INTO OPERADOR_ENTEL (ID_ITEM, MESES_GARANTIA, COSTO_GARANTIA) VALUES
(3, 12, '80.00'),
(11, 6, '40.00'),
(12, 24, '120.00'),
(13, 36, '180.00');
INSERT INTO OPERADOR_BITEL (ID_ITEM, GB_BONO, COSTO_ACTIVACION) VALUES
(4, 20, '15.00'),
(14, 10, '10.00'),
(15, 40, '25.00'),
(16, 80, '35.00');
COMMIT;

-- ==================== DATOS DE PRÁCTICA ADICIONALES ====================
-- CATEGORIA pasa de 6 a 10; USUARIO=10, PRODUCTO=21, VENTA=10.
-- Los cuatro operadores y sus 16 ítems se mantienen sin duplicarse.
START TRANSACTION;

INSERT INTO CATEGORIA (CAT, DESCRIPCION, ACTIVO) VALUES
(7, 'Redes', TRUE),
(8, 'Impresoras', TRUE),
(9, 'Componentes', TRUE),
(10, 'Tablets', TRUE);

-- DNI de ejemplo y distintos entre sí.
UPDATE USUARIO SET DNI = CASE PK_COD_USU
  WHEN 2 THEN '01234568' WHEN 3 THEN '01234569'
  WHEN 4 THEN '01234570' WHEN 5 THEN '01234571'
  WHEN 6 THEN '01234572' WHEN 7 THEN '01234573'
  WHEN 8 THEN '01234574' WHEN 9 THEN '01234575'
  WHEN 10 THEN '01234576' END
WHERE PK_COD_USU BETWEEN 2 AND 10;

-- Cinco ventas móviles nuevas con referencia real a planes existentes.
INSERT INTO VENTA
(PK_ID_VENTA, FK_COD_CLIENTE, FK_COD_CAJERO, FECHA, HORA,
 ESTADO, OBSERVACION, ID_OPERADOR, ID_ITEM_OPERADOR, TASA_IMPUESTO)
VALUES
(6,  6,  9, '2026-11-06', '10:10:00', 'REGISTRADA', 'Celular con plan Movistar', 1, 5, 18.00),
(7,  7, 10, '2026-11-07', '11:20:00', 'REGISTRADA', 'Celular con paquete Claro', 2, 8, 18.00),
(8,  8,  9, '2026-11-08', '12:30:00', 'REGISTRADA', 'Celular con garantía Entel', 3, 3, 18.00),
(9,  1, 10, '2026-11-09', '13:40:00', 'REGISTRADA', 'Celular con bono Bitel', 4, 4, 18.00),
(10, 2,  9, '2026-11-10', '14:50:00', 'REGISTRADA', 'Compra con plan Movistar Plus', 1, 6, 18.00);

-- Dos detalles por nueva venta, con importes no negativos.
INSERT INTO DETALLE_VENTA
(ID_VENTA, ID_PRO, CANTIDAD, PRECIO, DESCUENTO, OBSERVACION)
VALUES
(6, 21, 1, 1000.00, 0.00, 'Celular'),
(6, 17, 1,   95.00, 0.00, 'Hub USB-C'),
(7, 21, 1, 1000.00, 0.00, 'Celular'),
(7, 19, 1,   25.00, 0.00, 'Cable HDMI'),
(8, 21, 1, 1000.00, 0.00, 'Celular'),
(8, 18, 1,   75.00, 0.00, 'Soporte'),
(9, 21, 1, 1000.00, 0.00, 'Celular'),
(9,  5, 1,   45.00, 0.00, 'Mouse'),
(10, 21, 1, 1000.00, 0.00, 'Celular'),
(10, 16, 2,   35.00, 0.00, 'Memoria USB');

UPDATE DETALLE_VENTA
SET IMPORTE = ROUND(CANTIDAD * PRECIO - DESCUENTO, 2)
WHERE ID_VENTA BETWEEN 6 AND 10;

-- Los cargos/descuentos móviles ejemplifican las características del maestro.
-- Movistar: descuento fijo; Claro: porcentaje sobre subtotal;
-- Entel: coste de garantía; Bitel: coste de activación.
UPDATE VENTA v JOIN (
  SELECT ID_VENTA, SUM(CANTIDAD * PRECIO) AS SUBTOTAL,
         SUM(DESCUENTO) AS DESCUENTO_LINEAS,
         SUM(IMPORTE) AS BASE_DETALLE
  FROM DETALLE_VENTA WHERE ID_VENTA BETWEEN 6 AND 10 GROUP BY ID_VENTA
) d ON d.ID_VENTA = v.PK_ID_VENTA
LEFT JOIN OPERADOR_MOVISTAR m ON m.ID_ITEM = v.ID_ITEM_OPERADOR
LEFT JOIN OPERADOR_CLARO c ON c.ID_ITEM = v.ID_ITEM_OPERADOR
LEFT JOIN OPERADOR_ENTEL e ON e.ID_ITEM = v.ID_ITEM_OPERADOR
LEFT JOIN OPERADOR_BITEL b ON b.ID_ITEM = v.ID_ITEM_OPERADOR
SET v.SUBTOTAL = d.SUBTOTAL,
    v.DESCUENTO = d.DESCUENTO_LINEAS + CASE
      WHEN m.ID_ITEM IS NOT NULL THEN LEAST(m.DESCUENTO_FIJO, d.BASE_DETALLE)
      WHEN c.ID_ITEM IS NOT NULL THEN ROUND(d.BASE_DETALLE * c.PORCENTAJE_DESCUENTO / 100, 2)
      ELSE 0 END,
    v.CARGO_OPERADOR = COALESCE(e.COSTO_GARANTIA, b.COSTO_ACTIVACION, 0),
    v.IMPUESTO = ROUND((d.BASE_DETALLE - CASE
      WHEN m.ID_ITEM IS NOT NULL THEN LEAST(m.DESCUENTO_FIJO, d.BASE_DETALLE)
      WHEN c.ID_ITEM IS NOT NULL THEN ROUND(d.BASE_DETALLE * c.PORCENTAJE_DESCUENTO / 100, 2)
      ELSE 0 END + COALESCE(e.COSTO_GARANTIA, b.COSTO_ACTIVACION, 0)) * 0.18, 2),
    v.TOTAL = (d.BASE_DETALLE - CASE
      WHEN m.ID_ITEM IS NOT NULL THEN LEAST(m.DESCUENTO_FIJO, d.BASE_DETALLE)
      WHEN c.ID_ITEM IS NOT NULL THEN ROUND(d.BASE_DETALLE * c.PORCENTAJE_DESCUENTO / 100, 2)
      ELSE 0 END + COALESCE(e.COSTO_GARANTIA, b.COSTO_ACTIVACION, 0))
      + ROUND((d.BASE_DETALLE - CASE
      WHEN m.ID_ITEM IS NOT NULL THEN LEAST(m.DESCUENTO_FIJO, d.BASE_DETALLE)
      WHEN c.ID_ITEM IS NOT NULL THEN ROUND(d.BASE_DETALLE * c.PORCENTAJE_DESCUENTO / 100, 2)
      ELSE 0 END + COALESCE(e.COSTO_GARANTIA, b.COSTO_ACTIVACION, 0)) * 0.18, 2)
WHERE v.PK_ID_VENTA BETWEEN 6 AND 10;

-- Stock inicial del celular: 50; cinco unidades vendidas.
UPDATE PRODUCTO p JOIN (
  SELECT ID_PRO, SUM(CANTIDAD) AS UNIDADES
  FROM DETALLE_VENTA WHERE ID_VENTA BETWEEN 6 AND 10 GROUP BY ID_PRO
) d ON d.ID_PRO = p.PK_PRO
SET p.STOCK = p.STOCK - d.UNIDADES;

COMMIT;

-- ==================== VALIDACIONES (SOLO LECTURA) ====================
-- Solo lectura. Las dos primeras consultas deben devolver cero filas.


-- Cada ítem maestro debe tener exactamente una especialización.
SELECT i.ID_ITEM, i.CODIGO_OPERADOR,
       (m.ID_ITEM IS NOT NULL) + (c.ID_ITEM IS NOT NULL)
       + (e.ID_ITEM IS NOT NULL) + (b.ID_ITEM IS NOT NULL) AS CANTIDAD_HIJAS
FROM OPERADOR_ITEM i
LEFT JOIN OPERADOR_MOVISTAR m ON m.ID_ITEM = i.ID_ITEM
LEFT JOIN OPERADOR_CLARO c ON c.ID_ITEM = i.ID_ITEM
LEFT JOIN OPERADOR_ENTEL e ON e.ID_ITEM = i.ID_ITEM
LEFT JOIN OPERADOR_BITEL b ON b.ID_ITEM = i.ID_ITEM
WHERE (m.ID_ITEM IS NOT NULL) + (c.ID_ITEM IS NOT NULL)
    + (e.ID_ITEM IS NOT NULL) + (b.ID_ITEM IS NOT NULL) <> 1;

-- Verificación adicional del par referenciado desde venta.
SELECT v.PK_ID_VENTA FROM VENTA v
LEFT JOIN OPERADOR_ITEM i ON i.ID_ITEM = v.ID_ITEM_OPERADOR AND i.ID_OPERADOR = v.ID_OPERADOR
WHERE (v.ID_OPERADOR IS NULL) <> (v.ID_ITEM_OPERADOR IS NULL)
   OR (v.ID_ITEM_OPERADOR IS NOT NULL AND i.ID_ITEM IS NULL);

SELECT 'OPERADOR' AS TABLA, COUNT(*) AS REGISTROS FROM OPERADOR
UNION ALL SELECT 'OPERADOR_ITEM', COUNT(*) FROM OPERADOR_ITEM
UNION ALL SELECT 'OPERADOR_MOVISTAR', COUNT(*) FROM OPERADOR_MOVISTAR
UNION ALL SELECT 'OPERADOR_CLARO', COUNT(*) FROM OPERADOR_CLARO
UNION ALL SELECT 'OPERADOR_ENTEL', COUNT(*) FROM OPERADOR_ENTEL
UNION ALL SELECT 'OPERADOR_BITEL', COUNT(*) FROM OPERADOR_BITEL;

SELECT v.PK_ID_VENTA, v.ESTADO, o.NOMBRE AS OPERADOR, i.ID_ITEM, i.NOMBRE AS ITEM,
       v.SUBTOTAL, v.DESCUENTO, v.CARGO_OPERADOR, v.IMPUESTO, v.TOTAL
FROM VENTA v
LEFT JOIN OPERADOR o ON o.ID_OPERADOR = v.ID_OPERADOR
LEFT JOIN OPERADOR_ITEM i ON i.ID_ITEM = v.ID_ITEM_OPERADOR
ORDER BY v.PK_ID_VENTA;

-- Resumen general de registros
SELECT 'CATEGORIA' AS TABLA, COUNT(*) AS REGISTROS FROM CATEGORIA
UNION ALL SELECT 'USUARIO', COUNT(*) FROM USUARIO
UNION ALL SELECT 'PRODUCTO', COUNT(*) FROM PRODUCTO
UNION ALL SELECT 'VENTA', COUNT(*) FROM VENTA
UNION ALL SELECT 'DETALLE_VENTA', COUNT(*) FROM DETALLE_VENTA
UNION ALL SELECT 'OPERADOR', COUNT(*) FROM OPERADOR
UNION ALL SELECT 'OPERADOR_ITEM', COUNT(*) FROM OPERADOR_ITEM
UNION ALL SELECT 'OPERADOR_MOVISTAR', COUNT(*) FROM OPERADOR_MOVISTAR
UNION ALL SELECT 'OPERADOR_CLARO', COUNT(*) FROM OPERADOR_CLARO
UNION ALL SELECT 'OPERADOR_ENTEL', COUNT(*) FROM OPERADOR_ENTEL
UNION ALL SELECT 'OPERADOR_BITEL', COUNT(*) FROM OPERADOR_BITEL;
