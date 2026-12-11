const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { crearApp } = require('../src/app');
const { crearPool, leerConfiguracion } = require('../src/config');
const { abrirChrome } = require('./browser-cdp');

test('Portal público y administración en Chrome con MySQL', { timeout: 120000 }, async t => {
    const config = leerConfiguracion();
    assert.equal(config.database.database, 'eventhub_test', 'Las pruebas escriben únicamente en eventhub_test.');
    const marca = randomUUID().slice(0, 12);
    const baseCorreo = 'fase4-' + marca + '-';
    const correo = sufijo => baseCorreo + sufijo + '@example.test';
    const tituloEvento = 'Foro de integración ' + marca;
    const prefijoPaginacion = 'Paginación ' + marca + ' ';
    const persona = { nombre: 'Ana', apellido: 'Ríos', correo: correo('principal'), telefono: '' };
    const legacy = JSON.stringify([{ nombre: 'Registro local antiguo', correo: null, telefono: null }]);
    const erroresJs = [];
    let pool, server, puerto, url, publico, admin, eventoId, altaId;
    let retrasarCatalogo = true;
    let falloCatalogo = false;
    let modoAlta = '';
    let solicitudesAlta = 0;

    async function iniciar() {
        pool = crearPool(config.database);
        const app = crearApp({ pool, adminToken: config.adminToken });
        server = createServer((req, res) => {
            const ruta = req.url.split('?')[0];
            if (req.method === 'GET' && ruta === '/api/eventos' && !req.headers.authorization) {
                if (falloCatalogo) {
                    res.writeHead(503, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: { message: 'Catálogo temporalmente no disponible.' } }));
                    return;
                }
                if (retrasarCatalogo) {
                    setTimeout(() => app(req, res), 1200);
                    return;
                }
            }
            if (req.method === 'POST' && ruta === '/api/inscripciones' && !req.headers.authorization) {
                solicitudesAlta++;
                if (modoAlta === 'servidor') {
                    res.writeHead(503, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ error: { message: 'Servicio temporalmente no disponible.' } }));
                    return;
                }
                if (modoAlta === 'red') {
                    req.socket.destroy();
                    return;
                }
                if (modoAlta === 'lenta') {
                    setTimeout(() => app(req, res), 650);
                    return;
                }
            }
            app(req, res);
        });
        server.listen(puerto || 0, '127.0.0.1');
        await once(server, 'listening');
        puerto = server.address().port;
        url = 'http://127.0.0.1:' + puerto;
    }

    await iniciar();
    t.after(async () => {
        await Promise.all([publico?.cerrar(), admin?.cerrar()]);
        await new Promise(resolve => server.close(resolve));
        try {
            await pool.execute('DELETE i FROM inscripciones i JOIN participantes p ON p.id = i.id_participante WHERE p.correo LIKE ?', [baseCorreo + '%']);
            await pool.execute('DELETE FROM participantes WHERE correo LIKE ?', [baseCorreo + '%']);
            await pool.execute('DELETE FROM eventos WHERE nombre = ? OR nombre LIKE ?', [tituloEvento, prefijoPaginacion + '%']);
        } finally {
            await pool.end();
        }
    });

    publico = await abrirChrome();
    admin = await abrirChrome();
    for (const browser of [publico, admin]) {
        browser.eventos['Runtime.exceptionThrown'] = evento => erroresJs.push(evento.exceptionDetails.text);
        browser.eventos['Runtime.consoleAPICalled'] = evento => {
            if (evento.type === 'error') erroresJs.push('console.error');
        };
        await browser.enviar('Runtime.enable');
        await browser.enviar('Page.enable');
    }
    const selCatalogo = '#listaEventos';
    const selEstado = '#mensajeSinResultados';
    const selMis = '#contenedorInscripciones';
    const selMensaje = '#mensajeInscripcion';
    const tabla = '.admin-table-scroll:not([hidden]) tbody';
    const dialogo = '#dialogo[open]';

    function texto(browser, selector, fragmento) {
        return browser.esperar(
            'Boolean(document.querySelector(' + JSON.stringify(selector) + ')?.textContent.includes(' + JSON.stringify(fragmento) + '))',
            'No aparece «' + fragmento + '» en ' + selector
        );
    }

    function esperarNodo(browser, selector) {
        return browser.esperar('Boolean(document.querySelector(' + JSON.stringify(selector) + ')?.getClientRects().length)',
            'No aparece ' + selector);
    }

    async function login(modulo) {
        await admin.navegar(url + '/admin/#' + modulo, '#form-acceso');
        await admin.llenar('#token-admin', config.adminToken);
        await admin.click('#form-acceso [type=submit]');
        await esperarNodo(admin, '#administracion:not([hidden])');
    }

    async function vista(modulo, titulo) {
        await admin.click('[data-modulo="' + modulo + '"]');
        await texto(admin, '#titulo-modulo', titulo);
    }

    async function filtrarAdmin(campo, valor) {
        await admin.llenar('#filtro-' + campo, valor);
        await admin.click('.admin-filters [type=submit]');
    }

    async function accionAdmin(nombre, accion) {
        await texto(admin, tabla, nombre);
        await admin.evaluar('Array.from(document.querySelectorAll(' + JSON.stringify(tabla + ' tr') + '))' +
            '.find(f => f.textContent.includes(' + JSON.stringify(nombre) + '))' +
            '.querySelector(' + JSON.stringify('[data-accion="' + accion + '"]') + ').click()');
    }

    async function botonDialogo(etiqueta) {
        await admin.evaluar('Array.from(document.querySelectorAll("dialog[open] button")).find(b => b.textContent.trim() === ' +
            JSON.stringify(etiqueta) + ').click()');
    }

    async function llenarAdmin(campos) {
        for (const [id, valor] of Object.entries(campos)) await admin.llenar('#form-' + id, valor);
    }

    const cerrarModalAdmin = () => admin.esperar('!document.querySelector("dialog[open]")', 'El diálogo administrativo sigue abierto.');
    const cargarCatalogo = async () => {
        await publico.click('#actualizarEventos');
        await publico.esperar('document.getElementById("listaEventos").getAttribute("aria-busy")==="false"', 'No terminó la consulta del catálogo.');
    };
    const tarjeta = id => '[data-evento-id="' + id + '"]';
    const registro = id => '[data-inscripcion-id="' + id + '"]';
    const valor = (browser, id) => browser.evaluar('document.getElementById(' + JSON.stringify(id) + ').value');

    async function prepararAlta(browser, id, datos, extras = [], cupon = '') {
        await browser.click('#formInscripcion button[type=reset]');
        await browser.click(tarjeta(id) + ' [data-inscribirme]');
        for (const [campo, valorCampo] of Object.entries(datos)) await browser.llenar('#' + campo, valorCampo);
        for (const extra of extras) await browser.click('#extra-' + extra);
        if (cupon) {
            await browser.llenar('#cuponDescuento', cupon);
            await browser.click('#btnAplicarCupon');
        }
        await browser.click('#aceptarCondiciones');
    }

    async function recargar(browser) {
        await browser.evaluar('window.recargaEventHub = true');
        await browser.enviar('Page.reload');
        await browser.esperar('document.readyState==="complete" && !window.recargaEventHub', 'No se cargó un documento nuevo.');
    }

    await t.test('Carga, buscador, categorías, modal, selector y valores vacíos', async () => {
        await publico.navegar(url + '/', '#formInscripcion');
        await texto(publico, selEstado, 'Cargando eventos');
        assert.equal(await publico.evaluar('document.getElementById("btnRegistrar").disabled'), true);
        retrasarCatalogo = false;
        await texto(publico, selCatalogo, 'Conferencia de Tecnología');
        await texto(publico, selMis, 'Todavía no tienes inscripciones');
        await publico.evaluar('localStorage.setItem("eventhub_inscripciones",' + JSON.stringify(legacy) + ')');
        await publico.llenar('#buscarEvento', 'tecnologia');
        assert.equal(await publico.evaluar('document.querySelectorAll("#listaEventos > :not([hidden])").length'), 1);
        await publico.llenar('#filtroCategoria', 'educacion');
        await texto(publico, selEstado, 'No se encontraron eventos');
        await publico.llenar('#buscarEvento', '');
        assert.equal(await publico.evaluar('document.querySelector("#listaEventos > :not([hidden]) .card-title").textContent'), 'Taller de Diseño Web');
        await publico.llenar('#filtroCategoria', '');
        await publico.click(tarjeta(2) + ' [data-ver-detalles]');
        await texto(publico, '#modalInformacion', 'Plataforma:');
        await publico.esperar('document.activeElement.id==="modalDetallesEvento"', 'El modal no recibió el foco.');
        await publico.tecla('Escape', 'Escape', 27);
        await publico.esperar('document.activeElement.matches("[data-ver-detalles]")', 'El cierre del modal no devolvió el foco.');
        await publico.click(tarjeta(2) + ' [data-inscribirme]');
        assert.equal(await valor(publico, 'eventoSeleccionado'), '2');
        await texto(publico, '#totalInscripcion', '100.00');
        for (const campo of ['correo', 'telefono', 'cuponDescuento']) assert.equal(await valor(publico, campo), '');
        await publico.llenar('#cuponDescuento', 'INVALIDO');
        await publico.click('#btnAplicarCupon');
        await texto(publico, '#mensajeCupon', 'no es válido');
        await texto(publico, '#totalInscripcion', '100.00');
        await publico.click('#formInscripcion button[type=reset]');
        for (const campo of ['eventoSeleccionado', 'correo', 'telefono', 'cuponDescuento']) assert.equal(await valor(publico, campo), '');
        await login('eventos');
        for (const campo of ['filtro-q', 'filtro-categoria']) assert.equal(await valor(admin, campo), '');
    });

    await t.test('Alta y edición administrativas visibles en catálogo y formulario; evento inactivo', async () => {
        await admin.click('#nuevo-registro');
        await esperarNodo(admin, '#form-nombre');
        await llenarAdmin({
            nombre: tituloEvento, descripcion: '<b>Evento de prueba de integración</b>', categoria: 'Datos abiertos',
            modalidad: 'presencial', fecha: '2099-01-16', capacidad: '1', ubicacion: 'Lima',
            detalleModalidad: 'Sala de prueba', precioBase: '80'
        });
        await admin.click('[data-material-agregar]');
        await llenarAdmin({ 'extra-nombre-1': 'Kit inicial', 'extra-precio-1': '25' });
        await admin.click(dialogo + ' [type=submit]');
        await cerrarModalAdmin();
        [{ id: eventoId }] = (await pool.execute('SELECT id FROM eventos WHERE nombre = ?', [tituloEvento]))[0];
        await cargarCatalogo();
        await texto(publico, tarjeta(eventoId), '80.00');
        await texto(publico, tarjeta(eventoId) + ' [data-descripcion]', '<b>Evento de prueba de integración</b>');
        assert.equal(await publico.evaluar('document.querySelectorAll(' + JSON.stringify(tarjeta(eventoId) + ' [data-descripcion] b') + ').length'), 0);
        await texto(publico, '#filtroCategoria', 'Datos abiertos');
        await publico.click(tarjeta(eventoId) + ' [data-inscribirme]');
        await publico.click('#extra-kit-inicial');
        await texto(publico, '#totalInscripcion', '105.00');

        await filtrarAdmin('q', tituloEvento);
        await accionAdmin(tituloEvento, 'editar');
        await esperarNodo(admin, '#form-precioBase');
        await llenarAdmin({ precioBase: '100', 'extra-nombre-1': 'Kit actualizado', 'extra-precio-1': '30' });
        await admin.click(dialogo + ' [type=submit]');
        await cerrarModalAdmin();
        await cargarCatalogo();
        await texto(publico, tarjeta(eventoId), '100.00');
        await texto(publico, '#listaExtrasFormulario', 'Kit actualizado (+ S/ 30.00)');
        await texto(publico, '#totalInscripcion', '130.00');
        await accionAdmin(tituloEvento, 'parcial');
        await botonDialogo('Desactivar');
        await cerrarModalAdmin();
        await prepararAlta(publico, eventoId, persona);
        await publico.click('#btnRegistrar');
        await texto(publico, selMensaje, 'evento no admite inscripciones');
        assert.equal(await valor(publico, 'correo'), persona.correo);
        await cargarCatalogo();
        assert.equal(await publico.evaluar('document.querySelectorAll(' + JSON.stringify(tarjeta(eventoId)) + ').length'), 0);
        assert.equal(await valor(publico, 'eventoSeleccionado'), '');
        assert.equal(await valor(publico, 'correo'), persona.correo);
        await accionAdmin(tituloEvento, 'parcial');
        await botonDialogo('Activar');
        await cerrarModalAdmin();
        await cargarCatalogo();
        await texto(publico, tarjeta(eventoId), tituloEvento);
    });

    await t.test('Errores, validación, envío único y alta pública efectiva en MySQL y administración', async () => {
        await prepararAlta(publico, eventoId, persona, ['kit-inicial'], 'EVENTHUB10');
        await texto(publico, '#totalInscripcion', '117.00');
        const antes = solicitudesAlta;
        await publico.llenar('#telefono', '12');
        await publico.click('#btnRegistrar');
        await texto(publico, selMensaje, '7 a 15 dígitos');
        await publico.llenar('#telefono', '');
        await publico.llenar('#cuponDescuento', 'INVALIDO');
        await publico.click('#btnRegistrar');
        await texto(publico, selMensaje, 'Revisa el cupón');
        assert.equal(solicitudesAlta, antes);
        await publico.llenar('#cuponDescuento', 'EVENTHUB10');

        for (const [modo, mensaje] of [['servidor', 'Servicio temporalmente no disponible'], ['red', 'No se pudo conectar']]) {
            modoAlta = modo;
            await publico.click('#btnRegistrar');
            await texto(publico, selMensaje, mensaje);
            assert.equal(await valor(publico, 'correo'), persona.correo);
            assert.equal(await publico.evaluar('document.getElementById("extra-kit-inicial").checked'), true);
            assert.equal(await publico.evaluar('document.getElementById("mensajeInscripcion").classList.contains("alert-success")'), false);
        }
        const [[{ total }]] = await pool.execute('SELECT COUNT(*) AS total FROM participantes WHERE correo = ?', [persona.correo]);
        assert.equal(total, 0);

        const previas = solicitudesAlta;
        modoAlta = 'lenta';
        await publico.click('#btnRegistrar');
        await texto(publico, selMensaje, 'Registrando tu inscripción');
        assert.equal(await publico.evaluar('document.getElementById("btnRegistrar").disabled'), true);
        await publico.evaluar('document.getElementById("formInscripcion").requestSubmit()');
        await texto(publico, selMensaje, 'Total confirmado: S/ 117.00');
        modoAlta = '';
        assert.equal(solicitudesAlta - previas, 1);
        await texto(publico, selMis, tituloEvento);
        const [[alta]] = await pool.execute(
            'SELECT i.id, i.precio_base, i.subtotal, i.descuento, i.total, i.cupon, p.telefono FROM inscripciones i ' +
            'JOIN participantes p ON p.id=i.id_participante WHERE p.correo=? AND i.id_evento=?', [persona.correo, eventoId]
        );
        altaId = alta.id;
        const { id, ...desglose } = alta;
        assert.deepEqual(desglose, { precio_base: '100.00', subtotal: '130.00', descuento: '13.00', total: '117.00',
            cupon: 'EVENTHUB10', telefono: null });
        assert.equal(await valor(publico, 'correo'), '');
        await vista('inscripciones', 'Inscripciones');
        await texto(admin, tabla, tituloEvento);
        await texto(admin, tabla, '117.00');
        await publico.captura('inscripcion-publica');
    });

    await t.test('Duplicados, cupos, identidad y participantes inactivos', async () => {
        for (const [id, datos, mensaje] of [
            [eventoId, persona, 'ya tiene una inscripción activa'],
            [eventoId, { ...persona, correo: correo('sin-cupo') }, 'no tiene cupos disponibles'],
            [2, { ...persona, apellido: 'Santos' }, 'asociado a otro nombre o apellido'],
            [2, { nombre: 'Lucía', apellido: 'Paredes', correo: 'lucia@example.test', telefono: '' }, 'No es posible inscribir']
        ]) {
            await prepararAlta(publico, id, datos);
            await publico.click('#btnRegistrar');
            await texto(publico, selMensaje, mensaje);
            assert.equal(await valor(publico, 'correo'), datos.correo);
        }
        const [[{ total }]] = await pool.execute('SELECT COUNT(*) AS total FROM participantes WHERE correo = ?', [correo('sin-cupo')]);
        assert.equal(total, 0);
    });

    await t.test('Persistencia al recargar y reiniciar Express, aislamiento de sesiones e historial', async () => {
        await recargar(publico);
        await texto(publico, registro(altaId), '117.00');
        await new Promise(resolve => server.close(resolve));
        await pool.end();
        await iniciar();
        await recargar(publico);
        await texto(publico, registro(altaId), '117.00');
        assert.equal(await publico.evaluar('localStorage.getItem("eventhub_inscripciones")'), legacy);

        await admin.navegar(url + '/', '#formInscripcion');
        await texto(admin, selMis, 'Todavía no tienes inscripciones');
        await texto(admin, selCatalogo, 'Taller de Diseño Web');
        await prepararAlta(admin, 2, { ...persona, correo: correo('sesion-ajena') });
        await admin.click('#btnRegistrar');
        await texto(admin, selMensaje, 'Total confirmado: S/ 100.00');
        const ajena = await admin.evaluar('fetch("/api/inscripciones/' + altaId + '").then(r => r.status)');
        const cambiarAjena = await admin.evaluar('fetch("/api/inscripciones/' + altaId +
            '",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({estado:"cancelada"})}).then(r => r.status)');
        assert.equal(ajena, 404);
        assert.equal(cambiarAjena, 404);
        assert.equal(await admin.evaluar('document.querySelectorAll(' + JSON.stringify(registro(altaId)) + ').length'), 0);

        await login('eventos');
        await filtrarAdmin('q', tituloEvento);
        await accionAdmin(tituloEvento, 'editar');
        await esperarNodo(admin, '#form-precioBase');
        await llenarAdmin({ precioBase: '120' });
        await admin.click(dialogo + ' [type=submit]');
        await cerrarModalAdmin();
        await cargarCatalogo();
        await texto(publico, tarjeta(eventoId), '120.00');
        await publico.click('#actualizarInscripciones');
        await texto(publico, registro(altaId), '117.00');
        await vista('inscripciones', 'Inscripciones');
        await texto(admin, tabla, '117.00');
    });

    await t.test('Cancelación pública, reflejo administrativo, reinscripción y cuatro importes de regresión', async () => {
        await publico.click(registro(altaId) + ' button[data-cancelar-inscripcion]');
        await texto(publico, '#dialogo[open]', 'El historial quedará disponible');
        await publico.tecla('Escape', 'Escape', 27);
        await publico.esperar('!document.querySelector("dialog[open]")', 'El diálogo público no se cerró con Escape.');
        await texto(publico, registro(altaId), 'Activa');
        await publico.click(registro(altaId) + ' button[data-cancelar-inscripcion]');
        await publico.click('#dialogo[open] .btn-danger');
        await texto(publico, registro(altaId), 'Cancelada');
        await texto(publico, registro(altaId), 'Importe histórico de la inscripción: S/ 117.00');
        await filtrarAdmin('estado', 'cancelada');
        await texto(admin, tabla, tituloEvento);
        await texto(admin, tabla, 'Cancelada');

        await prepararAlta(publico, eventoId, persona);
        await publico.click('#btnRegistrar');
        await texto(publico, selMensaje, 'Total confirmado: S/ 120.00');
        await publico.esperar('document.querySelectorAll("#contenedorInscripciones [data-estado=activa]").length===1', 'Falta la reinscripción.');
        assert.equal(await publico.evaluar('document.querySelector(' + JSON.stringify(registro(altaId)) + ').dataset.estado'), 'cancelada');

        for (const [evento, sufijo, extras, cupon, total] of [
            [2, 'principal', [], '', '100.00'],
            [1, 'conferencia', ['kit', 'certificado'], 'EVENTHUB10', '198.00'],
            [3, 'feria', ['networking', 'taller'], 'EVENTHUB10', '126.00'],
            [2, 'taller', ['plantillas', 'asesoria'], 'EVENTHUB10', '157.50']
        ]) {
            await prepararAlta(publico, evento, { ...persona, correo: correo(sufijo) }, extras, cupon);
            await texto(publico, '#totalInscripcion', total);
            await publico.click('#btnRegistrar');
            await texto(publico, selMensaje, 'Total confirmado: S/ ' + total);
        }
        assert.equal(await publico.evaluar('localStorage.getItem("eventhub_inscripciones")'), legacy);
    });

    await t.test('Catálogo paginado completo, estado vacío, móvil y navegación con teclado', async () => {
        falloCatalogo = true;
        await cargarCatalogo();
        await texto(publico, selEstado, 'No se pudo actualizar el catálogo');
        await texto(publico, tarjeta(eventoId), tituloEvento);
        falloCatalogo = false;
        await cargarCatalogo();
        assert.equal(await publico.evaluar('document.getElementById("mensajeSinResultados").textContent'), '');

        const temporal = prefijoPaginacion + 'temporal';
        await vista('eventos', 'Eventos');
        await admin.click('#nuevo-registro');
        await esperarNodo(admin, '#form-nombre');
        await llenarAdmin({
            nombre: temporal, descripcion: 'Registro desechable', categoria: 'Tecnología',
            modalidad: 'presencial', fecha: '2099-02-01', capacidad: '1', ubicacion: 'Lima',
            detalleModalidad: 'Sala de prueba', precioBase: '5'
        });
        await admin.click(dialogo + ' [type=submit]');
        await cerrarModalAdmin();
        await cargarCatalogo();
        await texto(publico, selCatalogo, temporal);
        await filtrarAdmin('q', temporal);
        await accionAdmin(temporal, 'eliminar');
        await botonDialogo('Eliminar');
        await cerrarModalAdmin();
        await cargarCatalogo();
        assert.equal(await publico.evaluar('document.getElementById("listaEventos").textContent.includes(' + JSON.stringify(temporal) + ')'), false);

        const lote = Array.from({ length: 101 }, (_, i) => [
            prefijoPaginacion + (i + 1), 'Evento ficticio', 'prueba-paginacion', 'virtual', '2099-09-16',
            'En línea', 'Sala de prueba', 5, '[]', 4
        ]);
        await pool.query(
            'INSERT INTO eventos (nombre, descripcion, categoria, modalidad, fecha, ubicacion, detalle_modalidad, precio_base, materiales, capacidad) VALUES ?',
            [lote]
        );
        await cargarCatalogo();
        assert.equal(await publico.evaluar('document.querySelectorAll("#listaEventos .tarjeta-evento").length'), 105);
        assert.equal(await publico.evaluar('document.querySelectorAll("#eventoSeleccionado option").length'), 106);
        await publico.llenar('#buscarEvento', prefijoPaginacion + '101');
        assert.equal(await publico.evaluar('document.querySelectorAll("#listaEventos > :not([hidden])").length'), 1);
        await publico.llenar('#buscarEvento', '');
        await pool.execute('DELETE FROM eventos WHERE nombre LIKE ?', [prefijoPaginacion + '%']);

        const ids = [1, 2, 3, eventoId];
        try {
            await pool.query("UPDATE eventos SET estado='inactivo' WHERE id IN (?)", [ids]);
            await cargarCatalogo();
            await texto(publico, selEstado, 'No hay eventos disponibles');
            assert.equal(await publico.evaluar('document.getElementById("btnRegistrar").disabled'), true);
        } finally {
            await pool.query("UPDATE eventos SET estado='activo' WHERE id IN (?)", [ids]);
        }
        await cargarCatalogo();
        await publico.enviar('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
        assert.equal(await publico.evaluar('document.documentElement.scrollWidth <= innerWidth'), true);
        await publico.evaluar('document.querySelector(' + JSON.stringify(tarjeta(1) + ' [data-ver-detalles]') + ').focus()');
        await publico.tecla('Tab', 'Tab', 9);
        assert.equal(await publico.evaluar('document.activeElement.matches("[data-inscribirme]")'), true);
        await publico.tecla('Enter', 'Enter', 13);
        assert.equal(await valor(publico, 'eventoSeleccionado'), '1');
        assert.equal(await publico.evaluar('document.activeElement.id'), 'eventoSeleccionado');
        await publico.captura('formulario-publico-movil');
        assert.deepEqual(erroresJs, []);
    });
});
