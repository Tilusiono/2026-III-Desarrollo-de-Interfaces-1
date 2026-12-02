const db = require('../../config/database');
const BitelData = require('./bitel.data');
const { fail } = require('../../utils/http');

class BitelService {
  constructor(data = new BitelData(db)) { this.data = data; }
async listar(filtros = {}) {
  const filas = await this.data.listar();
  return filas.filter(f => (filtros.activo === undefined || Boolean(f.ACTIVO) === (filtros.activo === 'true')) && (!filtros.nombre || String(f.NOMBRE || f.PLAN || f.PAQUETE || '').toLowerCase().includes(String(filtros.nombre).toLowerCase())));
}
async obtener(id) {
  const item = await this.data.obtener(id);
  if (!item) fail(404, 'Configuración bitel no encontrada');
  return item;
}
}

module.exports = BitelService;
