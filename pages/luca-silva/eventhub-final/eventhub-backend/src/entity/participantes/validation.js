const { campos, texto, enumerado } = require('../../shared/validation');
const { invalido } = require('../../shared/errors');

function nombre(valor, campo) {
    const limpio = texto(valor, campo, 80, 2);
    if (!/^[\p{L}\p{M}][\p{L}\p{M} .'-]*$/u.test(limpio)) {
        throw invalido(campo, 'Ingresa un nombre válido, utilizando letras.');
    }
    return limpio;
}

function correo(valor, campo) {
    const limpio = texto(valor, campo, 254).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpio)) throw invalido(campo, 'Ingresa un correo válido.');
    return limpio;
}

function telefono(valor, campo) {
    if (valor === null || (typeof valor === 'string' && valor.trim() === '')) return null;
    const limpio = texto(valor, campo, 40);
    const digitos = limpio.replace(/\D/g, '').length;
    if (!/^\+?[\d\s()-]+$/.test(limpio) || digitos < 7 || digitos > 15) {
        throw invalido(campo, 'Ingresa un teléfono válido de 7 a 15 dígitos.');
    }
    return limpio;
}

function estadoParticipante(valor, campo) {
    return enumerado(valor, campo, ['activo', 'inactivo']);
}

const identidad = { nombre, apellido: nombre, correo, telefono };
const requeridos = ['nombre', 'apellido', 'correo'];

function validarIdentidad(datos) {
    return campos(datos, identidad, { requeridos, campo: 'participante' });
}

function validarParticipante(datos, modo) {
    const salida = campos(datos, { ...identidad, estado: estadoParticipante }, {
        requeridos: modo === 'put' ? [...requeridos, 'estado'] : modo === 'post' ? requeridos : [],
        parcial: modo === 'patch'
    });
    if (modo === 'put' && !Object.hasOwn(salida, 'telefono')) salida.telefono = null;
    return salida;
}

module.exports = { estadoParticipante, validarIdentidad, validarParticipante };
