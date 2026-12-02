const BitelService = require('./bitel.service');
const { id } = require('../../utils/http');

class BitelController {
  constructor(service = new BitelService()) { this.service = service; }
  listar = async (req, res) => { res.json(await this.service.listar(req.query)); };
  obtener = async (req, res) => { res.json(await this.service.obtener(id(req.params.id))); };
}

module.exports = BitelController;
