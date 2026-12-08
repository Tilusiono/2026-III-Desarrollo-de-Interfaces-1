import { responderOperacionWeb } from '../http/web-response.js';

export class UsuarioController {
  constructor(service) { this.service = service; }

  listarWeb = async (req, res) => {
    const filtros = this.filtros(req.query);
    const result = await this.service.listar(filtros);
    const ok = result.status >= 200 && result.status < 300;
    const usuarios = ok ? (Array.isArray(result.data) ? result.data : (result.data?.data || result.data?.content || [])) : [];
    return res.status(ok ? 200 : 400).render('pages/usuarios/index', {
      title: 'Usuarios', active: 'usuarios', usuarios, filtros,
      error: req.query.error || (!ok ? (result.data?.message || result.data?.error || 'No se pudo consultar usuarios') : null),
      success: req.query.success || null
    });
  };

  crearWeb = async (req, res) => this.redirigirResultado(
    req, res, await this.service.crear(this.normalizar(req.body)), 'Usuario registrado correctamente', 'No se pudo registrar el usuario'
  );

  reemplazarWeb = async (req, res) => this.redirigirResultado(
    req, res, await this.service.reemplazar(req.params.id, this.normalizar(req.body)),
    'Usuario actualizado correctamente', 'No se pudo actualizar el usuario'
  );

  cambiarEstadoWeb = async (req, res) => {
    const ACTIVO = req.body.ACTIVO === 'true';
    return this.redirigirResultado(
      req, res, await this.service.actualizar(req.params.id, { ACTIVO }),
      ACTIVO ? 'Usuario activado correctamente' : 'Usuario desactivado correctamente',
      'No se pudo cambiar el estado del usuario'
    );
  };

  eliminarWeb = async (req, res) => this.redirigirResultado(
    req, res, await this.service.eliminar(req.params.id), 'Usuario eliminado correctamente', 'No se pudo eliminar el usuario'
  );

  filtros(query) {
    const keys = ['nombre', 'apellido', 'correo', 'activo', 'pagina', 'limite'];
    return Object.fromEntries(keys.filter(key => query[key] !== undefined && query[key] !== '').map(key => [key, query[key]]));
  }

  normalizar(body) {
    return {
      NOM: String(body.NOM || '').trim(),
      APE: String(body.APE || '').trim(),
      CORREO: String(body.CORREO || '').trim(),
      FECHA_NACIMIENTO: body.FECHA_NACIMIENTO || null,
      ACTIVO: body.ACTIVO === 'on' || body.ACTIVO === 'true'
    };
  }

  redirigirResultado(req, res, result, mensajeOk, mensajeError) {
    return responderOperacionWeb(req, res, result, '/usuarios', mensajeOk, mensajeError);
  }
}
