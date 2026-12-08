const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('../src/app');
const CategoriaController = require('../src/entity/categorias/categoria.controller');

test('API: salud, validación y ruta inexistente devuelven 200 o 400', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}`;
    assert.equal((await fetch(url + '/api/salud')).status, 200);
    const bad = await fetch(url + '/api/productos', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
    });
    assert.equal(bad.status, 400);
    assert.equal(typeof (await bad.json()).error, 'string');
    assert.equal((await fetch(url + '/api/no-existe')).status, 400);
  } finally { await new Promise(resolve => server.close(resolve)); }
});

test('DELETE: 200 y JSON simple', async () => {
  const controller = new CategoriaController({ eliminar: async id => assert.equal(id, 1) });
  const res = { status(code) { assert.equal(code, 200); return this; }, json(data) { assert.deepEqual(data, { ok: true }); } };
  await controller.eliminar({ params: { id: '1' } }, res);
});
