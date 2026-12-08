// Capa de datos: consultas MySQL parametrizadas.
class PlanData {
  constructor(db) {
    this.db = db;
  }
  async listar() {
    const [rows] = await this.db.query(`SELECT i.*, o.NOMBRE AS OPERADOR
    FROM OPERADOR_ITEM i JOIN OPERADOR o ON o.ID_OPERADOR=i.ID_OPERADOR ORDER BY i.ID_ITEM`);
    return rows;
  }
  async obtener(id) {
    const [
      [row]
    ] = await this.db.execute(`SELECT i.*, o.NOMBRE AS OPERADOR
    FROM OPERADOR_ITEM i JOIN OPERADOR o ON o.ID_OPERADOR=i.ID_OPERADOR WHERE i.ID_ITEM=?`, [id]);
    return row || null;
  }
  async operador(conn, id) {
    const [
      [row]
    ] = await conn.execute('SELECT * FROM OPERADOR WHERE ID_OPERADOR=? AND ACTIVO=1', [id]);
    return row || null;
  }
  async crear(conn, data, codigo) {
    const [item] = await conn.execute(`INSERT INTO OPERADOR_ITEM
    (ID_OPERADOR,CODIGO_OPERADOR,NOMBRE) VALUES (?,?,?)`, [data.ID_OPERADOR, codigo, data.NOMBRE]);
    const id = item.insertId;
    if (codigo === 'movistar') await conn.execute('INSERT INTO OPERADOR_MOVISTAR (ID_ITEM,PLAN,DESCUENTO_FIJO) VALUES (?,?,?)', [id, data.PLAN, data.DESCUENTO_FIJO]);
    if (codigo === 'claro') await conn.execute('INSERT INTO OPERADOR_CLARO (ID_ITEM,PAQUETE,PORCENTAJE_DESCUENTO) VALUES (?,?,?)', [id, data.PAQUETE, data.PORCENTAJE_DESCUENTO]);
    if (codigo === 'entel') await conn.execute('INSERT INTO OPERADOR_ENTEL (ID_ITEM,MESES_GARANTIA,COSTO_GARANTIA) VALUES (?,?,?)', [id, data.MESES_GARANTIA, data.COSTO_GARANTIA]);
    if (codigo === 'bitel') await conn.execute('INSERT INTO OPERADOR_BITEL (ID_ITEM,GB_BONO,COSTO_ACTIVACION) VALUES (?,?,?)', [id, data.GB_BONO, data.COSTO_ACTIVACION]);
    return id;
  }
  async activar(id, estado) {
    const [result] = await this.db.execute('UPDATE OPERADOR_ITEM SET ACTIVO=? WHERE ID_ITEM=?', [estado, id]);
    return result.affectedRows > 0;
  }
}

module.exports = PlanData;
