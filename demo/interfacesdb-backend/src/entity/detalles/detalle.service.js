const db = require('../../config/database');
const DetalleData = require('./detalle.data');
const { fail } = require('../../utils/http');

class DetalleService {
  constructor(data = new DetalleData(db)) { this.data = data; }
listar(id) { return this.data.listar(id); }
async obtener(ventaId, productoId) {
  const detalle = await this.data.obtener(ventaId,productoId);
  if (!detalle) fail(404,'Detalle no encontrado');
  return detalle;
}
}

module.exports = DetalleService;
