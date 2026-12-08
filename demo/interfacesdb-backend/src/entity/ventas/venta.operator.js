const {
  assert
} = require('../../utils/assert');
const TYPES = {
  movistar: ['OPERADOR_MOVISTAR', null],
  claro: ['OPERADOR_CLARO', null],
  entel: ['OPERADOR_ENTEL', 'COSTO_GARANTIA'],
  bitel: ['OPERADOR_BITEL', 'COSTO_ACTIVACION']
};
async function operatorCharge(conn, operatorId, itemId) {
  if (operatorId == null) return 0;
  const [
    [item]
  ] = await conn.execute(`SELECT i.CODIGO_OPERADOR FROM OPERADOR_ITEM i
    JOIN OPERADOR o ON o.ID_OPERADOR=i.ID_OPERADOR
    WHERE i.ID_ITEM=? AND i.ID_OPERADOR=? AND i.ACTIVO=1 AND o.ACTIVO=1`, [itemId, operatorId]);
  assert(item, 400, 'Ítem inválido o inactivo para el operador');
  const [table, chargeField] = TYPES[item.CODIGO_OPERADOR] || [];
  assert(table, 400, 'Operador no soportado');
  const [
    [specialization]
  ] = await conn.execute(`SELECT * FROM ${table} WHERE ID_ITEM=?`, [itemId]);
  assert(specialization, 400, 'El ítem maestro no tiene especialización');
  // Movistar y Claro definen descuentos de plan; no se aplican al carrito automáticamente.
  return chargeField ? Number(specialization[chargeField]) : 0;
}
module.exports = {
  operatorCharge
};
