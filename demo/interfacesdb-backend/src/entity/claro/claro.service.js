const db = require('../../config/database');
const ClaroData = require('./claro.data');
const { fail } = require('../../utils/http');

class ClaroService {
  constructor(data = new ClaroData(db)) { this.data = data; }
async listar(filtros = {}) {
  const filas = await this.data.listar();
  return filas.filter(f => (filtros.activo === undefined || Boolean(f.ACTIVO) === (filtros.activo === 'true')) && (!filtros.nombre || String(f.NOMBRE || f.PLAN || f.PAQUETE || '').toLowerCase().includes(String(filtros.nombre).toLowerCase())));
}
async obtener(id) {
  const item = await this.data.obtener(id);
  if (!item) fail(404, 'Configuración claro no encontrada');
  return item;
}
}

module.exports = ClaroService;
