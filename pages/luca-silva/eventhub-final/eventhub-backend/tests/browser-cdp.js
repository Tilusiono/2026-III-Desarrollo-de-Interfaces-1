const { spawn } = require('node:child_process');
const { once } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const { setTimeout: pausa } = require('node:timers/promises');

async function esperar(obtener, mensaje, maximo = 9000) {
    const fin = Date.now() + maximo;
    while (Date.now() < fin) {
        const resultado = await obtener();
        if (resultado) return resultado;
        await pausa(70);
    }
    throw new Error(mensaje);
}

class BrowserCdp {
    constructor(canal, proceso, carpeta) {
        this.canal = canal;
        this.proceso = proceso;
        this.carpeta = carpeta;
        this.pendientes = new Map();
        this.eventos = {};
        this.consecutivo = 0;
        canal.addEventListener('message', evento => {
            const dato = JSON.parse(evento.data);
            if (dato.method) this.eventos[dato.method]?.(dato.params);
            const pendiente = this.pendientes.get(dato.id);
            if (!pendiente) return;
            this.pendientes.delete(dato.id);
            if (dato.error) pendiente.reject(new Error(dato.error.message));
            else pendiente.resolve(dato.result);
        });
        canal.addEventListener('close', () => {
            for (const pendiente of this.pendientes.values()) pendiente.reject(new Error('Chrome cerró la conexión de pruebas.'));
            this.pendientes.clear();
        });
    }

    enviar(method, params = {}) {
        if (this.canal.readyState !== WebSocket.OPEN) return Promise.reject(new Error('Chrome cerró el canal de pruebas.'));
        const id = ++this.consecutivo;
        return new Promise((resolve, reject) => {
            this.pendientes.set(id, { resolve, reject });
            this.canal.send(JSON.stringify({ id, method, params }));
        });
    }

    async evaluar(expression) {
        const { result, exceptionDetails } = await this.enviar('Runtime.evaluate', {
            expression, awaitPromise: true, returnByValue: true
        });
        if (exceptionDetails) throw new Error(exceptionDetails.exception?.description?.split('\n')[0] || exceptionDetails.text);
        return result?.value;
    }

    esperar(expresion, mensaje) {
        return esperar(async () => {
            try { return await this.evaluar(expresion); } catch { return false; }
        }, mensaje);
    }

    async navegar(url, selector) {
        await this.enviar('Page.navigate', { url });
        await this.esperar('document.readyState === "complete" && location.href === ' + JSON.stringify(url) + ' && Boolean(document.querySelector(' +
            JSON.stringify(selector) + '))', 'La página no cargó: ' + new URL(url).pathname);
    }

    click(selector) {
        return this.evaluar('(() => { const e = document.querySelector(' + JSON.stringify(selector) +
            '); if (!e || e.disabled || !e.getClientRects().length) throw new Error(' +
            JSON.stringify('Control no disponible: ' + selector) + '); e.click(); })()');
    }

    async clickEn(x, y) {
        await this.enviar('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
        await this.enviar('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
        await this.enviar('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
    }

    async abrirPestana() {
        const { targetId } = await this.enviar('Target.createTarget', { url: 'about:blank' });
        const destino = new URL('/devtools/page/' + targetId, this.canal.url);
        const canal = new WebSocket(destino);
        await once(canal, 'open', { signal: AbortSignal.timeout(5000) });
        return new BrowserCdp(canal, this.proceso, this.carpeta);
    }

    llenar(selector, valor) {
        return this.evaluar('(() => { const e = document.querySelector(' + JSON.stringify(selector) +
            '); if (!e) throw new Error("Campo ausente"); e.value = ' + JSON.stringify(valor) +
            '; e.dispatchEvent(new Event("input", {bubbles: true})); e.dispatchEvent(new Event("change", {bubbles: true})); })()');
    }

    async tecla(key, code, codigo) {
        const datos = { key, code, windowsVirtualKeyCode: codigo };
        const pulsacion = key === 'Enter' ? { type: 'keyDown', text: '\r', unmodifiedText: '\r' } : { type: 'rawKeyDown' };
        await this.enviar('Input.dispatchKeyEvent', { ...pulsacion, ...datos });
        await this.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...datos });
    }

    async captura(nombre) {
        if (process.env.EVENTHUB_CAPTURAS !== '1') return;
        const { data } = await this.enviar('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(this.carpeta, nombre + '.png'), Buffer.from(data, 'base64'));
    }

    async cerrar() {
        if (this.proceso.exitCode !== null) return;
        const salida = once(this.proceso, 'exit');
        this.enviar('Browser.close').catch(() => {});
        await Promise.race([salida, pausa(2500, null, { ref: false })]);
        this.canal.close();
        if (this.proceso.exitCode === null) this.proceso.kill();
    }
}

async function abrirChrome() {
    const chrome = process.env.EVENTHUB_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
    const temporal = path.join(__dirname, '../../.runtime');
    fs.mkdirSync(temporal, { recursive: true });
    const carpeta = fs.mkdtempSync(path.join(temporal, 'chrome-admin-'));
    const proceso = spawn(chrome, [
        '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
        '--disable-gpu', '--disable-software-rasterizer',
        '--window-size=1440,950', '--remote-debugging-port=0', '--user-data-dir=' + path.join(carpeta, 'perfil'), 'about:blank'
    ], { windowsHide: true, stdio: 'ignore' });
    let errorProceso;
    proceso.on('error', error => { errorProceso = error; });
    try {
        const archivo = path.join(carpeta, 'perfil/DevToolsActivePort');
        const puerto = await esperar(() => {
            if (errorProceso || proceso.exitCode !== null) throw errorProceso || new Error('Chrome se cerró antes de iniciar.');
            return fs.existsSync(archivo) && fs.readFileSync(archivo, 'utf8').split(/\r?\n/)[0];
        }, 'Chrome no abrió el puerto de automatización.');
        const paginas = await (await fetch('http://127.0.0.1:' + puerto + '/json/list')).json();
        const canal = new WebSocket(paginas.find(pagina => pagina.type === 'page').webSocketDebuggerUrl);
        await once(canal, 'open', { signal: AbortSignal.timeout(5000) });
        return new BrowserCdp(canal, proceso, carpeta);
    } catch (error) {
        proceso.kill();
        throw error;
    }
}

module.exports = { abrirChrome };
