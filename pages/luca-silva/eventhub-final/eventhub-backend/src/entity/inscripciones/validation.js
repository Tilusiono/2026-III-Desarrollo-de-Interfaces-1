const { campos, entero, texto, slug, enumerado } = require('../../shared/validation');
const { invalido } = require('../../shared/errors');
const { validarIdentidad } = require('../participantes/validation');

function materialesIds(valor, campo) {
    if (!Array.isArray(valor) || valor.length > 20) throw invalido(campo, 'Envía un arreglo de hasta 20 identificadores.');
    const ids = valor.map(id => slug(id, campo));
    if (new Set(ids).size !== ids.length) throw invalido(campo, 'El mismo material no puede seleccionarse dos veces.');
    return ids;
}

function cupon(valor, campo) {
    if (valor === null || (typeof valor === 'string' && !valor.trim())) return null;
    const codigo = texto(valor, campo, 30).toUpperCase();
    if (codigo !== 'EVENTHUB10') throw invalido(campo, 'El cupón ingresado no es válido.');
    return codigo;
}

function aceptarCondiciones(valor, campo) {
    if (valor !== true) throw invalido(campo, 'Confirma que los datos son correctos y que deseas inscribirte.');
    return valor;
}

const estadoInscripcion = (valor, campo) => enumerado(valor, campo, ['activa', 'cancelada']);

function validarCreacion(datos, esAdmin) {
    const validadores = {
        eventoId: entero,
        participante: validarIdentidad,
        materialesIds,
        cupon,
        aceptaCondiciones: aceptarCondiciones
    };
    if (esAdmin) validadores.participanteId = entero;

    const salida = campos(datos, validadores, {
        requeridos: esAdmin ? ['eventoId'] : ['eventoId', 'participante', 'aceptaCondiciones']
    });
    if (Boolean(salida.participante) === Boolean(salida.participanteId)) {
        throw invalido('participante', 'Indica los datos de un participante o su identificador.');
    }
    return { materialesIds: [], cupon: null, ...salida };
}

function validarCambios(datos, parcial) {
    const editables = { estado: estadoInscripcion, materialesIds, cupon };
    return campos(datos, editables, { requeridos: parcial ? [] : Object.keys(editables), parcial });
}

function validarCancelacionPropia(datos) {
    return campos(datos, { estado: (valor, campo) => enumerado(valor, campo, ['cancelada']) }, {
        requeridos: ['estado']
    });
}

module.exports = { estadoInscripcion, validarCreacion, validarCambios, validarCancelacionPropia };
