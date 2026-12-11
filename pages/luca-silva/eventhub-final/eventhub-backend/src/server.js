const { existsSync } = require('node:fs');
const { once } = require('node:events');
const path = require('node:path');
const { leerConfiguracion, crearPool } = require('./config');
const { crearApp } = require('./app');

async function iniciar() {
    const archivoEntorno = path.join(__dirname, '../.env');
    if (existsSync(archivoEntorno)) process.loadEnvFile(archivoEntorno);
    const { host, port, database, adminToken } = leerConfiguracion();
    const pool = crearPool(database);
    try {
        await pool.execute('SELECT 1 FROM participantes CROSS JOIN eventos CROSS JOIN inscripciones LIMIT 0');
        const server = crearApp({ pool, adminToken }).listen(port, host);
        await once(server, 'listening');
        const direccion = host.includes(':') ? '[' + host + ']' : host;
        console.log('EventHub disponible en http://' + direccion + ':' + server.address().port);

        function cerrar() {
            server.close(() => pool.end().catch(() => { process.exitCode = 1; }));
        }
        process.once('SIGINT', cerrar);
        process.once('SIGTERM', cerrar);
        return server;
    } catch (error) {
        await pool.end();
        throw error;
    }
}

if (require.main === module) {
    iniciar().catch(error => {
        const detalle = error.code ? ' (' + error.code + ')' : ': ' + error.message;
        console.error('No se pudo iniciar EventHub' + detalle);
        process.exitCode = 1;
    });
}

module.exports = { iniciar };
