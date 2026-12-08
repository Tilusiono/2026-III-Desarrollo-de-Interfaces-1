const db = require('../../config/database');
const UsuarioData = require('./usuario.data');
const Usuario = require('./Usuario');
const {
  z
} = require('zod');
const {
  fail
} = require('../../utils/http');
const esquema = z.object({
  NOM: z.string().trim().min(2).max(100),
  APE: z.string().trim().min(2).max(100),
  CORREO: z.string().email().max(150),
  FECHA_NACIMIENTO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  ACTIVO: z.boolean().optional()
}).strict();

class UsuarioService {
  constructor(data = new UsuarioData(db)) {
    this.data = data;
  }
  async listar(filtros) {
    return this.data.listar(filtros);
  }
  async obtener(id) {
    const registro = await this.data.obtener(id);
    if (!registro) fail(400, 'Usuario no encontrado');
    return registro;
  }
  async crear(data) {
    const valido = esquema.parse(data);
    const nuevoId = await this.data.crear(new Usuario(valido).toJSON());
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
    if (!await this.data.eliminar(id)) fail(400, 'Usuario no encontrado');
  }
  async reemplazar(id, data) {
    const valido = esquema.parse(data);
    await this.obtener(id);
    await this.data.actualizar(id, valido);
    return this.obtener(id);
  }
}

module.exports = UsuarioService;
