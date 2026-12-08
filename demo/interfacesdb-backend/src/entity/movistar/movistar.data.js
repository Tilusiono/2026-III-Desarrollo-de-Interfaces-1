// Capa de datos: consultas MySQL parametrizadas.
class MovistarData {
  constructor(db) {
    this.db = db;
  }
  async listar() {
    const [filas] = await this.db.query(`SELECT i.ID_ITEM, i.NOMBRE, i.ACTIVO, e.*
    FROM OPERADOR_MOVISTAR e JOIN OPERADOR_ITEM i ON i.ID_ITEM=e.ID_ITEM ORDER BY e.ID_ITEM`);
    return filas;
  }
  async obtener(id) {
    const [
      [fila]
    ] = await this.db.execute(`SELECT i.NOMBRE, i.ACTIVO, e.*
    FROM OPERADOR_MOVISTAR e JOIN OPERADOR_ITEM i ON i.ID_ITEM=e.ID_ITEM WHERE e.ID_ITEM=?`, [id]);
    return fila || null;
  }
}

module.exports = MovistarData;
