const { invalido } = require('./errors');

const MAX_CENTAVOS = 9_999_999_999;

function objeto(valor, campo) {
    if (valor === null || typeof valor !== 'object' || Array.isArray(valor)) {
        throw invalido(campo, 'Se esperaba un objeto JSON.');
    }
    return valor;
}

function campos(valor, validadores, { requeridos = [], parcial = false, campo = 'body' } = {}) {
    objeto(valor, campo);
    const entradas = Object.entries(valor);
    if (parcial && entradas.length === 0) throw invalido(campo, 'Envía al menos un campo editable.');
    for (const nombre of requeridos) {
        if (!Object.hasOwn(valor, nombre)) throw invalido(nombre, 'El campo es obligatorio.');
    }
    return Object.fromEntries(entradas.map(([nombre, dato]) => {
        if (!Object.hasOwn(validadores, nombre)) throw invalido(nombre, 'El campo no está permitido.');
        return [nombre, validadores[nombre](dato, nombre)];
    }));
}

function texto(valor, campo, maximo, minimo = 1) {
    if (typeof valor !== 'string') throw invalido(campo, 'El campo debe ser texto.');
    const limpio = valor.trim();
    if (limpio.length < minimo || limpio.length > maximo) {
        throw invalido(campo, 'La longitud del campo está fuera del rango permitido.');
    }
    return limpio;
}

function entero(valor, campo, { min = 1, max = Number.MAX_SAFE_INTEGER } = {}) {
    if (typeof valor === 'string' && /^[0-9]+$/.test(valor)) valor = Number(valor);
    if (!Number.isSafeInteger(valor) || valor < min || valor > max) {
        throw invalido(campo, 'Se esperaba un entero dentro del rango permitido.');
    }
    return valor;
}

function enumerado(valor, campo, opciones) {
    if (!opciones.includes(valor)) throw invalido(campo, 'El valor del campo no está permitido.');
    return valor;
}

function fecha(valor, campo) {
    if (typeof valor !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(valor)) {
        throw invalido(campo, 'Usa una fecha válida en formato AAAA-MM-DD.');
    }
    const dia = new Date(valor + 'T00:00:00Z');
    if (Number.isNaN(dia.getTime()) || dia.toISOString().slice(0, 10) !== valor) {
        throw invalido(campo, 'Usa una fecha válida en formato AAAA-MM-DD.');
    }
    return valor;
}

function centavos(valor, campo) {
    const representacion = typeof valor === 'number' ? String(valor) : valor;
    if (typeof representacion !== 'string' || !/^\d{1,8}(?:\.\d{1,2})?$/.test(representacion)) {
        throw invalido(campo, 'Envía un importe no negativo con hasta dos decimales.');
    }
    const [soles, decimales = ''] = representacion.split('.');
    return Number(soles) * 100 + Number(decimales.padEnd(2, '0'));
}

function slug(valor, campo, longitud = 40) {
    const limpio = texto(valor, campo, longitud);
    if (!/^[a-z0-9-]+$/.test(limpio)) {
        throw invalido(campo, 'Usa letras minúsculas sin tildes, números o guiones.');
    }
    return limpio;
}

function pagina(query, adicionales = {}) {
    return {
        pagina: 1,
        limite: 20,
        ...campos(query, {
            pagina: (valor, campo) => entero(valor, campo, { max: 100000 }),
            limite: (valor, campo) => entero(valor, campo, { max: 100 }),
            ...adicionales
        }, { campo: 'query' })
    };
}

module.exports = { campos, texto, entero, enumerado, fecha, centavos, slug, pagina, MAX_CENTAVOS };
