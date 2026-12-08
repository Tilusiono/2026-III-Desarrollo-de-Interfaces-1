export class VentaService {
  constructor(http) {
    this.http = http;
  }

  listar(query = {}) {
    return this.http.request('/ventas', { query });
  }

  obtener(id) {
    return this.http.request(`/ventas/${encodeURIComponent(id)}`);
  }

  crear(data) {
    return this.http.request('/ventas', {
      method: 'POST',
      body: data
    });
  }

  anular(id) {
    return this.http.request(
      `/ventas/${encodeURIComponent(id)}/anular`,
      { method: 'PATCH' }
    );
  }
}
