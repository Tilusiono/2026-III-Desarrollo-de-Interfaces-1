import { responderOperacionWeb } from '../http/web-response.js';

export class CategoriaController {
  constructor(service) { this.service = service; }

  listarWeb = async (req, res) => {
    const filtros = this.filtros(req.query);
    const result = await this.service.listar(filtros);
    const ok = result.status >= 200 && result.status < 300;
    const categorias = ok ? (Array.isArray(result.data) ? result.data : (result.data?.data || result.data?.content || [])) : [];
    return res.status(ok ? 200 : 400).render('pages/categorias/index', {
      title: 'Categorías', active: 'categorias', categorias, filtros,
      error: req.query.error || (!ok ? (result.data?.message || result.data?.error || 'No se pudo consultar categorías') : null),
      success: req.query.success || null
    });
  };

  crearWeb = async (req, res) => {
    const payload = this.normalizar(req.body, true);
    return this.redirigirResultado(req, res, await this.service.crear(payload), 'Categoría registrada correctamente', 'No se pudo registrar la categoría');
  };

  reemplazarWeb = async (req, res) => {
    const payload = this.normalizar(req.body, false);
    return this.redirigirResultado(
      req, res, await this.service.reemplazar(req.params.id, payload),
      'Categoría actualizada correctamente', 'No se pudo actualizar la categoría'
    );
  };

  cambiarEstadoWeb = async (req, res) => {
    const ACTIVO = req.body.ACTIVO === 'true';
    return this.redirigirResultado(req, res, await this.service.actualizar(req.params.id, { ACTIVO }), ACTIVO ? 'Categoría activada correctamente' : 'Categoría desactivada correctamente', 'No se pudo cambiar el estado');
  };

  eliminarWeb = async (req, res) => this.redirigirResultado(
    req, res, await this.service.eliminar(req.params.id), 'Categoría eliminada correctamente', 'No se pudo eliminar la categoría'
  );

  filtros(query) {
    const keys = ['descripcion', 'activo', 'pagina', 'limite'];
    return Object.fromEntries(keys.filter(key => query[key] !== undefined && query[key] !== '').map(key => [key, query[key]]));
  }

  normalizar(body, incluirId) {
    const payload = {
      DESCRIPCION: String(body.DESCRIPCION || '').trim(),
      ACTIVO: body.ACTIVO === 'on' || body.ACTIVO === 'true'
    };
    if (incluirId) payload.CAT = Number(body.CAT);
    return payload;
  }

  redirigirResultado(req, res, result, mensajeOk, mensajeError) {
    return responderOperacionWeb(req, res, result, '/categorias', mensajeOk, mensajeError);
  }
}
