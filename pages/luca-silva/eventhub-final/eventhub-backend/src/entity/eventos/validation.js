const { campos, texto, entero, enumerado, fecha, centavos, slug } = require('../../shared/validation');
const { invalido } = require('../../shared/errors');

const estadoEvento = (valor, campo) => enumerado(valor, campo, ['activo', 'inactivo']);
const categoriaEvento = (valor, campo) => slug(valor, campo, 45);
const modalidadEvento = (valor, campo) => enumerado(valor, campo, ['presencial', 'virtual']);
const precio = (valor, campo) => centavos(valor, campo) / 100;

function materiales(valor, campo) {
    if (!Array.isArray(valor) || valor.length > 20) {
        throw invalido(campo, 'Envía un arreglo de hasta 20 materiales.');
    }
    const extras = valor.map((extra, indice) => campos(extra, {
        id: slug,
        nombre: (dato, nombreCampo) => texto(dato, nombreCampo, 100),
        precio
    }, { requeridos: ['id', 'nombre', 'precio'], campo: campo + '[' + indice + ']' }));
    if (new Set(extras.map(extra => extra.id)).size !== extras.length) {
        throw invalido(campo, 'Los identificadores de materiales deben ser únicos.');
    }
    return JSON.stringify(extras);
}

const editables = {
    nombre: (valor, campo) => texto(valor, campo, 120),
    descripcion: (valor, campo) => texto(valor, campo, 2000),
    categoria: categoriaEvento,
    modalidad: modalidadEvento,
    fecha,
    ubicacion: (valor, campo) => texto(valor, campo, 180),
    detalleModalidad: (valor, campo) => texto(valor, campo, 240),
    precioBase: precio,
    materiales,
    capacidad: (valor, campo) => entero(valor, campo, { max: 100000 }),
    estado: estadoEvento
};

function validarEvento(datos, modo) {
    const requeridos = Object.keys(editables).filter(campo => modo === 'put' || (modo === 'post' && campo !== 'estado'));
    return campos(datos, editables, { requeridos, parcial: modo === 'patch' });
}

module.exports = { validarEvento, estadoEvento, categoriaEvento, modalidadEvento };
