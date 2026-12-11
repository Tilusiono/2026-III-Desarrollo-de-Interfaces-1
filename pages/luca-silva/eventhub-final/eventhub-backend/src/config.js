const mysql = require('mysql2/promise');
const { esTokenAdmin } = require('./shared/auth');

function enteroConfiguracion(valor, defecto, minimo, maximo, nombre) {
    const numero = valor === undefined ? defecto : Number(valor);
    if (!Number.isInteger(numero) || numero < minimo || numero > maximo) {
        throw new Error(nombre + ' está fuera del rango permitido.');
    }
    return numero;
}

function leerConfiguracion(env = process.env) {
    if (env.DB_NAME !== 'eventhub' && env.DB_NAME !== 'eventhub_test') {
        throw new Error('DB_NAME debe ser eventhub o eventhub_test.');
    }
    if (!env.DB_USER || /^root$/i.test(env.DB_USER) || !env.DB_PASSWORD) {
        throw new Error('Configura un usuario dedicado y DB_PASSWORD en el entorno.');
    }
    if (!esTokenAdmin(env.ADMIN_TOKEN)) {
        throw new Error('Configura ADMIN_TOKEN con 32 a 128 caracteres alfanuméricos, guion o guion bajo. Ejecuta npm run configurar para el entorno local.');
    }
    return {
        host: env.HOST || '127.0.0.1',
        port: enteroConfiguracion(env.PORT, 4646, 0, 65535, 'PORT'),
        adminToken: env.ADMIN_TOKEN,
        database: {
            host: env.DB_HOST || '127.0.0.1',
            port: enteroConfiguracion(env.DB_PORT, 3306, 1, 65535, 'DB_PORT'),
            database: env.DB_NAME,
            user: env.DB_USER,
            password: env.DB_PASSWORD
        }
    };
}

function crearPool(database) {
    const pool = mysql.createPool({
        ...database,
        // MySQL 8.4 puede pedir la clave RSA al abrir una conexión nueva.
        allowPublicKeyRetrieval: ['127.0.0.1', '::1'].includes(database.host),
        charset: 'utf8mb4',
        connectionLimit: 8,
        queueLimit: 40,
        connectTimeout: 5000,
        timezone: 'Z',
        dateStrings: ['DATE'],
        supportBigNumbers: true
    });
    pool.on('connection', conexion => {
        conexion.query("SET time_zone = '+00:00'", error => {
            if (error) conexion.destroy();
        });
    });
    return pool;
}

module.exports = { leerConfiguracion, crearPool };
