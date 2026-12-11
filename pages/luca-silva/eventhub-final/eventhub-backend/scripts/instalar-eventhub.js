const { spawnSync } = require('node:child_process');
const { readFileSync, writeFileSync } = require('node:fs');
const { createConnection } = require('node:net');
const path = require('node:path');
const { createInterface } = require('node:readline/promises');
const { Writable } = require('node:stream');
const { parseEnv } = require('node:util');
const { configurar, leerEntorno } = require('./configurar-admin');

const backend = path.resolve(__dirname, '..');
const marca = path.join(backend, '.env.instalacion.json');
const host = '127.0.0.1';
const base = 'eventhub';
const usuario = 'eventhub_app';
const scripts = ['setup', 'schema', 'seed', 'demo'];
const nombresTablas = ['eventos', 'inscripciones', 'participantes'];
const recuperar = 'Verifica el puerto, el esquema y la cuenta en MySQL Workbench. Conserva los objetos existentes. Puedes usar la instalación manual o una instancia MySQL separada.';

function npm(...args) {
    return spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/c', 'npm.cmd', ...args], {
        cwd: backend, stdio: ['ignore', 'inherit', 'inherit']
    });
}

function probarCliente(ruta) {
    return spawnSync(ruta, ['--no-defaults', '--version'], { encoding: 'utf8', timeout: 5000 }).status === 0;
}

function puertoDisponible(port) {
    return new Promise(resolve => {
        const socket = createConnection({ host, port });
        const terminar = ok => {
            socket.destroy();
            resolve(ok);
        };
        socket.setTimeout(2500);
        socket.on('timeout', () => terminar(false));
        socket.on('error', () => terminar(false));
        socket.on('connect', () => terminar(true));
    });
}

function leerMarca() {
    try {
        return JSON.parse(readFileSync(marca, 'utf8'));
    } catch (error) {
        if (error.code === 'ENOENT') return null;
        throw new Error('Identificación local de instalación ilegible. ' + recuperar);
    }
}

async function verificarEjecucion(conectar, port, password) {
    const con = await conectar({ port, user: usuario, password, database: base });
    try {
        const [[{ version, instancia, cuenta }]] = await con.query(
            'SELECT VERSION() AS version, @@server_uuid AS instancia, CURRENT_USER() AS cuenta'
        );
        if (!/^8\.4\./.test(version) || cuenta !== usuario + '@' + host) {
            throw new Error('La versión de MySQL o la cuenta de ejecución no coincide. ' + recuperar);
        }
        const [filas] = await con.query('SHOW GRANTS');
        const permisos = filas.map(fila => Object.values(fila)[0]);
        if (permisos.length !== 2 || !permisos.some(s => s.startsWith('GRANT USAGE ON *.* TO '))
            || !permisos.some(s => /^GRANT SELECT, INSERT, UPDATE, DELETE ON \x60eventhub\x60\.\* TO [^ ]+$/.test(s))) {
            throw new Error('La cuenta de ejecución debe tener solo permisos de datos en eventhub. ' + recuperar);
        }
        const [tablas] = await con.query('SHOW FULL TABLES');
        const nombres = tablas.filter(f => f.Table_type === 'BASE TABLE').map(f => f.Tables_in_eventhub).sort();
        if (nombres.join() !== nombresTablas.join()) throw new Error('El esquema está incompleto o es incompatible. ' + recuperar);
        const [[totales]] = await con.query('SELECT (SELECT COUNT(*) FROM eventos) AS eventos, '
            + '(SELECT COUNT(*) FROM participantes) AS participantes, (SELECT COUNT(*) FROM inscripciones) AS inscripciones');
        return { instancia, totales };
    } finally {
        await con.end();
    }
}

async function instalar(preguntar) {
    if (Number(process.versions.node.split('.')[0]) < 24) throw new Error('Instala Node.js 24 o posterior.');
    if (npm('--version').status !== 0) throw new Error('npm no está disponible. Revisa la instalación de Node.js y el PATH.');
    console.log('Requisitos: Node.js 24+, npm, MySQL Server 8.4 en ejecución y el cliente mysql.exe.');
    if (!probarCliente('mysql.exe')) {
        const entrada = await preguntar('Ruta completa de mysql.exe: ');
        const ruta = entrada.trim().replace(/^"(.*)"$/, '$1');
        if (path.basename(ruta).toLowerCase() !== 'mysql.exe' || !probarCliente(path.resolve(ruta))) {
            throw new Error('No fue posible abrir mysql.exe. Verifica la ruta del cliente de MySQL.');
        }
    }
    const env = parseEnv(leerEntorno() ?? '');
    const portPredeterminado = env.DB_PORT || '3306';
    const respuesta = (await preguntar('Puerto MySQL local [' + portPredeterminado + ']: ')).trim();
    const port = Number(respuesta || portPredeterminado);
    if (!/^\d+$/.test(respuesta || portPredeterminado) || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('Indica un puerto entre 1 y 65535.');
    }
    for (const [clave, valor] of Object.entries({ DB_HOST: host, DB_PORT: String(port), DB_NAME: base, DB_USER: usuario })) {
        if (env[clave] && env[clave] !== valor) throw new Error(clave + ' en el .env existente no coincide. ' + recuperar);
    }
    const previa = leerMarca();
    if (previa ? !env.DB_PASSWORD || previa.puerto !== port : Boolean(env.DB_PASSWORD)) {
        throw new Error('La configuración existente no corresponde a una instalación verificable por este asistente. ' + recuperar);
    }
    if (!await puertoDisponible(port)) throw new Error('MySQL no responde en 127.0.0.1:' + port + '. Comprueba servidor y puerto.');

    const sql = Object.fromEntries(scripts.map(nombre => [nombre, readFileSync(path.join(backend, 'database', nombre + '.sql'), 'utf8')]));
    for (const [nombre, contenido] of Object.entries(sql)) {
        if (!contenido.trim() || [...contenido.matchAll(/^\s*USE\s+([^;\r\n]+);/gim)].some(([, destino]) => destino.trim() !== base)) {
            throw new Error(nombre + '.sql no corresponde al esquema eventhub.');
        }
    }
    console.log('Instalando dependencias (npm ci)…');
    if (npm('ci', '--no-audit', '--no-fund').status !== 0) throw new Error('Falló npm ci. Revisa la conexión al registro npm o su caché local.');
    const mysql = require('mysql2/promise');
    const conectar = opciones => mysql.createConnection({
        host, charset: 'utf8mb4', allowPublicKeyRetrieval: true, connectTimeout: 5000, ...opciones
    });

    let verificacion;
    if (previa) {
        verificacion = await verificarEjecucion(conectar, port, env.DB_PASSWORD);
        if (previa.instancia !== verificacion.instancia) throw new Error('La instancia MySQL no coincide con la original. ' + recuperar);
        configurar();
        console.log('Instalación existente verificada. Datos y credenciales de ejecución conservados.');
    } else {
        const cuenta = (await preguntar('Cuenta MySQL con permisos de instalación: ')).trim();
        if (!cuenta) throw new Error('Indica una cuenta con permisos de instalación.');
        const password = await preguntar('Contraseña de esa cuenta (entrada oculta): ', true);
        const administrador = await conectar({ port, user: cuenta, password, multipleStatements: true });
        let iniciada = false;
        try {
            const [[{ version, bloqueo }]] = await administrador.query("SELECT VERSION() AS version, GET_LOCK('eventhub:instalar', 8) AS bloqueo");
            if (!/^8\.4\./.test(version)) throw new Error('Se requiere MySQL Server 8.4.');
            if (bloqueo !== 1) throw new Error('Otra instalación está en curso. Espera a que termine.');
            const [[{ esquema, cuenta }]] = await administrador.query(
                'SELECT EXISTS(SELECT 1 FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = ?) AS esquema, '
                + 'EXISTS(SELECT 1 FROM mysql.user WHERE User = ?) AS cuenta', [base, usuario]
            );
            if (esquema || cuenta) throw new Error('El esquema o la cuenta ya existe y esta copia no acredita su instalación. ' + recuperar);
            iniciada = true;
            console.log('Aplicando setup.sql…');
            const [resultados] = await administrador.query(sql.setup);
            const registro = resultados.find(Array.isArray)?.[0];
            const clave = registro?.['generated password'];
            if (!clave) throw new Error('MySQL no devolvió la contraseña generada para la cuenta de ejecución.');
            await administrador.query('USE ??', [base]);
            for (const nombre of scripts.slice(1)) {
                console.log('Aplicando ' + nombre + '.sql…');
                await administrador.query(sql[nombre]);
            }
            verificacion = await verificarEjecucion(conectar, port, clave);
            const { eventos, participantes, inscripciones } = verificacion.totales;
            if (eventos !== 8 || participantes !== 12 || inscripciones !== 16) throw new Error('La carga de demostración no produjo los totales esperados.');
            configurar({ DB_HOST: host, DB_PORT: String(port), DB_NAME: base, DB_USER: usuario, DB_PASSWORD: clave });
            writeFileSync(marca, JSON.stringify({ instancia: verificacion.instancia, puerto: port }) + '\n', { flag: 'wx', mode: 0o600 });
            console.log('Instalación nueva verificada con la cuenta de ejecución restringida.');
        } catch (error) {
            if (iniciada) console.error('La instalación quedó incompleta. ' + recuperar);
            throw error;
        } finally {
            await administrador.end();
        }
    }
    const { eventos, participantes, inscripciones } = verificacion.totales;
    console.log('Registros: ' + eventos + ' eventos, ' + participantes + ' participantes, ' + inscripciones + ' inscripciones.');
    console.log('Ejecuta INICIAR_EVENTHUB.bat para abrir el portal y CONSULTAR_TOKEN.bat para acceder al panel.');
}

let oculto = false;
const salida = new Writable({
    write(datos, codificacion, listo) {
        if (!oculto) process.stdout.write(datos);
        listo();
    }
});
const entrada = createInterface({ input: process.stdin, output: salida, terminal: Boolean(process.stdin.isTTY) });
entrada.on('SIGINT', () => { entrada.close(); process.exitCode = 130; });
async function preguntar(texto, secreta = false) {
    oculto = secreta;
    process.stdout.write(texto);
    try {
        return await entrada.question('');
    } finally {
        if (secreta || !process.stdin.isTTY) process.stdout.write('\n');
        oculto = false;
    }
}

instalar(preguntar).catch(error => {
    const diagnostico = {
        ER_ACCESS_DENIED_ERROR: 'MySQL rechazó las credenciales. Verifica cuenta, contraseña y puerto.',
        ER_TABLEACCESS_DENIED_ERROR: 'La cuenta MySQL carece de permisos de instalación o verificación.',
        ER_DBACCESS_DENIED_ERROR: 'La cuenta MySQL carece de permisos sobre el esquema.',
        ECONNREFUSED: 'No se pudo conectar a MySQL en el puerto indicado.'
    };
    console.error('Instalación detenida. ' + (diagnostico[error.code] || (error.code ? '(' + error.code + ') ' + recuperar : error.message)));
    process.exitCode ||= 1;
}).finally(() => entrada.close());
