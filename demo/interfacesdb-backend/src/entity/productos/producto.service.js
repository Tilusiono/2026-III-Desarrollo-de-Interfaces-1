const db = require('../../config/database');
const ProductoData = require('./producto.data');
const Producto = require('./Producto');
const {
  z
} = require('zod');
const {
  fail
} = require('../../utils/http');
const esquema = z.object({
  FK_CAT: z.number().int().positive(),
  NOM: z.string().trim().min(2).max(100),
  PREC: z.number().nonnegative(),
  DESCRIPCION: z.string().max(500).nullable().optional(),
  STOCK: z.number().int().nonnegative().optional(),
  PESO_KG: z.number().nonnegative().nullable().optional(),
  CALIFICACION: z.number().min(0).max(5).nullable().optional(),
  ACTIVO: z.boolean().optional(),
  FOTO_URL: z.string().max(500).nullable().optional()
}).strict();

class ProductoService {
  constructor(data = new ProductoData(db)) {
    this.data = data;
  }
  async listar(filtros) {
    return this.data.listar(filtros);
  }
  async obtener(id) {
    const registro = await this.data.obtener(id);
    if (!registro) fail(400, 'Producto no encontrado');
    return registro;
  }
  async crear(data) {
    const valido = esquema.parse(data);
    const nuevoId = await this.data.crear(new Producto(valido).toJSON());
    return this.obtener(nuevoId);
  }
  async actualizar(id, data) {
    const valido = esquema.partial().parse(data);
    if (!Object.keys(valido).length) fail(400, 'No hay campos para actualizar');
    await this.obtener(id);
    await this.data.actualizar(id, valido);
    return this.obtener(id);
  }
  async eliminar(id) {
    if (!await this.data.eliminar(id)) fail(400, 'Producto no encontrado');
  }
  async reemplazar(id, data) {
    const valido = esquema.parse(data);
    await this.obtener(id);
    await this.data.actualizar(id, valido);
    return this.obtener(id);
  }
}

module.exports = ProductoService;
