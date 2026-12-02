const ClaroService = require('./claro.service');
const { id } = require('../../utils/http');

class ClaroController {
  constructor(service = new ClaroService()) { this.service = service; }
  listar = async (req, res) => { res.json(await this.service.listar(req.query)); };
  obtener = async (req, res) => { res.json(await this.service.obtener(id(req.params.id))); };
}

module.exports = ClaroController;
