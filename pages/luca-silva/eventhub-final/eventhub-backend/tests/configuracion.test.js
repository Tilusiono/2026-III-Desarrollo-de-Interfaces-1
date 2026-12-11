const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { parseEnv } = require('node:util');
const { esTokenAdmin } = require('../src/shared/auth');

function preparar(t) {
    const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'eventhub-config-'));
    t.after(() => fs.rmSync(carpeta, { recursive: true, force: true }));
    for (const archivo of ['.env.example', 'scripts/configurar-admin.js', 'src/shared/auth.js', 'src/shared/errors.js']) {
        const destino = path.join(carpeta, archivo);
        fs.mkdirSync(path.dirname(destino), { recursive: true });
        fs.copyFileSync(path.join(__dirname, '..', archivo), destino);
    }
    const rutaEnv = path.join(carpeta, '.env');
    const ejecutar = (...args) => spawnSync(process.execPath, [path.join(carpeta, 'scripts/configurar-admin.js'), ...args], { encoding: 'utf8' });
    return { rutaEnv, ejecutar };
}

test('Crea .env desde la plantilla y revela el token solo con la consulta explícita', t => {
    const { rutaEnv, ejecutar } = preparar(t);
    const antes = ejecutar('mostrar');
    assert.equal(antes.status, 1);
    assert.equal(antes.stdout, '');
    assert.equal(fs.existsSync(rutaEnv), false);
    const inicial = ejecutar();
    assert.equal(inicial.status, 0);
    const original = fs.readFileSync(rutaEnv, 'utf8');
    const env = parseEnv(original);
    assert.ok(esTokenAdmin(env.ADMIN_TOKEN));
    assert.equal(env.DB_NAME, 'eventhub');
    assert.equal(env.DB_PASSWORD, '');
    assert.ok(!inicial.stdout.includes(env.ADMIN_TOKEN));
    assert.ok(ejecutar('mostrar').stdout.trim() === env.ADMIN_TOKEN, 'La consulta devuelve el token local.');
    assert.equal(ejecutar().status, 0);
    assert.ok(fs.readFileSync(rutaEnv, 'utf8') === original, 'La configuración repetida mantiene el archivo intacto.');
});

test('Completa un token inválido sin reescribir las variables ni los comentarios', t => {
    const { rutaEnv, ejecutar } = preparar(t);
    const original = '# Mi entorno local\r\nDB_PORT=33382\r\nDB_PASSWORD="ficticia # de prueba"\r\nADMIN_TOKEN=invalido';
    fs.writeFileSync(rutaEnv, original);
    assert.equal(ejecutar().status, 0);
    const actualizado = fs.readFileSync(rutaEnv, 'utf8');
    const env = parseEnv(actualizado);
    assert.ok(actualizado.startsWith(original + '\r\n'));
    assert.ok(esTokenAdmin(env.ADMIN_TOKEN));
    assert.equal(env.DB_PASSWORD, 'ficticia # de prueba');
    assert.equal(env.DB_PORT, '33382');
    assert.equal(ejecutar().status, 0);
    assert.ok(fs.readFileSync(rutaEnv, 'utf8') === actualizado, 'El segundo comando no agrega otra definición.');
});

test('Conserva el token válido de una instalación existente con formato dotenv', t => {
    const { rutaEnv, ejecutar } = preparar(t);
    const token = 'a'.repeat(42) + '-';
    const original = 'DB_NAME=eventhub\r\nexport ADMIN_TOKEN = "' + token + '" # existente\r\n';
    fs.writeFileSync(rutaEnv, original);
    const resultado = ejecutar();
    assert.equal(resultado.status, 0);
    assert.ok(!resultado.stdout.includes(token));
    assert.ok(fs.readFileSync(rutaEnv, 'utf8') === original, 'Se conservan bytes, comillas y comentarios.');
    assert.ok(ejecutar('mostrar').stdout.trim() === token);
});
