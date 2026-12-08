import { responderOperacionWeb } from '../http/web-response.js';

export class OperadorController {
  constructor(service) {
    this.service = service;
  }

  listarWeb = async (req, res) => {
    const filtros = this.filtros(req.query);
    const result = await this.service.listar(filtros);
    const ok = result.status >= 200 && result.status < 300;
    return res.status(ok ? 200 : 400)
      .render('pages/operadores/index', {
        title: 'Operadores',
        active: 'operadores',
        operadores: ok && Array.isArray(result.data) ? result.data : [],
        filtros,
        error: req.query.error || (ok ? null : 'No se pudieron consultar operadores'),
        success: req.query.success || null
      });
  };

  crearWeb = async (req, res) => {
    const payload = {
      CODIGO: String(req.body.CODIGO || '').trim().toLowerCase(),
      NOMBRE: String(req.body.NOMBRE || '').trim(),
      ACTIVO: req.body.ACTIVO === 'on' || req.body.ACTIVO === 'true'
    };
    const result = await this.service.crear(payload);
    return this.resultado(req, res, result,
      'Operador registrado correctamente', 'No se pudo registrar el operador');
  };

  reemplazarWeb = async (req, res) => {
    const payload = {
      NOMBRE: String(req.body.NOMBRE || '').trim(),
      ACTIVO: req.body.ACTIVO === 'on' || req.body.ACTIVO === 'true'
    };
    const result = await this.service.reemplazar(req.params.id, payload);
    return this.resultado(req, res, result,
      'Operador actualizado correctamente', 'No se pudo actualizar el operador');
  };

  cambiarEstadoWeb = async (req, res) => {
    const ACTIVO = req.body.ACTIVO === 'true';
    const result = await this.service.actualizar(req.params.id, { ACTIVO });
    return this.resultado(req, res, result,
      ACTIVO ? 'Operador activado correctamente' : 'Operador desactivado correctamente',
      'No se pudo cambiar el estado');
  };

  eliminarWeb = async (req, res) => {
    const result = await this.service.eliminar(req.params.id);
    return this.resultado(req, res, result,
      'Operador eliminado correctamente', 'No se pudo eliminar el operador');
  };

  filtros(query) {
    const keys = ['nombre', 'codigo', 'activo', 'pagina', 'limite'];
    return Object.fromEntries(
      keys.filter(k => query[k] !== undefined && query[k] !== '')
        .map(k => [k, query[k]])
    );
  }

  resultado(req, res, result, ok, error) {
    return responderOperacionWeb(req, res, result, '/operadores', ok, error);
  }

}
