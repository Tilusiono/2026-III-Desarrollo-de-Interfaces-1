const PlanService = require('./plan.service');
const {
  id
} = require('../../utils/http');

class PlanController {
  constructor(service = new PlanService()) {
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
  activar = async (req, res) => {
    res.json(await this.service.activar(id(req.params.id), req.body));
  };
}

module.exports = PlanController;
