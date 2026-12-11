const { randomBytes } = require('node:crypto');
const { constants, readFileSync, writeFileSync, appendFileSync } = require('node:fs');
const path = require('node:path');
const { parseEnv, isDeepStrictEqual } = require('node:util');
const { esTokenAdmin } = require('../src/shared/auth');

const archivo = path.join(__dirname, '../.env');

function leerEntorno() {
    try {
        return readFileSync(archivo, 'utf8');
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return null;
    }
}

function configurar(ajustes = {}) {
    const existente = leerEntorno();
    const contenido = existente ?? readFileSync(path.join(__dirname, '../.env.example'), 'utf8');
    const variables = parseEnv(contenido);
    const cambios = { ...ajustes };
    if (!esTokenAdmin(variables.ADMIN_TOKEN)) cambios.ADMIN_TOKEN = randomBytes(32).toString('base64url');
    const entradas = Object.entries(cambios).filter(([clave, valor]) => variables[clave] !== valor);
    if (existente !== null && !entradas.length) {
        console.log('La configuración local y el token se conservan.');
        return;
    }
    const salto = contenido.includes('\r\n') ? '\r\n' : '\n';
    const lineas = entradas.map(([clave, valor]) => {
        const representaciones = [valor, ...['"', "'", String.fromCharCode(96)].map(comilla => comilla + valor + comilla)];
        const literal = representaciones.find(texto => !/[\r\n]/.test(texto) && parseEnv(clave + '=' + texto)[clave] === valor);
        if (literal === undefined) throw new Error('No se pudo representar ' + clave + ' de forma segura en .env.');
        return clave + '=' + literal + salto;
    }).join('');
    const separador = contenido && !contenido.endsWith('\n') ? salto : '';
    const nuevo = contenido + separador + lineas;
    if (!isDeepStrictEqual(parseEnv(nuevo), { ...variables, ...cambios })) {
        throw new Error('Revisa el formato de .env antes de configurar el token.');
    }

    if (existente === null) {
        writeFileSync(archivo, nuevo, { flag: 'wx', mode: 0o600 });
    } else {
        appendFileSync(archivo, separador + lineas, { flag: constants.O_WRONLY | constants.O_APPEND });
    }
    console.log('Token administrativo configurado. Consulta su valor con npm run token:admin.');
}

function mostrarToken() {
    const token = parseEnv(leerEntorno() ?? '').ADMIN_TOKEN;
    if (!esTokenAdmin(token)) throw new Error('Ejecuta npm run configurar para preparar el token local.');
    console.log(token);
}

if (require.main === module) {
    try {
        if (process.argv[2] === 'mostrar') mostrarToken();
        else configurar();
    } catch (error) {
        console.error(error.code ? 'No se pudo acceder al archivo de configuración local (' + error.code + ').' : error.message);
        process.exitCode = 1;
    }
}

module.exports = { configurar, leerEntorno };
