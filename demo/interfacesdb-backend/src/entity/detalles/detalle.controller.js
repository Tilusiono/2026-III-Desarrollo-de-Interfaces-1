const DetalleService = require('./detalle.service');
const { id } = require('../../utils/http');

class DetalleController {
  constructor(service = new DetalleService()) { this.service = service; }
  listar = async (req, res) => { res.json(await this.service.listar(id(req.params.ventaId))); };
  obtener = async (req, res) => { res.json(await this.service.obtener(id(req.params.ventaId), id(req.params.productoId))); };
}

module.exports = DetalleController;
