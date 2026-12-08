export class DetalleController {
  constructor(service) {
    this.service = service;
  }

  listarWeb = async (req, res) => {
    const result = await this.service.listar(req.params.ventaId);
    const ok = result.status >= 200 && result.status < 300;

    return res.status(ok ? 200 : 400)
      .render('pages/ventas/detalles', {
        title: `Detalle de venta ${req.params.ventaId}`,
        active: 'ventas',
        ventaId: req.params.ventaId,
        detalles: ok && Array.isArray(result.data) ? result.data : [],
        error: ok ? null : 'No se pudieron consultar los detalles'
      });
  };
}
