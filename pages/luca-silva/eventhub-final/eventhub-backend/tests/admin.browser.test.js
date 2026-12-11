const test = require('node:test');
const assert = require('node:assert/strict');
const { createServer } = require('node:http');
const { once } = require('node:events');
const { randomBytes, randomUUID } = require('node:crypto');
const { leerConfiguracion, crearPool } = require('../src/config');
const { crearApp } = require('../src/app');
const { abrirChrome } = require('./browser-cdp');

test('Administración en Chrome con la API y MySQL', { timeout: 105000 }, async t => {
    const config = leerConfiguracion();
    assert.equal(config.database.database, 'eventhub_test', 'Las pruebas escriben únicamente en eventhub_test.');
    const pool = crearPool(config.database);
    const marca = randomUUID().slice(0, 12);
    const correo = 'browser-' + marca + '@example.test';
    const correoLote = 'browser-' + marca + '-';
    const tituloEvento = 'Foro de verificación ' + marca;
    let app = crearApp({ pool, adminToken: config.adminToken });
    const server = createServer((req, res) => app(req, res));
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = 'http://127.0.0.1:' + server.address().port;
    let browser;
    t.after(async () => {
        await browser?.cerrar();
        await new Promise(resolve => server.close(resolve));
        try {
            await pool.execute('DELETE i FROM inscripciones i JOIN eventos e ON e.id = i.id_evento WHERE e.nombre = ?', [tituloEvento]);
            await pool.execute('DELETE FROM eventos WHERE nombre = ?', [tituloEvento]);
            await pool.execute('DELETE FROM participantes WHERE correo = ? OR correo LIKE ?', [correo, correoLote + '%']);
        } finally {
            await pool.end();
        }
    });
    browser = await abrirChrome();

    const erroresJs = [];
    const peticiones = [];
    browser.eventos['Runtime.exceptionThrown'] = evento => erroresJs.push(evento.exceptionDetails.text);
    browser.eventos['Runtime.consoleAPICalled'] = evento => {
        if (evento.type === 'error') erroresJs.push('console.error');
    };
    browser.eventos['Network.requestWillBeSent'] = ({ request }) => {
        const recurso = new URL(request.url);
        if (recurso.pathname.startsWith('/api/')) peticiones.push({ metodo: request.method, ruta: recurso.pathname, query: recurso.search });
    };
    await browser.enviar('Runtime.enable');
    await browser.enviar('Page.enable');
    await browser.enviar('Network.enable');

    const tabla = '.admin-table-scroll:not([hidden]) tbody';
    const titulo = '#titulo-modulo';
    const dlg = '#dialogo[open]';
    const submit = dlg + ' [type="submit"]';
    const feedback = '#aviso-modulo';
    const nombrePersona = 'Nora Campos';
    const texto = (selector, fragmento) => browser.esperar(
        'Boolean(document.querySelector(' + JSON.stringify(selector) + ')?.textContent.includes(' + JSON.stringify(fragmento) + '))',
        'No aparece «' + fragmento + '» en ' + selector
    );
    const visible = selector => browser.esperar(
        'Boolean(document.querySelector(' + JSON.stringify(selector) + ')?.getClientRects().length)',
        'No aparece el control ' + selector
    );
    const formularioCerrado = () => browser.esperar('!document.querySelector("dialog[open]")', 'El diálogo sigue abierto.');

    async function modulo(ruta, encabezado) {
        await browser.click('[data-modulo="' + ruta + '"]');
        await texto(titulo, encabezado);
    }

    async function botonDialogo(etiqueta) {
        await browser.evaluar('Array.from(document.querySelectorAll("dialog[open] button")).find(el => !el.disabled && el.textContent.trim() === ' +
            JSON.stringify(etiqueta) + ').click()');
    }

    async function accionRegistro(clave, accion) {
        await texto(tabla, clave);
        await browser.evaluar('Array.from(document.querySelectorAll(' + JSON.stringify(tabla + ' tr') + '))' +
            '.find(fila => fila.textContent.includes(' + JSON.stringify(clave) + '))' +
            '.querySelector(' + JSON.stringify('[data-accion="' + accion + '"]') + ').click()');
    }

    async function llenar(filas) {
        for (const [campo, valor] of Object.entries(filas)) await browser.llenar('#form-' + campo, valor);
    }

    async function filtrar(campo, valor) {
        await browser.llenar('#filtro-' + campo, valor);
        await browser.click('.admin-filters [type="submit"]');
    }

    async function login(token = config.adminToken) {
        await browser.llenar('#token-admin', token);
        await browser.click('#form-acceso [type="submit"]');
    }

    await t.test('Acceso claro, oscuro y automático con botón de visibilidad y ayuda', async () => {
        const sistema = value => browser.enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] });
        await sistema('dark');
        await browser.navegar(url + '/admin/#participantes', '#form-acceso');
        const activo = 'document.querySelector(".apariencia input:checked").value';
        const tipo = 'document.querySelector("#token-admin").type';
        await texto('#titulo-acceso', 'Acceso administrativo');
        assert.equal(await browser.evaluar(activo), 'auto');
        assert.equal(await browser.evaluar('document.documentElement.dataset.bsTheme'), 'dark');
        assert.equal(await browser.evaluar(tipo), 'password');
        await visible('a[href="/instalacion.html"]');
        await browser.llenar('#token-admin', 'texto de prueba');
        await browser.evaluar('document.getElementById("mostrar-token").focus()');
        await browser.tecla(' ', 'Space', 32);
        assert.equal(await browser.evaluar(tipo), 'text');
        await texto('#mostrar-token', 'Ocultar');
        await browser.click('#mostrar-token');
        assert.equal(await browser.evaluar(tipo), 'password');
        assert.equal(await browser.evaluar('document.getElementById("token-admin").value'), 'texto de prueba');
        await browser.llenar('#token-admin', '');

        for (const [modo, tema, nombre] of [['light', 'light', 'claro'], ['dark', 'dark', 'oscuro'], ['auto', 'dark', 'automatico']]) {
            if (!await browser.evaluar('document.querySelector(".apariencia").open')) await browser.click('.apariencia summary');
            await browser.click('.apariencia input[value=' + modo + ']');
            assert.equal(await browser.evaluar(activo), modo);
            assert.equal(await browser.evaluar('document.documentElement.dataset.bsTheme'), tema);
            await browser.click('.apariencia summary');
            await browser.captura('acceso-' + nombre);
            await browser.click('a[href="/instalacion.html"]');
            await texto('#titulo-instalacion', 'Instalación de EventHub');
            await visible('.apariencia summary');
            assert.equal(await browser.evaluar(activo), modo);
            assert.equal(await browser.evaluar('document.documentElement.dataset.bsTheme'), tema);
            await browser.captura('instalacion-' + nombre);
            await browser.click('.admin-back');
            await visible('#form-acceso');
            await visible('.apariencia summary');
        }
        await sistema('light');
        await browser.esperar('document.documentElement.dataset.bsTheme === "light"', 'Automático no reflejó el sistema.');
        await browser.evaluar('localStorage.removeItem("eventhub_apariencia")');
    });

    await t.test('Búsqueda de participantes, historial y restauración sin convertir ausencias a texto', async () => {
        const valor = () => browser.evaluar('document.querySelector("#filtro-q").value');
        await browser.navegar(url + '/admin/#participantes', '#form-acceso');
        await login();
        await texto(tabla, 'Marina');
        assert.equal(await valor(), '');
        await filtrar('q', 'null');
        await texto('.admin-list-status', 'No se encontraron registros');
        assert.equal(await valor(), 'null');
        assert.ok(peticiones.some(p => p.ruta === '/api/participantes' && new URLSearchParams(p.query).get('q') === 'null'));
        await browser.click('.admin-filters button[type=button]');
        await texto(tabla, 'Marina');
        assert.equal(await valor(), '');
        await browser.llenar('#filtro-q', 'Marina');
        await browser.llenar('#filtro-q', '');
        await modulo('eventos', 'Eventos');
        await browser.evaluar('history.back()');
        await texto(titulo, 'Participantes');
        assert.equal(await valor(), '');
        await browser.evaluar('history.forward()');
        await texto(titulo, 'Eventos');
        await modulo('participantes', 'Participantes');
        assert.equal(await valor(), '');
        await browser.enviar('Page.reload');
        await visible('#form-acceso');
        await login();
        await texto(tabla, 'Marina');
        assert.equal(await valor(), '');
        await browser.click('#cerrar-sesion');
        await texto('#aviso-acceso', 'Sesión cerrada');
        await login();
        await texto(tabla, 'Marina');
        assert.equal(await valor(), '');
        await browser.click('#cerrar-sesion');
        await texto('#aviso-acceso', 'Sesión cerrada');
    });

    await t.test('Token inválido, entrada autorizada, navegación, búsqueda y paginación', async () => {
        const anonimo = await fetch(url + '/api/participantes');
        assert.equal(anonimo.status, 401);
        for (let n = 1; n <= 4; n++) {
            await pool.execute('INSERT INTO participantes (nombre, apellido, correo) VALUES (?, ?, ?)',
                ['Diana', 'Páginas', correoLote + n + '@example.test']);
        }
        await browser.navegar(url + '/admin/#participantes', '#form-acceso');
        await browser.click('#mostrar-token');
        await login('x'.repeat(43));
        await texto('#aviso-acceso', 'El token no autoriza');
        assert.equal(await browser.evaluar('document.getElementById("administracion").hidden'), true);
        assert.equal(await browser.evaluar('document.querySelector("#token-admin").value'), '');
        assert.equal(await browser.evaluar('document.querySelector("#token-admin").type'), 'password');
        await browser.captura('acceso-rechazado');
        await login();
        await texto(titulo, 'Participantes');
        await visible('#apariencia-panel summary');
        await texto('.admin-pager', '1–5 de 7');
        await browser.click('[aria-label="Página siguiente"]');
        await texto('.admin-pager', '6–7 de 7');
        await browser.click('[aria-label="Página anterior"]');
        await texto('.admin-pager', '1–5 de 7');
        await filtrar('q', 'Páginas');
        await texto('.admin-pager', '1–4 de 4');
        await modulo('eventos', 'Eventos');
        await texto(tabla, 'Taller de Diseño Web');
        await modulo('inscripciones', 'Inscripciones');
        await texto(tabla, 'Marina Del Prado');
        await modulo('participantes', 'Participantes');
        assert.equal(await browser.evaluar('localStorage.length + sessionStorage.length'), 0);
    });

    await t.test('Participantes desde el formulario, validación, edición y cambio de estado', async () => {
        await browser.click('#nuevo-registro');
        await browser.click(submit);
        assert.equal(await browser.evaluar('document.activeElement.id'), 'form-nombre');
        await llenar({ nombre: 'Nora', apellido: 'Campos', correo, telefono: '1' });
        await browser.click(submit);
        await texto(dlg, '7 a 15 dígitos');
        await llenar({ telefono: '' });
        await browser.click(submit);
        await formularioCerrado();
        await texto(feedback, 'Registro creado');
        await filtrar('q', correo);
        await accionRegistro(correo, 'ver');
        await texto(dlg, nombrePersona);
        await browser.click('#cerrar-dialogo');
        await accionRegistro(correo, 'editar');
        await visible('#form-telefono');
        await llenar({ telefono: '+51 900 000 042' });
        await browser.click(submit);
        await formularioCerrado();
        await texto(tabla, '+51 900 000 042');
        await accionRegistro(correo, 'parcial');
        await botonDialogo('Desactivar');
        await formularioCerrado();
        await texto(tabla, 'Inactivo');
        await filtrar('estado', 'activo');
        await texto('.admin-list-status', 'No se encontraron');
        await filtrar('estado', 'inactivo');
        await accionRegistro(correo, 'parcial');
        await botonDialogo('Activar');
        await formularioCerrado();
        await texto('.admin-list-status', 'No se encontraron');
    });

    await t.test('Eventos y materiales, filtros por categoría, modalidad y estado', async () => {
        await modulo('eventos', 'Eventos');
        await browser.click('#nuevo-registro');
        await llenar({
            nombre: tituloEvento, descripcion: 'Prueba real de administración', categoria: 'Tecnología',
            modalidad: 'virtual', fecha: '2099-05-16', capacidad: '10', ubicacion: 'Lima', detalleModalidad: 'Videollamada', precioBase: '150'
        });
        for (const [indice, nombre, precio] of [[1, 'Kit tecnológico', '40'], [2, 'Certificado', '30'], [3, 'Material de prueba', '8']]) {
            await browser.click('[data-material-agregar]');
            await llenar({ ['extra-nombre-' + indice]: nombre, ['extra-precio-' + indice]: precio });
        }
        await browser.click('[aria-label="Retirar material 3"]');
        await browser.click(submit);
        await formularioCerrado();
        await texto(feedback, 'Registro creado');
        await filtrar('q', tituloEvento);
        await accionRegistro(tituloEvento, 'ver');
        await texto(dlg, 'Kit tecnológico');
        assert.equal(await browser.evaluar('document.querySelector("dialog").textContent.includes("Material de prueba")'), false);
        await browser.click('#cerrar-dialogo');
        await browser.llenar('#filtro-categoria', 'Tecnología');
        await filtrar('modalidad', 'presencial');
        await texto('.admin-list-status', 'No se encontraron');
        await filtrar('modalidad', 'virtual');
        await accionRegistro(tituloEvento, 'parcial');
        await botonDialogo('Desactivar');
        await formularioCerrado();
        await texto(tabla, 'Inactivo');
        await filtrar('estado', 'inactivo');
        await accionRegistro(tituloEvento, 'parcial');
        await botonDialogo('Activar');
        await formularioCerrado();
        await texto('.admin-list-status', 'No se encontraron');
        await filtrar('estado', 'activo');
        await texto(tabla, tituloEvento);
        await browser.captura('eventos-escritorio');
    });

    await t.test('Inscripciones, cotización, historial, edición y restricciones de eliminación', async () => {
        const [[persona]] = await pool.execute('SELECT id FROM participantes WHERE correo = ?', [correo]);
        const [[evento]] = await pool.execute('SELECT id FROM eventos WHERE nombre = ?', [tituloEvento]);
        await modulo('inscripciones', 'Inscripciones');
        await browser.click('#nuevo-registro');
        await texto('#form-participanteId', correo);
        await texto('#form-eventoId', tituloEvento);
        await llenar({ participanteId: String(persona.id), eventoId: String(evento.id), cupon: 'EVENTHUB10' });
        await browser.click('#seleccion-kit-tecnologico');
        await browser.click('#seleccion-certificado');
        await texto(dlg + ' [data-importe="total"]', '198.00');
        await browser.click(submit);
        await formularioCerrado();
        await texto(feedback, 'Registro creado');
        await texto(tabla, '198.00');
        await texto('#filtro-eventoId', tituloEvento);
        await texto('#filtro-participanteId', correo);
        await browser.llenar('#filtro-participanteId', String(persona.id));
        await filtrar('eventoId', String(evento.id));
        await texto('.admin-pager', '1–1 de 1');
        await accionRegistro(tituloEvento, 'ver');
        await texto(dlg, 'Desglose histórico');
        await texto(dlg, nombrePersona);
        await browser.click('#cerrar-dialogo');

        await modulo('eventos', 'Eventos');
        await filtrar('q', tituloEvento);
        await accionRegistro(tituloEvento, 'eliminar');
        await botonDialogo('Eliminar');
        await texto(dlg, 'inscripciones asociadas');
        await browser.click('#cerrar-dialogo');
        await accionRegistro(tituloEvento, 'editar');
        await visible('#form-precioBase');
        await llenar({ precioBase: '200', 'extra-nombre-1': 'Kit actualizado' });
        await browser.click(submit);
        await formularioCerrado();
        await texto(tabla, '200.00');

        await modulo('participantes', 'Participantes');
        await filtrar('q', correo);
        await accionRegistro(correo, 'eliminar');
        await botonDialogo('Eliminar');
        await texto(dlg, 'inscripciones asociadas');
        await browser.click('#cerrar-dialogo');

        await modulo('inscripciones', 'Inscripciones');
        await accionRegistro(tituloEvento, 'ver');
        await texto(dlg + ' [data-importe="total"]', '198.00');
        await texto(dlg, 'Kit tecnológico');
        await browser.click('#cerrar-dialogo');
        await accionRegistro(tituloEvento, 'editar');
        await texto(dlg + ' [data-importe="total"]', '198.00');
        await browser.click('#seleccion-certificado');
        await texto(dlg + ' [data-importe="total"]', '216.00');
        await browser.click(submit);
        await formularioCerrado();
        await texto(tabla, '216.00');

        await accionRegistro(tituloEvento, 'parcial');
        await botonDialogo('Cancelar inscripción');
        await formularioCerrado();
        await filtrar('estado', 'cancelada');
        await accionRegistro(tituloEvento, 'ver');
        await texto(dlg, 'Cancelada');
        await browser.click('#cerrar-dialogo');
        const [[guardada]] = await pool.execute('SELECT estado, total FROM inscripciones WHERE id_evento = ? AND id_participante = ?', [evento.id, persona.id]);
        assert.deepEqual(guardada, { estado: 'cancelada', total: '216.00' });
        await accionRegistro(tituloEvento, 'eliminar');
        await botonDialogo('Eliminar');
        await formularioCerrado();
        await texto(feedback, 'Registro eliminado');

        await modulo('eventos', 'Eventos');
        await filtrar('q', tituloEvento);
        await accionRegistro(tituloEvento, 'eliminar');
        await botonDialogo('Eliminar');
        await formularioCerrado();
        await texto('.admin-list-status', 'No se encontraron');
        await modulo('participantes', 'Participantes');
        await filtrar('q', correo);
        await accionRegistro(correo, 'eliminar');
        await botonDialogo('Eliminar');
        await formularioCerrado();
        await texto('.admin-list-status', 'No se encontraron');
    });

    await t.test('Móvil, teclado, cierre de sesión y rechazo del token revocado', async () => {
        await browser.enviar('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
        await modulo('eventos', 'Eventos');
        await texto(tabla, 'Conferencia de Tecnología');
        assert.equal(await browser.evaluar('document.documentElement.scrollWidth <= innerWidth'), true);
        assert.equal(await browser.evaluar('document.querySelector(".admin-table-scroll").scrollWidth > document.querySelector(".admin-table-scroll").clientWidth'), true);
        assert.equal(await browser.evaluar('document.querySelector(".admin-table-scroll").tabIndex'), 0);
        await browser.evaluar('document.getElementById("titulo-modulo").focus()');
        await browser.tecla('Tab', 'Tab', 9);
        assert.equal(await browser.evaluar('document.activeElement.id'), 'nuevo-registro');
        await browser.tecla('Enter', 'Enter', 13);
        await visible('#form-nombre');
        assert.equal(await browser.evaluar('document.querySelector("dialog").getBoundingClientRect().width < innerWidth'), true);
        await browser.captura('evento-movil');
        await browser.tecla('Escape', 'Escape', 27);
        await formularioCerrado();
        await browser.click('#cerrar-sesion');
        await texto('#aviso-acceso', 'Sesión cerrada');
        assert.equal(await browser.evaluar('document.activeElement.id'), 'token-admin');
        await visible('#apariencia-acceso summary');
        assert.equal(await browser.evaluar('document.querySelector("#token-admin").type'), 'password');
        await login();
        await texto(tabla, 'Conferencia de Tecnología');
        const nuevoToken = randomBytes(32).toString('base64url');
        app = crearApp({ pool, adminToken: nuevoToken });
        await modulo('participantes', 'Participantes');
        await texto('#aviso-acceso', 'requiere autorización de nuevo');
        await login(nuevoToken);
        await texto(tabla, 'Marina');
        await browser.enviar('Page.reload');
        await visible('#form-acceso');
        assert.equal(await browser.evaluar('document.getElementById("administracion").hidden'), true);
        assert.equal(await browser.evaluar('localStorage.length + sessionStorage.length'), 0);
    });

    await t.test('Enlace al portal público y métodos realmente usados por cada módulo', async () => {
        await browser.enviar('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
        await browser.navegar(url + '/', '#formInscripcion');
        await visible('a[href="/admin/"]');
        await visible('.pie-pagina a[href="/admin/"]');
        await texto('#listaEventos', 'Conferencia de Tecnología');
        for (const recurso of ['participantes', 'eventos', 'inscripciones']) {
            const ruta = '/api/' + recurso;
            for (const metodo of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
                const individual = !['GET', 'POST'].includes(metodo);
                assert.ok(peticiones.some(p => p.metodo === metodo && (individual ? p.ruta.startsWith(ruta + '/') : p.ruta === ruta)), metodo + ' ' + ruta);
            }
            assert.ok(peticiones.some(p => p.metodo === 'GET' && p.ruta.startsWith(ruta + '/')), 'GET individual ' + ruta);
        }
        assert.deepEqual(erroresJs, []);
    });
});
