-- Ampliación ficticia para un esquema de revisión que contiene solo seed.sql.
-- Selecciona previamente ese esquema. Usa una conexión exclusiva para la carga.
START TRANSACTION;

SET @eventhub_ampliar_demo = COALESCE(
    DATABASE() IN ('eventhub', 'eventhub_test')
    AND (SELECT COUNT(*) FROM eventos) = 3
    AND (SELECT COUNT(*) FROM participantes) = 3
    AND (SELECT COUNT(*) FROM inscripciones) = 3
    AND (SELECT COUNT(*) FROM eventos WHERE
        (id = 1 AND nombre = 'Conferencia de Tecnología' AND precio_base = 150)
        OR (id = 2 AND nombre = 'Taller de Diseño Web' AND precio_base = 100)
        OR (id = 3 AND nombre = 'Feria de Emprendedores' AND precio_base = 60)) = 3
    AND (SELECT COUNT(*) FROM participantes WHERE
        (id = 1 AND correo = 'marina@example.test' AND estado = 'activo')
        OR (id = 2 AND correo = 'diego@example.test' AND estado = 'activo')
        OR (id = 3 AND correo = 'lucia@example.test' AND estado = 'inactivo')) = 3
    AND (SELECT COUNT(*) FROM inscripciones WHERE
        (id = 1 AND id_participante = 1 AND id_evento = 1 AND estado = 'activa')
        OR (id = 2 AND id_participante = 2 AND id_evento = 2 AND estado = 'activa')
        OR (id = 3 AND id_participante = 1 AND id_evento = 3 AND estado = 'cancelada')) = 3,
    FALSE
);

INSERT INTO eventos (id, nombre, descripcion, categoria, modalidad, fecha, ubicacion,
    detalle_modalidad, precio_base, materiales, capacidad, estado)
SELECT demo.* FROM (VALUES
    ROW(4, 'Laboratorio de prototipos', 'Diseña y prueba un prototipo interactivo en equipo.',
        'tecnologia', 'presencial', '2027-02-20', 'Sede demo, Lima', 'Aula demo A',
        80.00, '[{"id":"guia","nombre":"Guía de prototipos","precio":15}]', 3, 'activo'),
    ROW(5, 'Clínica de accesibilidad web', 'Revisa navegación con teclado y contraste en una página web.',
        'educacion', 'virtual', '2027-02-27', 'Evento virtual', 'Sala virtual de demostración',
        50.00, '[{"id":"plantillas","nombre":"Plantillas de revisión","precio":12.50}]', 4, 'activo'),
    ROW(6, 'Encuentro de proyectos creativos', 'Presenta una idea y recibe comentarios de otros participantes.',
        'emprendimiento', 'presencial', '2027-03-06', 'Sede demo, Lima', 'Auditorio demo',
        35.00, '[]', 10, 'activo'),
    ROW(7, 'Introducción a la fotografía', 'Ejercita los fundamentos de exposición y composición.',
        'arte', 'virtual', '2027-01-09', 'Evento virtual', 'Sala virtual de demostración',
        45.00, '[]', 15, 'inactivo'),
    ROW(8, 'Taller de datos abiertos', 'Explora y visualiza datos públicos con ejercicios prácticos.',
        'tecnologia', 'virtual', '2027-03-20', 'Evento virtual', 'Sala virtual de demostración',
        70.00, '[{"id":"cuaderno","nombre":"Cuaderno de ejercicios","precio":8.75}]', 6, 'activo')
) AS demo WHERE @eventhub_ampliar_demo;

INSERT INTO participantes (id, nombre, apellido, correo, estado)
SELECT demo.* FROM (VALUES
    ROW(4, 'Amelia', 'Río', 'amelia.demo@example.test', 'activo'),
    ROW(5, 'Bruno', 'Olmo', 'bruno.demo@example.test', 'activo'),
    ROW(6, 'Celia', 'Duna', 'celia.demo@example.test', 'activo'),
    ROW(7, 'Darío', 'Sauce', 'dario.demo@example.test', 'activo'),
    ROW(8, 'Elisa', 'Nube', 'elisa.demo@example.test', 'activo'),
    ROW(9, 'Fabio', 'Lago', 'fabio.demo@example.test', 'activo'),
    ROW(10, 'Gala', 'Valle', 'gala.demo@example.test', 'activo'),
    ROW(11, 'Hugo', 'Monte', 'hugo.demo@example.test', 'inactivo'),
    ROW(12, 'Inés', 'Pino', 'ines.demo@example.test', 'activo')
) AS demo WHERE @eventhub_ampliar_demo;

INSERT INTO inscripciones (id, id_participante, id_evento, precio_base, materiales,
    total_materiales, subtotal, cupon, descuento, total, estado, creada_en, cancelada_en)
WITH seleccion AS (
    SELECT demo.* FROM (VALUES
        ROW(4, 4, 1, 'kit', 'EVENTHUB10', 'activa'),
        ROW(5, 5, 2, 'plantillas', NULL, 'activa'),
        ROW(6, 6, 3, 'networking', 'EVENTHUB10', 'activa'),
        ROW(7, 4, 4, 'guia', NULL, 'activa'),
        ROW(8, 5, 4, NULL, NULL, 'activa'),
        ROW(9, 6, 4, 'guia', 'EVENTHUB10', 'activa'),
        ROW(10, 7, 5, 'plantillas', 'EVENTHUB10', 'activa'),
        ROW(11, 8, 5, NULL, NULL, 'activa'),
        ROW(12, 9, 6, NULL, NULL, 'activa'),
        ROW(13, 11, 7, NULL, NULL, 'cancelada'),
        ROW(14, 10, 8, 'cuaderno', 'EVENTHUB10', 'activa'),
        ROW(15, 12, 8, NULL, NULL, 'activa'),
        ROW(16, 3, 5, 'plantillas', NULL, 'cancelada')
    ) AS demo(id, participante, evento, extra, cupon, estado)
),
importes AS (
    SELECT s.*, e.precio_base, m.id AS material_id, m.nombre AS material_nombre,
        COALESCE(m.precio, 0.00) AS extras, e.precio_base + COALESCE(m.precio, 0.00) AS subtotal
    FROM seleccion AS s
    JOIN eventos AS e ON e.id = s.evento
    LEFT JOIN JSON_TABLE(e.materiales, '$[*]' COLUMNS (
        id VARCHAR(40) PATH '$.id', nombre VARCHAR(100) PATH '$.nombre',
        precio DECIMAL(10,2) PATH '$.precio'
    )) AS m ON m.id = s.extra
    WHERE @eventhub_ampliar_demo
),
cotizaciones AS (
    SELECT importes.*, IF(cupon IS NULL, 0.00, ROUND(subtotal * 0.10, 2)) AS descuento
    FROM importes
)
SELECT id, participante, evento, precio_base,
    IF(material_id IS NULL, JSON_ARRAY(),
        JSON_ARRAY(JSON_OBJECT('id', material_id, 'nombre', material_nombre, 'precio', extras))),
    extras, subtotal, cupon, descuento, subtotal - descuento, estado,
    CURRENT_TIMESTAMP - INTERVAL 2 HOUR,
    IF(estado = 'cancelada', CURRENT_TIMESTAMP - INTERVAL 1 HOUR, NULL)
FROM cotizaciones;

COMMIT;

SELECT IF(@eventhub_ampliar_demo, 'Demostración ampliada', 'Sin cambios: se requiere la semilla de revisión intacta') AS resultado,
    (SELECT COUNT(*) FROM eventos) AS eventos,
    (SELECT COUNT(*) FROM participantes) AS participantes,
    (SELECT COUNT(*) FROM inscripciones) AS inscripciones;
