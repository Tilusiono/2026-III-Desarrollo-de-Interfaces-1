// Capa de datos: consultas MySQL parametrizadas.
class DetalleData {
  constructor(db) { this.db = db; }
async listar(ventaId) {
  const [filas] = await this.db.execute(`SELECT d.*, p.NOM AS PRODUCTO
    FROM DETALLE_VENTA d JOIN PRODUCTO p ON p.PK_PRO=d.ID_PRO
    WHERE d.ID_VENTA=? ORDER BY d.ID_PRO`, [ventaId]);
  return filas;
}
async obtener(ventaId, productoId) {
  const [[fila]] = await this.db.execute('SELECT * FROM DETALLE_VENTA WHERE ID_VENTA=? AND ID_PRO=?', [ventaId,productoId]);
  return fila || null;
}
}

module.exports = DetalleData;
