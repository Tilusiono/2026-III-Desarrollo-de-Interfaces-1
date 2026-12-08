export class PlanService {
  constructor(http) {
    this.http = http;
  }

  listar(query = {}) {
    return this.http.request('/planes', { query });
  }

  obtener(id) {
    return this.http.request(`/planes/${encodeURIComponent(id)}`);
  }

  crear(data) {
    return this.http.request('/planes', {
      method: 'POST',
      body: data
    });
  }

  cambiarEstado(id, ACTIVO) {
    return this.http.request(
      `/planes/${encodeURIComponent(id)}/estado`,
      { method: 'PATCH', body: { ACTIVO } }
    );
  }

  async listarConEspecializacion(query = {}) {
    const [base, movistar, claro, entel, bitel] = await Promise.all([
      this.listar(query),
      this.http.request('/movistar'),
      this.http.request('/claro'),
      this.http.request('/entel'),
      this.http.request('/bitel')
    ]);

    if (base.status < 200 || base.status >= 300) return base;
    for (const result of [movistar, claro, entel, bitel]) {
      if (result.status < 200 || result.status >= 300) return result;
      if (!Array.isArray(result.data)) return { status: 502, data: { message: 'Respuesta de especialización inválida' } };
    }

    const rows = [
      ...(movistar.status >= 200 && movistar.status < 300 ? movistar.data : []),
      ...(claro.status >= 200 && claro.status < 300 ? claro.data : []),
      ...(entel.status >= 200 && entel.status < 300 ? entel.data : []),
      ...(bitel.status >= 200 && bitel.status < 300 ? bitel.data : [])
    ];

    const byId = new Map(rows.map(row => [Number(row.ID_ITEM), row]));

    return {
      ...base,
      data: (Array.isArray(base.data) ? base.data : []).map(item => ({
        ...item,
        especializacion: byId.get(Number(item.ID_ITEM)) || null
      }))
    };
  }
}
