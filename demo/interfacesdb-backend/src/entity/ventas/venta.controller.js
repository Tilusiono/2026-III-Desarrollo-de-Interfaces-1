const VentaService = require('./venta.service');
const {
  id
} = require('../../utils/http');

class VentaController {
  constructor(service = new VentaService()) {
    this.service = service;
  }
  listar = async (req, res) => {
    res.json(await this.service.listar(req.query));
  };
  obtener = async (req, res) => {
    res.json(await this.service.obtener(id(req.params.id)));
  };
  crear = async (req, res) => {
    res.status(200).json(await this.service.crear(req.body));
  };
  anular = async (req, res) => {
    res.json(await this.service.anular(id(req.params.id)));
  };
}

module.exports = VentaController;
