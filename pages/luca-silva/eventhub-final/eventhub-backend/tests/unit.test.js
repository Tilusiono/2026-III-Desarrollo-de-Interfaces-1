const test = require('node:test');
const assert = require('node:assert/strict');
const { calcularDetalle } = require('../src/entity/inscripciones/pricing');
const { validarCreacion, validarCambios } = require('../src/entity/inscripciones/validation');
const { validarParticipante } = require('../src/entity/participantes/validation');
const { validarEvento } = require('../src/entity/eventos/validation');
const { leerConfiguracion } = require('../src/config');

const tarifas = {
    taller: { precioBase: 100, materiales: [
        { id: 'plantillas', nombre: 'Plantillas premium', precio: 25 },
        { id: 'asesoria', nombre: 'Asesoría personalizada', precio: 50 }
    ] },
    conferencia: { precioBase: 150, materiales: [
        { id: 'kit', nombre: 'Kit tecnológico', precio: 40 },
        { id: 'certificado', nombre: 'Certificado', precio: 30 }
    ] },
    feria: { precioBase: 60, materiales: [
        { id: 'networking', nombre: 'Acceso a networking', precio: 35 },
        { id: 'taller', nombre: 'Taller empresarial', precio: 45 }
    ] }
};

for (const [nombre, tarifa, ids, cupon, esperado] of [
    ['Taller sin extras', tarifas.taller, [], null, [100, 0, 100]],
    ['Conferencia con extras y cupón', tarifas.conferencia, ['kit', 'certificado'], 'EVENTHUB10', [220, 22, 198]],
    ['Feria con extras y cupón', tarifas.feria, ['networking', 'taller'], 'EVENTHUB10', [140, 14, 126]],
    ['Taller con extras y cupón', tarifas.taller, ['plantillas', 'asesoria'], 'EVENTHUB10', [175, 17.5, 157.5]],
    ['Redondeo de medio céntimo', { precioBase: 0.05, materiales: [] }, [], 'EVENTHUB10', [0.05, 0.01, 0.04]]
]) {
    test(nombre, () => {
        const { subtotal, descuento, total } = calcularDetalle(tarifa, ids, cupon);
        assert.deepEqual([subtotal, descuento, total], esperado);
    });
}

test('Rechaza extras ajenos al evento y subtotales que no caben en MySQL', () => {
    assert.throws(() => calcularDetalle(tarifas.taller, ['kit'], null), { status: 400 });
    assert.throws(() => calcularDetalle({
        precioBase: 99999999.99, materiales: [{ id: 'a', precio: 1 }]
    }, ['a'], null), { status: 400 });
});

test('Valida el cupón, los extras y los importes recibidos por el endpoint', () => {
    const base = { eventoId: 1, participanteId: 2 };
    assert.equal(validarCreacion({ ...base, cupon: ' eventhub10 ' }, true).cupon, 'EVENTHUB10');
    assert.throws(() => validarCreacion({ ...base, cupon: 'otro' }, true), { status: 400 });
    assert.throws(() => validarCreacion({ ...base, materialesIds: ['a', 'a'] }, true), { status: 400 });
    assert.throws(() => validarCreacion({ ...base, total: 0 }, true), { status: 400 });
    assert.throws(() => validarCreacion(base, false), { status: 400 });
});

test('Valida teléfono opcional, estado, fecha de calendario y distinción de PUT/PATCH', () => {
    assert.equal(validarParticipante({ telefono: '' }, 'patch').telefono, null);
    assert.throws(() => validarParticipante({ telefono: '0123' }, 'patch'), { status: 400 });
    assert.throws(() => validarParticipante({ estado: 'borrado' }, 'patch'), { status: 400 });
    assert.throws(() => validarEvento({ fecha: '2027-02-29' }, 'patch'), { status: 400 });
    assert.throws(() => validarEvento({ materiales: [
        { id: 'a', nombre: 'A', precio: 10 }, { id: 'a', nombre: 'B', precio: 20 }
    ] }, 'patch'), { status: 400 });
    assert.deepEqual(validarCambios({ estado: 'cancelada' }, true), { estado: 'cancelada' });
    assert.throws(() => validarCambios({ estado: 'cancelada' }, false), { status: 400 });
});

test('Requiere configuración explícita de EventHub y rechaza root', () => {
    assert.throws(() => leerConfiguracion({ DB_NAME: 'otra_bd' }), /DB_NAME/);
    assert.throws(() => leerConfiguracion({ DB_NAME: 'eventhub', DB_USER: 'root', DB_PASSWORD: 'valor-ficticio' }), /dedicado/);
});
