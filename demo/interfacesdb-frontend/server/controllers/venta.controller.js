import { listarCatalogo } from '../services/catalogo.js';
import { responderOperacionWeb } from '../http/web-response.js';

export class VentaController {
  constructor({ ventaService, usuarioService, productoService, operadorService, planService }) {
    this.ventaService = ventaService;
    this.usuarioService = usuarioService;
    this.productoService = productoService;
    this.operadorService = operadorService;
    this.planService = planService;
  }

  listarWeb = async (req, res) => {
    const filtros = Object.fromEntries(Object.entries(req.query).filter(([k,v]) => ['cliente','cajero','operador','estado','desde','hasta','pagina','limite'].includes(k) && v !== ''));
    const [result, usuarios, productos, operadores, planesResult] = await Promise.all([
      this.ventaService.listar(filtros),
      listarCatalogo(this.usuarioService, { activo: 'true' }),
      listarCatalogo(this.productoService, { activo: 'true', stockMin: 1 }),
      listarCatalogo(this.operadorService, { activo: 'true' }),
      this.planService.listar({ activo: 'true' })
    ]);
    if (planesResult.status < 200 || planesResult.status >= 300 || !Array.isArray(planesResult.data)) throw new Error('No se pudieron cargar los planes');
    const ok = result.status >= 200 && result.status < 300;

    return res.status(ok ? 200 : 400)
      .render('pages/ventas/index', {
        title: 'Ventas',
        active: 'ventas',
        ventas: ok && Array.isArray(result.data) ? result.data : [],
        filtros, usuarios, productos, operadores, planes: planesResult.data,
        error: req.query.error || (ok ? null : 'No se pudieron consultar las ventas'),
        success: req.query.success || null
      });
  };

  obtenerWeb = async (req, res) => {
    const result = await this.ventaService.obtener(req.params.id);
    const ok = result.status >= 200 && result.status < 300;

    if (!ok) {
      return res.status(400).render('pages/error', {
        title: 'Venta',
        active: 'ventas',
        message: result.data?.message || result.data?.error || 'Venta no encontrada'
      });
    }

    return res.render('pages/ventas/detalle', {
      title: `Venta ${req.params.id}`,
      active: 'ventas',
      venta: result.data
    });
  };

  crearWeb = async (req, res) => {
    const result = await this.ventaService.crear(this.normalizar(req.body));
    return responderOperacionWeb(
      req, res, result, '/ventas',
      'Venta registrada correctamente',
      'No se pudo registrar la venta'
    );
  };

  anularWeb = async (req, res) => {
    const result = await this.ventaService.anular(req.params.id);
    return responderOperacionWeb(
      req, res, result, '/ventas',
      'Venta anulada correctamente',
      'No se pudo anular la venta'
    );
  };

  normalizar(body) {
    let detalles = body.detalles || [];
    if (!Array.isArray(detalles)) detalles = Object.values(detalles);

    return {
      FK_COD_CLIENTE: Number(body.FK_COD_CLIENTE),
      FK_COD_CAJERO: Number(body.FK_COD_CAJERO),
      ID_OPERADOR: body.ID_OPERADOR ? Number(body.ID_OPERADOR) : null,
      ID_ITEM_OPERADOR: body.ID_ITEM_OPERADOR ? Number(body.ID_ITEM_OPERADOR) : null,
      TASA_IMPUESTO: body.TASA_IMPUESTO === '' || body.TASA_IMPUESTO === undefined
        ? 18
        : Number(body.TASA_IMPUESTO),
      OBSERVACION: body.OBSERVACION || null,
      detalles: detalles.map(linea => ({
        ID_PRO: Number(linea.ID_PRO),
        CANTIDAD: Number(linea.CANTIDAD),
        DESCUENTO: Number(linea.DESCUENTO || 0),
        OBSERVACION: linea.OBSERVACION || null
      }))
    };
  }

}
