const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { crearApp } = require('../src/app');
const { crearPool, leerConfiguracion } = require('../src/config');
const { abrirChrome } = require('./browser-cdp');

function calcularContraste({ texto, fondo, pseudo }) {
    function luminancia(rgb) {
        const canales = rgb.map(valor => {
            const n = valor / 255;
            return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * canales[0] + 0.7152 * canales[1] + 0.0722 * canales[2];
    }
    const [r, g, azul, opacidad = 1] = getComputedStyle(document.querySelector(texto), pseudo).color.match(/[\d.]+/g).map(Number);
    const base = getComputedStyle(document.querySelector(fondo)).backgroundColor.match(/[\d.]+/g).slice(0, 3).map(Number);
    const compuesto = [r, g, azul].map((canal, i) => canal * opacidad + base[i] * (1 - opacidad));
    const a = luminancia(compuesto);
    const b = luminancia(base);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test('Apariencia, contraste y distribución de EventHub en Chromium', { timeout: 60000 }, async t => {
    const config = leerConfiguracion();
    assert.equal(config.database.database, 'eventhub_test', 'Usa la instancia MySQL aislada.');
    const pool = crearPool(config.database);
    const server = crearApp({ pool, adminToken: config.adminToken }).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = 'http://127.0.0.1:' + server.address().port;
    let browser;
    t.after(async () => {
        await browser?.cerrar();
        await new Promise(resolve => server.close(resolve));
        await pool.end();
    });
    browser = await abrirChrome();
    const errores = [];
    async function observar(pestana) {
        pestana.eventos['Runtime.exceptionThrown'] = evento => errores.push(evento.exceptionDetails.text);
        pestana.eventos['Runtime.consoleAPICalled'] = evento => {
            if (evento.type === 'error') errores.push('console.error');
        };
        pestana.eventos['Log.entryAdded'] = ({ entry }) => {
            if (entry.source === 'security' && entry.level === 'error') errores.push(entry.text);
        };
        pestana.eventos['Inspector.targetCrashed'] = () => errores.push('La pestaña se bloqueó');
        await pestana.enviar('Inspector.enable');
        await pestana.enviar('Runtime.enable');
        await pestana.enviar('Page.enable');
        await pestana.enviar('Log.enable');
    }
    await observar(browser);
    const { product, userAgent } = await browser.enviar('Browser.getVersion');
    t.diagnostic(product + ' · ' + userAgent);
    await browser.enviar('Page.addScriptToEvaluateOnNewDocument', { source: '(' + (() => {
        const observador = new MutationObserver(() => {
            if (!document.querySelector('link[rel="stylesheet"]')) return;
            window.temaAntesDeEstilos = document.documentElement.dataset.bsTheme ?? 'sin tema';
            observador.disconnect();
        });
        observador.observe(document, { childList: true, subtree: true });
    }).toString() + ')()' });

    const resumen = 'details.apariencia > summary';
    const opciones = 'details.apariencia input:checked';
    const estiloSistema = value => browser.enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] });
    const pantalla = (width, height, mobile = false) => browser.enviar('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    const tema = esperado => browser.esperar('document.documentElement.dataset.bsTheme === ' + JSON.stringify(esperado),
        'No se aplicó el tema ' + esperado);
    const presente = selector => browser.esperar('Boolean(document.querySelector(' + JSON.stringify(selector) + ')?.getClientRects().length)',
        'No aparece ' + selector);

    function puntoVisible(selector, borde) {
        const elemento = document.querySelector(selector);
        elemento.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
        const caja = elemento.getBoundingClientRect();
        const x = borde ? caja.right - 4 : caja.left + caja.width / 2;
        const y = caja.top + caja.height / 2;
        const destino = document.elementFromPoint(x, y);
        if (borde ? destino !== elemento : !elemento.contains(destino)) {
            throw new Error('No se puede pulsar la zona de ' + selector);
        }
        return { x, y };
    }

    async function pulsar(pestana, selector, borde = false) {
        const { x, y } = await pestana.evaluar('(' + puntoVisible.toString() + ')(' +
            JSON.stringify(selector) + ',' + borde + ')');
        await pestana.clickEn(x, y);
    }

    async function elegir(valor, zona = 'radio', pestana = browser) {
        if (!await pestana.evaluar('document.querySelector(".apariencia").open')) await pulsar(pestana, resumen);
        const fila = 'label[for="eventhub-apariencia-' + valor + '"]';
        const parte = { radio: ' input', icono: ' i', texto: ' span', espacio: '' };
        await pulsar(pestana, fila + parte[zona], zona === 'espacio');
        assert.equal(await pestana.evaluar('document.querySelector(' + JSON.stringify(opciones) + ').value'), valor,
            'Selección mediante ' + zona + ' en ' + valor);
    }

    function observarElecciones() {
        const selector = document.querySelector('.apariencia');
        const conteo = { cambios: 0, escrituras: 0, dibujos: 0, sinteticos: 0 };
        window.conteoApariencia = conteo;
        selector.addEventListener('change', evento => {
            conteo.cambios++;
            if (!evento.isTrusted) conteo.sinteticos++;
        });
        const guardar = Storage.prototype.setItem;
        Storage.prototype.setItem = function (clave, valor) {
            if (this === localStorage && clave === 'eventhub_apariencia') conteo.escrituras++;
            return guardar.call(this, clave, valor);
        };
        const observador = new MutationObserver(registros => { conteo.dibujos += registros.length; });
        observador.observe(selector.querySelector('summary > span:last-child'), { childList: true });
    }

    async function verificarZonas() {
        assert.equal(await browser.evaluar('Array.from(document.querySelectorAll(".apariencia input")).every(' +
            'r=>r.labels.length===1 && r.labels[0].htmlFor===r.id && document.querySelectorAll("#"+r.id).length===1)'), true);
        await browser.evaluar('(' + observarElecciones.toString() + ')()');
        let elecciones = 0;
        for (const zona of ['radio', 'texto', 'icono', 'espacio']) {
            for (const modo of ['light', 'dark', 'auto']) {
                await browser.tecla('Escape', 'Escape', 27);
                await elegir(modo, zona);
                const esperado = modo === 'auto' ? await browser.evaluar(
                    'matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"') : modo;
                await tema(esperado);
                assert.equal(await browser.evaluar('localStorage.getItem("eventhub_apariencia")'), modo);
                elecciones++;
                assert.deepEqual(await browser.evaluar('window.conteoApariencia'),
                    { cambios: elecciones, escrituras: elecciones, dibujos: elecciones, sinteticos: 0 }, zona + ' · ' + modo);
            }
        }

        for (const [modo, zona] of [['dark', 'texto'], ['light', 'icono'], ['auto', 'espacio']]) {
            await elegir(modo, zona);
            elecciones++;
        }
        await elegir('auto', 'texto');
        assert.deepEqual(await browser.evaluar('window.conteoApariencia'),
            { cambios: elecciones, escrituras: elecciones, dibujos: elecciones, sinteticos: 0 });
        await pulsar(browser, 'main:not([hidden]) h1');
        assert.equal(await browser.evaluar('document.querySelector(".apariencia").open'), false);
    }

    async function contraste(casos) {
        for (const definicion of casos) {
            const ratio = await browser.evaluar('(' + calcularContraste.toString() + ')(' + JSON.stringify(definicion) + ')');
            assert.ok(ratio >= 4.5, definicion.texto + ' tiene contraste ' + ratio.toFixed(2));
            t.diagnostic(definicion.texto + ' · ' + ratio.toFixed(2) + ':1');
        }
    }

    async function camposVacios(ids) {
        const estados = await browser.evaluar(JSON.stringify(ids) +
            '.map(id => { const c = document.getElementById(id); return [id,c.value,c.defaultValue,c.matches(":-webkit-autofill")]; })');
        for (const estado of estados) assert.deepEqual(estado.slice(1), ['', '', false], estado[0]);
    }

    await t.test('Modo automático, sistema operativo, teclado y persistencia antes del render', async () => {
        await pantalla(1366, 768);
        await estiloSistema('dark');
        await browser.navegar(url + '/', resumen);
        await tema('dark');
        assert.equal(await browser.evaluar('window.temaAntesDeEstilos'), 'dark');
        assert.equal(await browser.evaluar('localStorage.length'), 0);
        assert.equal(await browser.evaluar('document.querySelector(' + JSON.stringify(opciones) + ').value'), 'auto');
        await estiloSistema('light');
        await tema('light');
        await browser.evaluar('document.querySelector(' + JSON.stringify(resumen) + ').focus()');
        await browser.tecla('Enter', 'Enter', 13);
        assert.equal(await browser.evaluar('document.querySelector("details.apariencia").open'), true);
        await browser.tecla('Tab', 'Tab', 9);
        assert.equal(await browser.evaluar('document.activeElement.value'), 'auto');
        await browser.tecla('ArrowUp', 'ArrowUp', 38);
        await tema('dark');
        assert.equal(await browser.evaluar('localStorage.getItem("eventhub_apariencia")'), 'dark');
        await browser.tecla('Escape', 'Escape', 27);
        assert.equal(await browser.evaluar('document.activeElement.matches("details.apariencia summary")'), true);
        assert.equal(await browser.evaluar('document.querySelector("details.apariencia").open'), false);
        await browser.tecla('Enter', 'Enter', 13);
        await browser.tecla('Tab', 'Tab', 9);
        await browser.tecla('Tab', 'Tab', 9);
        await browser.esperar('!document.querySelector("details.apariencia").open', 'Tab no cerró el menú al salir.');
        await estiloSistema('dark');
        await estiloSistema('light');
        await tema('dark');
        await browser.evaluar('window.marcaTema = true');
        await browser.enviar('Page.reload');
        await browser.esperar('document.readyState==="complete" && !window.marcaTema && window.temaAntesDeEstilos==="dark"',
            'Se perdió la apariencia oscura al recargar.');
        assert.deepEqual(await browser.evaluar('Object.keys(localStorage)'), ['eventhub_apariencia']);
    });

    await t.test('Cada zona de las tres filas cambia una sola vez en el portal', async () => {
        await verificarZonas();
    });

    await t.test('Portal en ambos temas, modal, formulario, footer y móvil', async () => {
        const carta = '#listaEventos article.tarjeta-evento';
        await presente(carta);
        for (const modo of ['dark', 'light']) {
            await elegir(modo);
            await tema(modo);
            await browser.tecla('Escape', 'Escape', 27);
            await contraste([
                { texto: carta + ' .card-title', fondo: carta },
                { texto: carta + ' .card-text', fondo: carta },
                { texto: '#correo', fondo: '#correo', pseudo: '::placeholder' },
                { texto: '.pie-pagina a', fondo: '.pie-pagina' }
            ]);
            await browser.evaluar('window.scrollTo({top:0,behavior:"instant"})');
            await browser.captura('portal-' + (modo === 'dark' ? 'oscuro' : 'claro'));
            await browser.click(carta + ' [data-ver-detalles]');
            await browser.esperar('document.activeElement.id==="modalDetallesEvento"', 'El modal no obtuvo el foco.');
            await contraste([{ texto: '#modalDescripcion', fondo: '#modalDetallesEvento .modal-content' }]);
            await browser.tecla('Escape', 'Escape', 27);
            await browser.esperar('!document.querySelector(".modal-backdrop")', 'El modal no terminó de cerrarse.');
        }
        assert.ok(await browser.evaluar('Array.from(document.querySelectorAll("footer a[href^=\\"#\\"]")).every(a=>document.querySelector(a.hash))'));
        await camposVacios(['correo', 'telefono', 'cuponDescuento']);
        await browser.click(carta + ' [data-inscribirme]');
        await browser.llenar('#correo', 'prueba@example.test');
        await browser.llenar('#telefono', '900000000');
        await browser.llenar('#cuponDescuento', 'EVENTHUB10');
        await browser.click('#formInscripcion [type=reset]');
        await camposVacios(['correo', 'telefono', 'cuponDescuento']);
        await pantalla(390, 844, true);
        await elegir('dark', 'texto');
        await browser.tecla('Escape', 'Escape', 27);
        await tema('dark');
        await browser.evaluar('window.scrollTo({top:0,behavior:"instant"})');
        assert.equal(await browser.evaluar('document.documentElement.scrollWidth <= innerWidth'), true);
        assert.ok(await browser.evaluar('document.querySelector("details.apariencia").getBoundingClientRect().right <= innerWidth'));
        await browser.captura('portal-movil-oscuro');
        await browser.evaluar('document.querySelector("footer").scrollIntoView({behavior:"instant",block:"end"})');
        await browser.captura('footer-movil-oscuro');
    });

    await t.test('Preferencia compartida, tabla y formularios administrativos en tres resoluciones', async () => {
        await pantalla(1920, 1080);
        await browser.navegar(url + '/admin/#participantes', '#form-acceso');
        await tema('dark');
        assert.equal(await browser.evaluar('window.temaAntesDeEstilos'), 'dark');
        await browser.llenar('#token-admin', config.adminToken);
        await browser.click('#form-acceso [type=submit]');
        await presente('.admin-table tbody tr');
        await verificarZonas();
        await elegir('dark');
        await browser.tecla('Escape', 'Escape', 27);
        await camposVacios(['filtro-q']);
        await browser.llenar('#filtro-q', 'Marina');
        await browser.evaluar('Array.from(document.querySelectorAll(".admin-filters button")).find(b => b.textContent === "Limpiar").click()');
        await camposVacios(['filtro-q']);
        await presente('.admin-table tbody tr');
        const modulos = ['participantes', 'eventos', 'inscripciones'];
        for (const [ancho, alto] of [[1920, 1080], [1366, 768], [390, 844]]) {
            await pantalla(ancho, alto, ancho === 390);
            for (const modulo of modulos) {
                await browser.click('[data-modulo="' + modulo + '"]');
                await browser.esperar('document.querySelector("[data-modulo=' + modulo + ']")?.getAttribute("aria-current")==="page"',
                    'No se abrió el módulo ' + modulo);
                await presente('.admin-panel');
                assert.equal(await browser.evaluar('document.documentElement.scrollWidth <= innerWidth'), true);
                if (ancho > 390) {
                    assert.ok(await browser.evaluar('Math.abs(innerWidth - document.querySelector(".admin-main").getBoundingClientRect().right)<2'));
                    assert.ok(await browser.evaluar('document.querySelector(".admin-panel").clientWidth > ' + (ancho - 365)));
                }
            }
        }
        await browser.captura('admin-movil-oscuro');
        await pantalla(1920, 1080);
        await presente('.admin-table tbody tr');
        for (const modo of ['dark', 'light']) {
            await elegir(modo);
            await browser.tecla('Escape', 'Escape', 27);
            await contraste([
                { texto: '.admin-table thead th', fondo: '.admin-table thead th' },
                { texto: '.admin-table tbody td', fondo: '.admin-table tbody td' }
            ]);
            await browser.evaluar('document.activeElement.blur()');
            await browser.captura('admin-' + (modo === 'dark' ? 'oscuro' : 'claro'));
            await browser.click('#nuevo-registro');
            await presente('#form-participanteId');
            await contraste([
                { texto: '#titulo-dialogo', fondo: '.eventhub-dialog-header' },
                { texto: '#form-eventoId', fondo: '#form-eventoId' }
            ]);
            await browser.tecla('Escape', 'Escape', 27);
        }
        await browser.click('[data-modulo="eventos"]');
        await presente('#filtro-categoria');
        await camposVacios(['filtro-q', 'filtro-categoria']);
        await browser.click('[data-modulo="participantes"]');
        await presente('.admin-table tbody tr [data-accion=editar]');
        await browser.evaluar('Array.from(document.querySelectorAll("tbody tr")).find(f=>f.textContent.includes("Marina")).querySelector("[data-accion=editar]").click()');
        await presente('#form-telefono');
        assert.equal(await browser.evaluar('document.getElementById("form-telefono").value'), '');
        await browser.tecla('Escape', 'Escape', 27);
        await elegir('auto');
        await browser.tecla('Escape', 'Escape', 27);
        await estiloSistema('dark');
        await tema('dark');
        const portal = await browser.abrirPestana();
        try {
            await observar(portal);
            await portal.enviar('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] });
            await portal.navegar(url + '/', resumen);
            assert.equal(await portal.evaluar('document.documentElement.dataset.bsTheme'), 'dark');
            await portal.enviar('Page.bringToFront');
            await elegir('light', 'texto', portal);
            await tema('light');
            assert.equal(await browser.evaluar('document.querySelector(' + JSON.stringify(opciones) + ').value'), 'light');
            await browser.enviar('Page.bringToFront');
            await elegir('auto', 'icono');
            await portal.esperar('document.documentElement.dataset.bsTheme==="dark" && document.querySelector(".apariencia input:checked").value==="auto"',
                'El portal no recibió el modo automático de administración.');
        } finally {
            portal.canal.close();
        }
        assert.equal(await browser.evaluar('localStorage.getItem("eventhub_apariencia")'), 'auto');
        assert.equal(await browser.evaluar('sessionStorage.length'), 0);
        assert.deepEqual(errores, []);
    });
});
