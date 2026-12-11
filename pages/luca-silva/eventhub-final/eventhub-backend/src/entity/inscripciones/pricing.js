const { centavos, MAX_CENTAVOS } = require('../../shared/validation');
const { invalido } = require('../../shared/errors');

function calcularDetalle(evento, materialesIds, cupon) {
    const ids = new Set(materialesIds);
    const materiales = evento.materiales.filter(material => ids.has(material.id));
    if (materiales.length !== ids.size) {
        throw invalido('materialesIds', 'Algún material seleccionado no está disponible para este evento.');
    }

    const base = centavos(evento.precioBase, 'precioBase');
    const extras = materiales.reduce((suma, material) => suma + centavos(material.precio, 'precio'), 0);
    const subtotal = base + extras;
    if (subtotal > MAX_CENTAVOS) throw invalido('materialesIds', 'El subtotal supera el importe máximo.');
    const descuento = cupon === 'EVENTHUB10' ? Math.floor((subtotal + 5) / 10) : 0;

    return {
        precioBase: base / 100,
        materiales,
        totalMateriales: extras / 100,
        subtotal: subtotal / 100,
        cupon,
        descuento: descuento / 100,
        total: (subtotal - descuento) / 100
    };
}

module.exports = { calcularDetalle };
