const EntelService = require('./entel.service');
const { id } = require('../../utils/http');

class EntelController {
  constructor(service = new EntelService()) { this.service = service; }
  listar = async (req, res) => { res.json(await this.service.listar(req.query)); };
  obtener = async (req, res) => { res.json(await this.service.obtener(id(req.params.id))); };
}

module.exports = EntelController;
