const CategoriaService = require('./categoria.service');
const { id } = require('../../utils/http');

class CategoriaController {
  constructor(service = new CategoriaService()) { this.service = service; }
  listar = async (req, res) => { res.json(await this.service.listar(req.query)); };
  obtener = async (req, res) => { res.json(await this.service.obtener(id(req.params.id))); };
  crear = async (req, res) => { res.status(200).json(await this.service.crear(req.body)); };
  actualizar = async (req, res) => { res.json(await this.service.actualizar(id(req.params.id), req.body)); };
  reemplazar = async (req, res) => { res.json(await this.service.reemplazar(id(req.params.id), req.body)); };
  eliminar = async (req, res) => { await this.service.eliminar(id(req.params.id)); res.status(200).json({ ok: true }); };
}

module.exports = CategoriaController;
