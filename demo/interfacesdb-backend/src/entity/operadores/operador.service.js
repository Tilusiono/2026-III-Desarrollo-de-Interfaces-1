const db = require('../../config/database');
const OperadorData = require('./operador.data');
const Operador = require('./Operador');
const { z } = require('zod');
const { fail } = require('../../utils/http');
const esquema = z.object({ CODIGO: z.enum(['movistar', 'claro', 'entel', 'bitel']), NOMBRE: z.string().trim().min(2).max(60), ACTIVO: z.boolean().optional() }).strict();

class OperadorService {
  constructor(data = new OperadorData(db)) { this.data = data; }
  async listar(filtros) { return this.data.listar(filtros); }
  async obtener(id) {
    const registro = await this.data.obtener(id);
    if (!registro) fail(404, 'Operador no encontrado');
    return registro;
  }
  async crear(data) {
    const valido = esquema.parse(data);
    const nuevoId = await this.data.crear(new Operador(valido).toJSON());
    return this.obtener(nuevoId);
  }
  async actualizar(id, data) {
    const valido = esquema.omit({ CODIGO: true }).partial().parse(data);
    if (!Object.keys(valido).length) fail(400, 'No hay campos para actualizar');
    await this.obtener(id);
    await this.data.actualizar(id, valido);
    return this.obtener(id);
  }
  async eliminar(id) {
    if (!await this.data.eliminar(id)) fail(404, 'Operador no encontrado');
  }
  async reemplazar(id, data) {
    const valido = esquema.omit({ CODIGO: true }).parse(data);
    await this.obtener(id);
    await this.data.actualizar(id, valido);
    return this.obtener(id);
  }
}

module.exports = OperadorService;
