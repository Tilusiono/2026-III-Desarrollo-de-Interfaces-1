export const CUPON_EVENTHUB = 'EVENTHUB10';

export function estimarImportes(precioBase, materiales, cupon) {
    const base = Math.round(precioBase * 100);
    const extras = materiales.reduce((suma, extra) => suma + Math.round(extra.precio * 100), 0);
    const subtotal = base + extras;
    if (!Number.isSafeInteger(subtotal) || subtotal < 0 || subtotal > 9_999_999_999) {
        throw new RangeError('La selección supera el importe máximo.');
    }
    const descuento = cupon === CUPON_EVENTHUB ? Math.floor((subtotal + 5) / 10) : 0;
    return {
        precioBase: base / 100,
        totalMateriales: extras / 100,
        subtotal: subtotal / 100,
        cupon,
        descuento: descuento / 100,
        total: (subtotal - descuento) / 100
    };
}
