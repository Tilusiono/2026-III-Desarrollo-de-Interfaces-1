export class MovistarService {
  constructor(http) { this.http = http; }
  listar(query = {}) { return this.http.request('/movistar', { query }); }
  obtener(id) { return this.http.request(`/movistar/${encodeURIComponent(id)}`); }
}
