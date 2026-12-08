export class DetalleService {
  constructor(http) {
    this.http = http;
  }

  listar(ventaId) {
    return this.http.request(
      `/detalles/${encodeURIComponent(ventaId)}`
    );
  }

  obtener(ventaId, productoId) {
    return this.http.request(
      `/detalles/${encodeURIComponent(ventaId)}/${encodeURIComponent(productoId)}`
    );
  }
}
