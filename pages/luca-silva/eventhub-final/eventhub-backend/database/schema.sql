CREATE TABLE IF NOT EXISTS participantes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(80) NOT NULL,
    apellido VARCHAR(80) NOT NULL,
    correo VARCHAR(254) NOT NULL,
    telefono VARCHAR(40),
    estado VARCHAR(12) NOT NULL DEFAULT 'activo',
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_participante_correo UNIQUE (correo),
    CONSTRAINT ck_participante_estado CHECK (estado IN ('activo', 'inactivo'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_as_ci;

CREATE TABLE IF NOT EXISTS eventos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    descripcion VARCHAR(2000) NOT NULL,
    categoria VARCHAR(45) NOT NULL,
    modalidad VARCHAR(12) NOT NULL,
    fecha DATE NOT NULL,
    ubicacion VARCHAR(180) NOT NULL,
    detalle_modalidad VARCHAR(240) NOT NULL,
    precio_base DECIMAL(10,2) NOT NULL,
    materiales JSON NOT NULL,
    capacidad INT UNSIGNED NOT NULL,
    estado VARCHAR(12) NOT NULL DEFAULT 'activo',
    creado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX ix_evento_catalogo (estado, fecha, id),
    CONSTRAINT ck_evento_modalidad CHECK (modalidad IN ('presencial', 'virtual')),
    CONSTRAINT ck_evento_precio CHECK (precio_base >= 0),
    CONSTRAINT ck_evento_capacidad CHECK (capacidad BETWEEN 1 AND 100000),
    CONSTRAINT ck_evento_estado CHECK (estado IN ('activo', 'inactivo')),
    CONSTRAINT ck_evento_materiales CHECK (
        JSON_SCHEMA_VALID(
            '{"type":"array","maxItems":20,"items":{"type":"object","required":["id","nombre","precio"],"additionalProperties":false,"properties":{"id":{"type":"string","pattern":"^[a-z0-9-]{1,40}$"},"nombre":{"type":"string","minLength":1,"maxLength":100},"precio":{"type":"number","minimum":0,"maximum":99999999.99}}}}',
            materiales
        )
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_as_ci;

CREATE TABLE IF NOT EXISTS inscripciones (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_participante BIGINT UNSIGNED NOT NULL,
    id_evento BIGINT UNSIGNED NOT NULL,
    precio_base DECIMAL(10,2) NOT NULL,
    materiales JSON NOT NULL,
    total_materiales DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,
    cupon VARCHAR(30),
    descuento DECIMAL(10,2) NOT NULL,
    total DECIMAL(10,2) NOT NULL,
    estado VARCHAR(12) NOT NULL DEFAULT 'activa',
    acceso_hash BINARY(32),
    creada_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    cancelada_en TIMESTAMP NULL,
    activa TINYINT GENERATED ALWAYS AS (CASE WHEN estado = 'activa' THEN 1 ELSE NULL END) STORED,
    CONSTRAINT uq_inscripcion_activa UNIQUE (id_participante, id_evento, activa),
    INDEX ix_inscripcion_cupo (id_evento, estado),
    INDEX ix_inscripcion_acceso (acceso_hash, id),
    CONSTRAINT fk_inscripcion_participante FOREIGN KEY (id_participante)
        REFERENCES participantes(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_inscripcion_evento FOREIGN KEY (id_evento)
        REFERENCES eventos(id) ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT ck_inscripcion_estado CHECK (
        (estado = 'activa' AND cancelada_en IS NULL)
        OR (estado = 'cancelada' AND cancelada_en IS NOT NULL)
    ),
    CONSTRAINT ck_inscripcion_materiales CHECK (
        JSON_SCHEMA_VALID(
            '{"type":"array","maxItems":20,"items":{"type":"object","required":["id","nombre","precio"],"additionalProperties":false,"properties":{"id":{"type":"string","pattern":"^[a-z0-9-]{1,40}$"},"nombre":{"type":"string","minLength":1,"maxLength":100},"precio":{"type":"number","minimum":0,"maximum":99999999.99}}}}',
            materiales
        )
    ),
    CONSTRAINT ck_inscripcion_importes CHECK (
        precio_base >= 0 AND total_materiales >= 0 AND descuento >= 0 AND total >= 0
        AND subtotal = precio_base + total_materiales AND total = subtotal - descuento
        AND (
            (cupon IS NULL AND descuento = 0)
            OR (cupon IS NOT NULL AND cupon = 'EVENTHUB10' AND descuento = ROUND(subtotal * 0.10, 2))
        )
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_as_ci;
