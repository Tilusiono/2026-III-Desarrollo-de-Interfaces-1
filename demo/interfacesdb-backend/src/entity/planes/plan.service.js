const db = require('../../config/database');
const PlanData = require('./plan.data');
const {
  z
} = require('zod');
const {
  fail
} = require('../../utils/http');
const base = z.object({
  ID_OPERADOR: z.number().int().positive(),
  NOMBRE: z.string().trim().min(2).max(100)
});
const detalles = {
  movistar: z.object({
    PLAN: z.string().min(2).max(80),
    DESCUENTO_FIJO: z.number().nonnegative()
  }),
  claro: z.object({
    PAQUETE: z.string().min(2).max(80),
    PORCENTAJE_DESCUENTO: z.number().int().min(0).max(100)
  }),
  entel: z.object({
    MESES_GARANTIA: z.number().int().min(1).max(36),
    COSTO_GARANTIA: z.number().nonnegative()
  }),
  bitel: z.object({
    GB_BONO: z.number().int().min(1).max(1000),
    COSTO_ACTIVACION: z.number().nonnegative()
  })
};

class PlanService {
  constructor(data = new PlanData(db), transaction = require('../../config/transaction')) {
    this.data = data;
    this.transaction = transaction;
  }
  async listar(filtros = {}) {
    const filas = await this.data.listar();
    return filas.filter(f => (filtros.activo === undefined || Boolean(f.ACTIVO) === (filtros.activo === 'true')) && (!filtros.nombre || String(f.NOMBRE || f.PLAN || f.PAQUETE || '').toLowerCase().includes(String(filtros.nombre).toLowerCase())));
  }
  async obtener(id) {
    const item = await this.data.obtener(id);
    if (!item) fail(400, 'Plan no encontrado');
    return item;
  }
  async crear(data) {
    const entrada = base.passthrough().parse(data);
    const id = await this.transaction(async conn => {
      const operador = await this.data.operador(conn, entrada.ID_OPERADOR);
      if (!operador) fail(400, 'Operador inexistente o inactivo');
      const esquema = detalles[operador.CODIGO];
      if (!esquema) fail(400, 'Tipo de operador no soportado');
      const valores = esquema.parse(entrada);
      return this.data.crear(conn, {
        ...valores,
        ...base.parse(entrada)
      }, operador.CODIGO);
    });
    return this.obtener(id);
  }
  async activar(id, data) {
    const {
      ACTIVO
    } = z.object({
      ACTIVO: z.boolean()
    }).strict().parse(data);
    if (!await this.data.activar(id, ACTIVO)) fail(400, 'Plan no encontrado');
    return this.obtener(id);
  }
}

module.exports = PlanService;
