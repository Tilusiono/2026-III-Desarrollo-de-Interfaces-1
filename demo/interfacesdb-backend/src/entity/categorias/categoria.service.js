const db = require('../../config/database');
const CategoriaData = require('./categoria.data');
const Categoria = require('./Categoria');
const { z } = require('zod');
const { fail } = require('../../utils/http');
const esquema = z.object({ CAT: z.number().int().positive(), DESCRIPCION: z.string().trim().min(2).max(100), ACTIVO: z.boolean().optional() }).strict();

class CategoriaService {
  constructor(data = new CategoriaData(db)) { this.data = data; }
async listar(filtros) { return this.data.listar(filtros); }
async obtener(id) {
  const registro = await this.data.obtener(id);
  if (!registro) fail(400, 'Categoria no encontrado');
  return registro;
}
async crear(data) {
  const valido = esquema.parse(data);
  const nuevoId = await this.data.crear(new Categoria(valido).toJSON());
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
  if (!await this.data.eliminar(id)) fail(400, 'Categoria no encontrado');
}
  async reemplazar(id, data) {
    const valido = esquema.omit({ CAT: true }).parse(data);
    await this.obtener(id);
    await this.data.actualizar(id, valido);
    return this.obtener(id);
  }
}

module.exports = CategoriaService;
