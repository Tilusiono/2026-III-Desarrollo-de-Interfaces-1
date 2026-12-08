export class EntelController {
  constructor(service) { this.service = service; }
  listarWeb = async (req, res) => {
    const filtros = Object.fromEntries(Object.entries(req.query).filter(([k,v]) => ['nombre','activo'].includes(k) && v !== ''));
    const result = await this.service.listar(filtros);
    const ok = result.status >= 200 && result.status < 300;
    return res.status(ok ? 200 : 400).render('pages/entel/index', {
      title: 'Entel', active: 'entel', filas: ok && Array.isArray(result.data) ? result.data : [],
      filtros, error: ok ? null : (result.data?.message || 'No se pudo consultar'), success: null
    });
  };
}
