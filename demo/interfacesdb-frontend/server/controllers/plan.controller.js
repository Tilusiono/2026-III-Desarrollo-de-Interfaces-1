import { responderOperacionWeb } from '../http/web-response.js';

export class PlanController {
  constructor({ planService, operadorService }) {
    this.planService = planService;
    this.operadorService = operadorService;
  }

  listarWeb = async (req, res) => {
    const filtros = {
      nombre: req.query.nombre || undefined,
      activo: req.query.activo || undefined
    };

    const [planesResult, operadoresResult] = await Promise.all([
      this.planService.listarConEspecializacion(filtros),
      this.operadorService.listar({ activo: 'true', limite: 100 })
    ]);

    const ok = planesResult.status >= 200 && planesResult.status < 300;
    const operadoresOk = operadoresResult.status >= 200 &&
      operadoresResult.status < 300;

    return res.status(ok ? 200 : 400)
      .render('pages/planes/index', {
        title: 'Planes',
        active: 'planes',
        planes: ok && Array.isArray(planesResult.data) ? planesResult.data.map(plan => ({
          ...plan,
          detalle: ['PLAN', 'DESCUENTO_FIJO', 'PAQUETE', 'PORCENTAJE_DESCUENTO',
            'MESES_GARANTIA', 'COSTO_GARANTIA', 'GB_BONO', 'COSTO_ACTIVACION']
            .filter(campo => plan.especializacion?.[campo] != null)
            .map(campo => `${campo}: ${plan.especializacion[campo]}`).join(' · ')
        })) : [],
        operadores: operadoresOk && Array.isArray(operadoresResult.data)
          ? operadoresResult.data
          : [],
        filtros,
        error: req.query.error || (ok ? null : 'No se pudieron consultar los planes'),
        success: req.query.success || null
      });
  };

  crearWeb = async (req, res) => {
    const body = req.body;
    const payload = {
      ID_OPERADOR: Number(body.ID_OPERADOR),
      NOMBRE: String(body.NOMBRE || '').trim()
    };

    const numericos = [
      'DESCUENTO_FIJO',
      'PORCENTAJE_DESCUENTO',
      'MESES_GARANTIA',
      'COSTO_GARANTIA',
      'GB_BONO',
      'COSTO_ACTIVACION'
    ];

    for (const campo of numericos) {
      if (body[campo] !== undefined && body[campo] !== '') {
        payload[campo] = Number(body[campo]);
      }
    }

    for (const campo of ['PLAN', 'PAQUETE']) {
      if (body[campo] !== undefined && body[campo] !== '') {
        payload[campo] = String(body[campo]).trim();
      }
    }

    const result = await this.planService.crear(payload);

    return responderOperacionWeb(
      req, res, result, '/planes',
      'Ítem de operador registrado correctamente',
      'No se pudo registrar el ítem de operador'
    );
  };

  cambiarEstadoWeb = async (req, res) => {
    const activo = req.body.ACTIVO === 'true';
    const result = await this.planService.cambiarEstado(req.params.id, activo);

    return responderOperacionWeb(
      req, res, result, '/planes',
      'Estado actualizado correctamente',
      'No se pudo cambiar el estado'
    );
  };

}
