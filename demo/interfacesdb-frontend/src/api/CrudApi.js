// src/api/CrudApi.js
import { request, ApiError } from './http.js';

export class CrudApi {
  constructor(recurso) {
    this.ruta = `/${recurso}`;
  }

  listar(filtros = {}, signal) { return request(this.ruta, { query: filtros, signal }); }      // GET /recurso?…
  obtener(id, signal) { return request(`${this.ruta}/${id}`, { signal }); }                     // GET /recurso/:id
  crear(datos) { return request(this.ruta, { method: 'POST', body: datos }); }                  // POST (201)
  reemplazar(id, datos) { return request(`${this.ruta}/${id}`, { method: 'PUT', body: datos }); }   // PUT (todos los campos)
  actualizar(id, datos) { return request(`${this.ruta}/${id}`, { method: 'PATCH', body: datos }); } // PATCH (algunos campos)
  eliminar(id) { return request(`${this.ruta}/${id}`, { method: 'DELETE' }); }                  // DELETE (204)

  /**
   * Control de concurrencia OPTIMISTA (lado cliente):
   * antes de guardar, comprueba que nadie haya cambiado el registro desde que lo abriste.
   * Limitación: entre el GET y el PUT pasan unos milisegundos (no es atómico).
   * La solución completa necesita al backend (ETag/If-Match): ver 08-mejoras-backend.md.
   */
  async reemplazarSiNoCambio(id, original, datos) {
    const actual = await this.obtener(id);
    if (JSON.stringify(actual) !== JSON.stringify(original)) {
      const conflicto = new ApiError(409, { error: 'Otro usuario modificó este registro. Se recargaron los datos; revisa y vuelve a guardar.' });
      conflicto.concurrencia = true; // distingue este 409 del 409 "registro duplicado" del backend
      throw conflicto;
    }
    return this.reemplazar(id, datos);
  }
}
