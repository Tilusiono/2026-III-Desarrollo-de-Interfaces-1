export class ClaroService {
  constructor(http) { this.http = http; }
  listar(query = {}) { return this.http.request('/claro', { query }); }
  obtener(id) { return this.http.request(`/claro/${encodeURIComponent(id)}`); }
}
