const test = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { crearApp } = require('../src/app');
const { crearPool, leerConfiguracion } = require('../src/config');

const ejecucion = randomUUID();
const identidad = (sufijo, cambios = {}) => ({
    nombre: 'Ana', apellido: 'García', correo: 'prueba-' + ejecucion + '-' + sufijo + '@example.test', ...cambios
});
const eventoDemo = (cambios = {}) => ({
    nombre: 'Prueba EventHub ' + ejecucion,
    descripcion: 'Evento ficticio creado por la prueba.',
    categoria: 'tecnologia',
    modalidad: 'presencial',
    fecha: '2099-09-16',
    ubicacion: 'Lima',
    detalleModalidad: 'Sala de prueba',
    precioBase: 40,
    materiales: [{ id: 'kit', nombre: 'Kit de prueba', precio: 5 }],
    capacidad: 5,
    estado: 'activo',
    ...cambios
});
const rutas = { p: '/api/participantes', e: '/api/eventos', i: '/api/inscripciones' };

test('API HTTP y MySQL con datos aislados', async t => {
    const config = leerConfiguracion();
    assert.equal(config.database.database, 'eventhub_test', 'Las pruebas escriben únicamente en eventhub_test.');
    const pool = crearPool(config.database);
    const creados = { eventos: [], inscripciones: [] };
    let server;
    let baseUrl;

    t.after(async () => {
        if (server) await new Promise(resolve => server.close(resolve));
        try {
            for (const id of creados.inscripciones) await pool.execute('DELETE FROM inscripciones WHERE id = ?', [id]);
            for (const id of creados.eventos) await pool.execute('DELETE FROM eventos WHERE id = ?', [id]);
            await pool.execute('DELETE FROM participantes WHERE correo LIKE ?', ['prueba-' + ejecucion + '-%@example.test']);
        } finally {
            await pool.end();
        }
    });

    async function arrancar(poolHttp = pool) {
        server = crearApp({ pool: poolHttp, adminToken: config.adminToken }).listen(0, '127.0.0.1');
        await once(server, 'listening');
        baseUrl = 'http://127.0.0.1:' + server.address().port;
    }

    async function llamar(metodo, ruta, { datos, raw, admin = false, cookie, status = 200, cabeceras } = {}) {
        const headers = { ...cabeceras };
        if (admin) headers.Authorization = 'Bearer ' + config.adminToken;
        if (cookie) headers.Cookie = cookie;
        if ((datos !== undefined || raw !== undefined) && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
        const respuesta = await fetch(baseUrl + ruta, {
            method: metodo, headers, body: raw ?? (datos === undefined ? undefined : JSON.stringify(datos)),
            signal: AbortSignal.timeout(10000)
        });
        const json = respuesta.status === 204 ? null : await respuesta.json();
        if (respuesta.status === 201 && json?.data?.id) {
            if (ruta === rutas.e) creados.eventos.push(json.data.id);
            if (ruta === rutas.i) creados.inscripciones.push(json.data.id);
        }
        const esperados = Array.isArray(status) ? status : [status];
        assert.ok(esperados.includes(respuesta.status), metodo + ' ' + ruta + ': ' +
            respuesta.status + ' (esperado: ' + esperados.join(', ') + ') ' + JSON.stringify(json?.error));
        return { json, data: json?.data, headers: respuesta.headers, status: respuesta.status };
    }

    const admin = { admin: true };
    const registro = (eventoId, participante, cambios = {}) => ({
        eventoId, participante, aceptaCondiciones: true, ...cambios
    });
    const crearEvento = async cambios => (await llamar('POST', rutas.e, {
        ...admin, datos: eventoDemo(cambios), status: 201
    })).data;
    const claveSesion = respuesta => respuesta.headers.get('set-cookie').split(';')[0];

    await arrancar();

    await t.test('Conexión, privilegios, esquema y página estática', async () => {
        const [[{ version, db }]] = await pool.execute('SELECT VERSION() AS version, DATABASE() AS db');
        assert.match(version, /^8\.4\./);
        assert.equal(db, 'eventhub_test');
        const [grants] = await pool.query('SHOW GRANTS FOR CURRENT_USER');
        const permisos = grants.map(fila => Object.values(fila)[0].replaceAll('\\', ''));
        assert.ok(permisos.some(linea => linea.startsWith('GRANT SELECT, INSERT, UPDATE, DELETE ON ' + '\x60eventhub_test\x60.*')));
        assert.equal(grants.length, 2);
        const [tablas] = await pool.execute(
            'SELECT TABLE_NAME AS nombre, ENGINE AS motor FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? ORDER BY TABLE_NAME',
            [db]
        );
        assert.deepEqual(tablas, ['eventos', 'inscripciones', 'participantes'].map(nombre => ({ nombre, motor: 'InnoDB' })));
        const [planCupo] = await pool.execute(
            "EXPLAIN SELECT COUNT(*) FROM inscripciones WHERE id_evento = ? AND estado = 'activa'", [1]
        );
        assert.equal(planCupo[0].key, 'ix_inscripcion_cupo');
        const paths = [
            '/', '/js/app.js', '/js/modelos/evento.js', '/js/modelos/eventoPresencial.js', '/js/modelos/eventoVirtual.js',
            '/css/eventos.css', '/assets/bootstrap/css/bootstrap.min.css', '/assets/bootstrap/js/bootstrap.bundle.min.js',
            '/assets/bootstrap-icons/bootstrap-icons.css', '/assets/bootstrap-icons/fonts/bootstrap-icons.woff2'
        ];
        await Promise.all(paths.map(async ruta => {
            const respuesta = await fetch(baseUrl + ruta);
            assert.equal(respuesta.status, 200, ruta);
            if (ruta === '/') assert.match(await respuesta.text(), /id="formInscripcion"/);
            else await respuesta.arrayBuffer();
        }));
        for (const ruta of ['/.env.example', '/formulario', '/pages/formulario.html']) {
            assert.equal((await fetch(baseUrl + ruta)).status, 404, ruta);
        }
    });

    await t.test('Guía de instalación pública y token administrativo privado', async () => {
        const guia = await fetch(baseUrl + '/README.md');
        assert.equal(guia.status, 200);
        assert.match(guia.headers.get('content-type'), /^text\/plain/);
        const textoGuia = await guia.text();
        assert.match(textoGuia, /token:admin/);
        assert.ok(!textoGuia.includes(config.adminToken));
        const instalacion = await fetch(baseUrl + '/instalacion.html');
        assert.equal(instalacion.status, 200);
        assert.match(instalacion.headers.get('content-type'), /^text\/html/);
        const html = await instalacion.text();
        for (const nombre of ['INSTALAR_EVENTHUB.bat', 'INICIAR_EVENTHUB.bat', 'CONSULTAR_TOKEN.bat']) assert.ok(html.includes(nombre));
        assert.ok(!html.includes(config.adminToken));
        for (const ruta of ['/admin/', '/js/admin/main.js', rutas.e, rutas.p, rutas.i, '/.env',
            '/eventhub-backend/.env', '/api/token']) {
            const respuesta = await fetch(baseUrl + ruta);
            assert.ok(!(await respuesta.text()).includes(config.adminToken), 'Token privado en ' + ruta);
            if (ruta.includes('.env') || ruta === '/api/token') assert.equal(respuesta.status, 404, ruta);
        }
    });

    await t.test('Cabeceras, solicitudes entre orígenes y datos inválidos', async () => {
        const inicio = await fetch(baseUrl + '/');
        assert.match(inicio.headers.get('content-security-policy'), /default-src 'self'.*frame-ancestors 'none'/);
        assert.equal(inicio.headers.get('x-content-type-options'), 'nosniff');
        const preflight = await fetch(baseUrl + rutas.i, { method: 'OPTIONS', headers: {
            Origin: 'http://otro.example.test', 'Access-Control-Request-Method': 'POST',
            'Access-Control-Request-Headers': 'content-type'
        } });
        assert.equal(preflight.headers.get('access-control-allow-origin'), null);
        for (const cabeceras of [
            { 'Content-Type': 'text/plain', Origin: 'http://otro.example.test' },
            { 'Content-Type': 'application/json; charset=ISO-8859-1' },
            { 'Content-Type': 'application/json', 'Content-Encoding': 'no-admitida' }
        ]) {
            const { json } = await llamar('POST', rutas.i, { datos: {}, cabeceras, status: 415 });
            assert.equal(json.error.code, 'TIPO_CONTENIDO');
        }
        const { json } = await llamar('POST', rutas.i, { datos: { texto: 'a'.repeat(33000) }, status: 413 });
        assert.equal(json.error.code, 'LIMITE');
        const pagina = await llamar('GET', rutas.p + '?q=' + encodeURIComponent('%_'), admin);
        assert.equal(pagina.json.meta.total, 0, 'El filtro trata comodines introducidos como texto literal.');
    });

    await t.test('Participantes CRUD, paginación, validación y protección administrativa', async () => {
        const documento = identidad('crud');
        await llamar('GET', rutas.p, { status: 401 });
        await llamar('POST', rutas.p, { datos: documento, status: 401 });
        await llamar('POST', rutas.p, { ...admin, datos: { ...documento, telefono: '1' }, status: 400 });
        const nuevo = await llamar('POST', rutas.p, { ...admin, datos: documento, status: 201 });
        const ruta = rutas.p + '/' + nuevo.data.id;
        assert.equal(nuevo.headers.get('location'), ruta);
        assert.equal(nuevo.data.telefono, null);
        await llamar('POST', rutas.p, {
            ...admin, datos: { ...documento, correo: documento.correo.toUpperCase() }, status: 409
        });
        const { json } = await llamar('GET', rutas.p + '?q=' + documento.correo + '&limite=1', admin);
        assert.deepEqual(json.meta, { pagina: 1, limite: 1, total: 1 });
        assert.equal((await llamar('GET', ruta, admin)).data.id, nuevo.data.id);
        await llamar('PUT', ruta, { ...admin, datos: { nombre: 'Elena' }, status: 400 });
        const reemplazo = await llamar('PUT', ruta, {
            ...admin, datos: { ...documento, nombre: 'Elena', estado: 'activo', telefono: '+51 900 000 002' }
        });
        assert.equal(reemplazo.data.nombre, 'Elena');
        const parcial = await llamar('PATCH', ruta, { ...admin, datos: { estado: 'inactivo' } });
        assert.equal(parcial.data.telefono, '+51 900 000 002');
        assert.equal(parcial.data.estado, 'inactivo');
        await llamar('DELETE', ruta, { ...admin, status: 204 });
        await llamar('GET', ruta, { ...admin, status: 404 });
    });

    await t.test('Eventos CRUD, catálogo público, fecha, errores JSON y montos válidos', async () => {
        await llamar('POST', rutas.e, { datos: eventoDemo(), status: 401 });
        await llamar('POST', rutas.e, { ...admin, datos: eventoDemo({ precioBase: -1 }), status: 400 });
        await llamar('POST', rutas.e, { ...admin, raw: '{', status: 400 });
        const nuevo = await crearEvento({ estado: 'inactivo' });
        const ruta = rutas.e + '/' + nuevo.id;
        await llamar('GET', ruta, { status: 404 });
        assert.equal((await llamar('GET', ruta, admin)).data.estado, 'inactivo');
        await llamar('PUT', ruta, { ...admin, datos: { precioBase: 70 }, status: 400 });
        const reemplazo = await llamar('PUT', ruta, {
            ...admin, datos: eventoDemo({ precioBase: 70, modalidad: 'virtual', detalleModalidad: 'Videollamada' })
        });
        assert.equal(reemplazo.data.modalidad, 'virtual');
        const parcial = await llamar('PATCH', ruta, { ...admin, datos: { precioBase: '72.15' } });
        assert.equal(parcial.data.precioBase, 72.15);
        assert.equal(parcial.data.fecha, '2099-09-16');
        const lista = await llamar('GET', rutas.e + '?q=' + ejecucion + '&categoria=tecnologia&modalidad=virtual');
        assert.ok(lista.data.some(evento => evento.id === nuevo.id));
        const sinCoincidencias = await llamar('GET', rutas.e + '?q=' + ejecucion + '&modalidad=presencial');
        assert.equal(sinCoincidencias.json.meta.total, 0);
        await llamar('GET', rutas.e + '?modalidad=hibrida', { status: 400 });
        await llamar('GET', rutas.e + '/inválido', { status: 400 });
        await llamar('GET', '/api/desconocida', { status: 404 });
        await llamar('DELETE', ruta, { ...admin, status: 204 });
        await llamar('GET', ruta, { status: 404 });
    });

    await t.test('Cuatro regresiones económicas persistidas, cupón inválido e importe enviado por cliente', async () => {
        for (const [eventoId, sufijo, materialesIds, cupon, esperado] of [
            [2, 'c1', [], null, [100, 0, 100]],
            [1, 'c2', ['kit', 'certificado'], 'EVENTHUB10', [220, 22, 198]],
            [3, 'c3', ['networking', 'taller'], 'EVENTHUB10', [140, 14, 126]],
            [2, 'c4', ['plantillas', 'asesoria'], ' eventhub10 ', [175, 17.5, 157.5]]
        ]) {
            const { data } = await llamar('POST', rutas.i, {
                datos: registro(eventoId, identidad(sufijo), { materialesIds, cupon }), status: 201
            });
            const fin = await llamar('GET', rutas.i + '/' + data.id, admin);
            const { subtotal, descuento, total } = fin.data.detallePago;
            assert.deepEqual([subtotal, descuento, total], esperado);
        }
        const datos = registro(2, identidad('invalido'));
        for (const cambio of [{ cupon: 'INVENTADO' }, { total: 0 }, { materialesIds: ['networking'] }, { aceptaCondiciones: false }]) {
            await llamar('POST', rutas.i, { datos: { ...datos, ...cambio }, status: 400 });
        }
        const [[{ total }]] = await pool.execute('SELECT COUNT(*) AS total FROM participantes WHERE correo = ?', [datos.participante.correo]);
        assert.equal(total, 0);
    });

    await t.test('Inscripciones CRUD, integridad FK y desglose histórico', async () => {
        const evento = await crearEvento();
        const participante = (await llamar('POST', rutas.p, { ...admin, datos: identidad('insc'), status: 201 })).data;
        const alta = await llamar('POST', rutas.i, {
            ...admin, datos: { participanteId: participante.id, eventoId: evento.id, materialesIds: ['kit'] }, status: 201
        });
        const ruta = rutas.i + '/' + alta.data.id;
        assert.equal(alta.data.detallePago.total, 45);
        assert.equal(alta.headers.get('location'), ruta);
        await assert.rejects(pool.execute('UPDATE eventos SET materiales = ? WHERE id = ?', ['{}', evento.id]),
            { code: 'ER_CHECK_CONSTRAINT_VIOLATED' });
        await assert.rejects(pool.execute('UPDATE inscripciones SET total = ? WHERE id = ?', [1, alta.data.id]),
            { code: 'ER_CHECK_CONSTRAINT_VIOLATED' });
        await assert.rejects(pool.execute(
            'INSERT INTO inscripciones (id_participante, id_evento, precio_base, materiales, total_materiales, subtotal, cupon, descuento, total) ' +
            'SELECT id_participante, id_evento, precio_base, materiales, total_materiales, subtotal, cupon, descuento, total ' +
            'FROM inscripciones WHERE id = ?', [alta.data.id]
        ), { code: 'ER_DUP_ENTRY' });
        assert.equal((await llamar('GET', rutas.i + '?eventoId=' + evento.id, admin)).data.length, 1);
        await llamar('DELETE', rutas.e + '/' + evento.id, { ...admin, status: 409 });
        await llamar('DELETE', rutas.p + '/' + participante.id, { ...admin, status: 409 });
        await llamar('PATCH', rutas.e + '/' + evento.id, { ...admin, datos: { precioBase: 55 } });
        assert.equal((await llamar('GET', ruta, admin)).data.detallePago.total, 45);
        await llamar('PUT', ruta, { ...admin, datos: { cupon: 'EVENTHUB10' }, status: 400 });
        const reemplazada = await llamar('PUT', ruta, {
            ...admin, datos: { estado: 'activa', materialesIds: ['kit'], cupon: null }
        });
        assert.equal(reemplazada.data.detallePago.total, 45);
        const parcial = await llamar('PATCH', ruta, { ...admin, datos: { cupon: 'EVENTHUB10' } });
        assert.equal(parcial.data.detallePago.total, 54);
        const cancelada = await llamar('PATCH', ruta, { ...admin, datos: { estado: 'cancelada' } });
        assert.equal(cancelada.data.estado, 'cancelada');
        assert.ok(cancelada.data.canceladaEn);
        assert.equal(cancelada.data.detallePago.total, 54);
        await llamar('PATCH', ruta, { ...admin, datos: { estado: 'activa' }, status: 409 });
        await llamar('DELETE', ruta, { ...admin, status: 204 });
        await llamar('GET', ruta, { ...admin, status: 404 });
        await llamar('DELETE', rutas.e + '/' + evento.id, { ...admin, status: 204 });
    });

    await t.test('Sesión propia, protección contra acceso por correo, cancelación y reinscripción', async () => {
        const evento = await crearEvento({ capacidad: 1 });
        const datos = registro(evento.id, identidad('sesion'));
        const alta = await llamar('POST', rutas.i, { datos, status: 201 });
        const cookie = claveSesion(alta);
        const ruta = rutas.i + '/' + alta.data.id;
        assert.match(alta.headers.get('set-cookie'), /HttpOnly/);
        assert.match(alta.headers.get('set-cookie'), /SameSite=Strict/);
        assert.ok(!JSON.stringify(alta.json).includes('acceso'));
        await llamar('GET', ruta, { status: 401 });
        await llamar('GET', rutas.i + '?correo=' + datos.participante.correo, { status: 401 });
        await llamar('PUT', ruta, { cookie, datos: {}, status: 401 });
        await llamar('DELETE', ruta, { cookie, status: 401 });
        await llamar('PATCH', ruta, { cookie, datos: { cupon: 'EVENTHUB10' }, status: 400 });
        const otroEvento = await crearEvento();
        const otraAlta = await llamar('POST', rutas.i, { datos: registro(otroEvento.id, identidad('ajena')), status: 201 });
        const cookieAjena = claveSesion(otraAlta);
        await llamar('GET', ruta, { cookie: cookieAjena, status: 404 });
        await llamar('PATCH', ruta, { cookie: cookieAjena, datos: { estado: 'cancelada' }, status: 404 });
        assert.deepEqual((await llamar('GET', rutas.i, { cookie })).data.map(fila => fila.id), [alta.data.id]);
        await llamar('PATCH', ruta, { cookie, datos: { estado: 'cancelada' } });
        const nueva = await llamar('POST', rutas.i, { cookie, datos, status: 201 });
        assert.notEqual(nueva.data.id, alta.data.id);
        assert.equal((await llamar('GET', ruta, { cookie })).data.estado, 'cancelada');
        assert.equal((await llamar('GET', rutas.i + '?estado=activa', { cookie })).data.length, 1);
    });

    await t.test('Duplicados concurrentes, correo consistente, cupos y rollback', async () => {
        const evento = await crearEvento({ capacidad: 2 });
        const persona = identidad('duplicada');
        const duplicadas = await Promise.all([
            llamar('POST', rutas.i, { datos: registro(evento.id, persona), status: [201, 409] }),
            llamar('POST', rutas.i, { datos: registro(evento.id, persona), status: [201, 409] })
        ]);
        assert.equal(duplicadas.filter(resultado => resultado.data).length, 1);
        assert.equal(duplicadas.find(resultado => resultado.status === 409).json.error.code, 'INSCRIPCION_DUPLICADA');

        const otro = await crearEvento();
        await llamar('POST', rutas.i, {
            datos: registro(otro.id, { ...persona, nombre: 'Otra' }), status: 409
        });
        const misma = await llamar('POST', rutas.i, {
            datos: registro(otro.id, { ...persona, nombre: 'ANA', apellido: 'Garcia', correo: persona.correo.toUpperCase() }),
            status: 201
        });
        assert.equal(misma.data.participanteId, duplicadas.find(resultado => resultado.data).data.participanteId);

        const solicitantes = [identidad('cupo-a'), identidad('cupo-b')];
        const altas = await Promise.all(solicitantes.map(participante =>
            llamar('POST', rutas.i, { datos: registro(evento.id, participante), status: [201, 409] })
        ));
        assert.equal(altas.filter(resultado => resultado.data).length, 1);
        assert.equal(altas.find(resultado => resultado.status === 409).json.error.code, 'SIN_CUPOS');
        const [personas] = await pool.execute(
            'SELECT correo FROM participantes WHERE correo IN (?, ?)', solicitantes.map(persona => persona.correo)
        );
        assert.deepEqual(personas.map(persona => persona.correo), [altas.find(resultado => resultado.data).data.participante.correo]);
        const cupo = await llamar('GET', rutas.i + '?eventoId=' + evento.id + '&estado=activa', admin);
        assert.equal(cupo.json.meta.total, 2);
        await llamar('PATCH', rutas.e + '/' + evento.id, { ...admin, datos: { capacidad: 1 }, status: 409 });
    });

    await t.test('Registros y sesión sobreviven a un reinicio de la aplicación y el pool', async () => {
        const evento = await crearEvento();
        const alta = await llamar('POST', rutas.i, { datos: registro(evento.id, identidad('persistencia')), status: 201 });
        const cookie = claveSesion(alta);
        await new Promise(resolve => server.close(resolve));
        const otroPool = crearPool(config.database);
        try {
            await arrancar(otroPool);
            const persistida = await llamar('GET', rutas.i + '/' + alta.data.id, { cookie });
            assert.deepEqual(persistida.data.detallePago, alta.data.detallePago);
            assert.equal(persistida.data.participanteId, alta.data.participanteId);
        } finally {
            await new Promise(resolve => server.close(resolve));
            server = null;
            await otroPool.end();
        }
    });
});
