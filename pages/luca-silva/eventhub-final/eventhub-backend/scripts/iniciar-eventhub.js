const { existsSync } = require('node:fs');
const { createConnection } = require('node:net');
const { execFile } = require('node:child_process');
const path = require('node:path');

const backend = path.resolve(__dirname, '..');

function ocupado(host, port) {
    if (!port) return Promise.resolve(false);
    return new Promise(resolve => {
        const socket = createConnection({ host, port });
        const terminar = resultado => {
            socket.destroy();
            resolve(resultado);
        };
        socket.setTimeout(1000);
        socket.once('connect', () => terminar(true));
        socket.once('timeout', () => terminar(false));
        socket.once('error', () => terminar(false));
    });
}

async function arrancar() {
    if (Number(process.versions.node.split('.')[0]) < 24) throw new Error('Instala Node.js 24 o posterior.');
    const entorno = path.join(backend, '.env');
    if (!existsSync(entorno)) throw new Error('Falta .env. Ejecuta INSTALAR_EVENTHUB.bat o sigue el README.');
    for (const dependencia of ['express', 'mysql2/promise', 'bootstrap/dist/css/bootstrap.min.css', 'bootstrap-icons/font/bootstrap-icons.css']) {
        try {
            require.resolve(dependencia);
        } catch {
            throw new Error('Faltan dependencias. Ejecuta INSTALAR_EVENTHUB.bat o npm ci en eventhub-backend.');
        }
    }
    process.loadEnvFile(entorno);
    const { host, port } = require('../src/config').leerConfiguracion();
    if (!['127.0.0.1', '::1', 'localhost'].includes(host)) throw new Error('El acceso rápido requiere una dirección local en HOST.');
    if (await ocupado(host, port)) throw new Error('El puerto está ocupado. Usa la instancia abierta o revisa PORT en .env.');
    const server = await require('../src/server').iniciar();
    const direccion = host.includes(':') ? '[' + host + ']' : host;
    const url = 'http://' + direccion + ':' + server.address().port;
    console.log('Portal: ' + url + '/\nAdministración: ' + url + '/admin/\nPresiona Ctrl+C para detener EventHub.');
    if (process.platform === 'win32' && process.env.EVENTHUB_SIN_NAVEGADOR !== '1') {
        execFile('rundll32.exe', ['url.dll,FileProtocolHandler', url + '/'], error => {
            if (error) console.log('Abre el portal desde la dirección indicada.');
        });
    }
}

arrancar().catch(error => {
    const detalle = error.code ? '(' + error.code + '). Revisa MySQL y los puertos configurados.' : error.message;
    console.error('No se pudo iniciar EventHub. ' + detalle);
    process.exitCode = 1;
});
