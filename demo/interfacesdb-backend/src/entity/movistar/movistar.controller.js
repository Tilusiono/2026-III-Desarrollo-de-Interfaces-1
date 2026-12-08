const MovistarService = require('./movistar.service');
const { id } = require('../../utils/http');

class MovistarController {
  constructor(service = new MovistarService()) { this.service = service; }
  listar = async (req, res) => { res.json(await this.service.listar(req.query)); };
  obtener = async (req, res) => { res.json(await this.service.obtener(id(req.params.id))); };
}

module.exports = MovistarController;
