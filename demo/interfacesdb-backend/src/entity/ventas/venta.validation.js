const {
  z
} = require('zod');
const {
  assert
} = require('../../utils/assert');
const line = z.object({
  ID_PRO: z.number().int().positive(),
  CANTIDAD: z.number().int().positive(),
  DESCUENTO: z.number().nonnegative().default(0),
  OBSERVACION: z.string().max(500).nullable().optional()
}).strict();
const sale = z.object({
  FK_COD_CLIENTE: z.number().int().positive(),
  FK_COD_CAJERO: z.number().int().positive(),
  ID_OPERADOR: z.number().int().positive().nullable().optional(),
  ID_ITEM_OPERADOR: z.number().int().positive().nullable().optional(),
  TASA_IMPUESTO: z.number().min(0).max(100).default(18),
  OBSERVACION: z.string().max(500).nullable().optional(),
  detalles: z.array(line).min(1).max(100)
}).strict();
const validateSale = body => {
  const input = sale.parse(body);
  assert((input.ID_OPERADOR == null) === (input.ID_ITEM_OPERADOR == null), 400, 'Operador e ítem deben informarse juntos');
  assert(new Set(input.detalles.map(d => d.ID_PRO)).size === input.detalles.length, 400, 'No repitas productos en una venta');
  return input;
};
module.exports = {
  validateSale
};
