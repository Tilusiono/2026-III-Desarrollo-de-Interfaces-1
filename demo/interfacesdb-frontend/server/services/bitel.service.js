export class BitelService {
  constructor(http) { this.http = http; }
  listar(query = {}) { return this.http.request('/bitel', { query }); }
  obtener(id) { return this.http.request(`/bitel/${encodeURIComponent(id)}`); }
}
