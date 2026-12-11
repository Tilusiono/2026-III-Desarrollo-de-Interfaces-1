-- Carga de demostración para un esquema vacío. Repetirla conserva los datos.
START TRANSACTION;

SET @eventhub_demo_vacio = NOT EXISTS (SELECT 1 FROM eventos)
    AND NOT EXISTS (SELECT 1 FROM participantes)
    AND NOT EXISTS (SELECT 1 FROM inscripciones);

INSERT INTO eventos (id, nombre, descripcion, categoria, modalidad, fecha, ubicacion,
    detalle_modalidad, precio_base, materiales, capacidad)
SELECT demo.* FROM (VALUES
    ROW(1, 'Conferencia de Tecnología', 'Conoce las últimas tendencias en inteligencia artificial y desarrollo web.',
     'tecnologia', 'presencial', '2027-01-16', 'Lima, Perú', 'Sede por confirmar', 150.00,
     '[{"id":"kit","nombre":"Kit tecnológico","precio":40},{"id":"taller","nombre":"Taller práctico","precio":60},{"id":"certificado","nombre":"Certificado","precio":30}]', 40),
    ROW(2, 'Taller de Diseño Web', 'Aprende fundamentos de diseño, accesibilidad y experiencia de usuario.',
     'educacion', 'virtual', '2027-01-23', 'Evento virtual', 'Plataforma por confirmar', 100.00,
     '[{"id":"plantillas","nombre":"Plantillas premium","precio":25},{"id":"asesoria","nombre":"Asesoría personalizada","precio":50},{"id":"certificado","nombre":"Certificado","precio":20}]', 25),
    ROW(3, 'Feria de Emprendedores', 'Descubre nuevos proyectos, conecta con emprendedores y aprende sobre negocios.',
     'emprendimiento', 'presencial', '2027-02-06', 'Lima, Perú', 'Sede por confirmar', 60.00,
     '[{"id":"material","nombre":"Material de negocios","precio":20},{"id":"networking","nombre":"Acceso a networking","precio":35},{"id":"taller","nombre":"Taller empresarial","precio":45}]', 60)
) AS demo WHERE @eventhub_demo_vacio;

INSERT INTO participantes (id, nombre, apellido, correo, telefono, estado)
SELECT demo.* FROM (VALUES
    ROW(1, 'Marina', 'Del Prado', 'marina@example.test', NULL, 'activo'),
    ROW(2, 'Diego', 'Alarcón', 'diego@example.test', '900000001', 'activo'),
    ROW(3, 'Lucía', 'Paredes', 'lucia@example.test', NULL, 'inactivo')
) AS demo WHERE @eventhub_demo_vacio;

INSERT INTO inscripciones (id, id_participante, id_evento, precio_base, materiales,
    total_materiales, subtotal, cupon, descuento, total, estado, cancelada_en)
SELECT demo.* FROM (VALUES
    ROW(1, 1, 1, 150.00, '[{"id":"kit","nombre":"Kit tecnológico","precio":40},{"id":"certificado","nombre":"Certificado","precio":30}]',
     70.00, 220.00, 'EVENTHUB10', 22.00, 198.00, 'activa', NULL),
    ROW(2, 2, 2, 100.00, '[]', 0.00, 100.00, NULL, 0.00, 100.00, 'activa', NULL),
    ROW(3, 1, 3, 60.00, '[]', 0.00, 60.00, NULL, 0.00, 60.00, 'cancelada', CURRENT_TIMESTAMP)
) AS demo WHERE @eventhub_demo_vacio;

COMMIT;
