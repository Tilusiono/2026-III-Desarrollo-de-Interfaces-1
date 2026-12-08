export class CrudService {
  constructor(http, resource) {
    this.http = http;
    this.resource = `/${resource.replace(/^\/+|\/+$/g, '')}`;
  }

  listar(query = {}) { return this.http.request(this.resource, { query }); }
  obtener(id) { return this.http.request(`${this.resource}/${encodeURIComponent(id)}`); }
  crear(data) { return this.http.request(this.resource, { method: 'POST', body: data }); }
  reemplazar(id, data) { return this.http.request(`${this.resource}/${encodeURIComponent(id)}`, { method: 'PUT', body: data }); }
  actualizar(id, data) { return this.http.request(`${this.resource}/${encodeURIComponent(id)}`, { method: 'PATCH', body: data }); }
  eliminar(id) { return this.http.request(`${this.resource}/${encodeURIComponent(id)}`, { method: 'DELETE' }); }
}
