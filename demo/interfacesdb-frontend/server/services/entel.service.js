export class EntelService {
  constructor(http) { this.http = http; }
  listar(query = {}) { return this.http.request('/entel', { query }); }
  obtener(id) { return this.http.request(`/entel/${encodeURIComponent(id)}`); }
}
