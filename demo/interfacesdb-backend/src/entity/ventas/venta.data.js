// Capa de datos: consultas MySQL parametrizadas.
class VentaData {
  constructor(db) {
    this.db = db;
  }

  async all(filtros = {}) {
    const where = [];
    const values = [];
    const choices = {
      cliente: 'v.FK_COD_CLIENTE',
      cajero: 'v.FK_COD_CAJERO',
      operador: 'v.ID_OPERADOR',
      estado: 'v.ESTADO',
    };
    for (const [clave, columna] of Object.entries(choices)) {
      if (filtros[clave] !== undefined) {
        where.push(`${columna} = ?`);
        values.push(filtros[clave]);
      }
    }
    if (filtros.desde) {
      where.push('v.FECHA >= ?');
      values.push(filtros.desde);
    }
    if (filtros.hasta) {
      where.push('v.FECHA <= ?');
      values.push(filtros.hasta);
    }
    const condicion = where.length ? 'WHERE ' + where.join(' AND ') : '';
    const limite = Math.min(100, Math.max(1, Number(filtros.limite) || 20));
    const pagina = Math.max(1, Number(filtros.pagina) || 1);
    const [rows] = await this.db.query(`SELECT v.*, CONCAT(c.NOM,' ',c.APE) CLIENTE,
      CONCAT(k.NOM,' ',k.APE) CAJERO, o.NOMBRE OPERADOR_NOMBRE, i.NOMBRE ITEM_NOMBRE
      FROM VENTA v JOIN USUARIO c ON c.PK_COD_USU=v.FK_COD_CLIENTE
      JOIN USUARIO k ON k.PK_COD_USU=v.FK_COD_CAJERO
      LEFT JOIN OPERADOR o ON o.ID_OPERADOR=v.ID_OPERADOR
      LEFT JOIN OPERADOR_ITEM i ON i.ID_ITEM=v.ID_ITEM_OPERADOR
      ${condicion} ORDER BY v.PK_ID_VENTA DESC LIMIT ? OFFSET ?`,
      [...values, limite, (pagina - 1) * limite]);
    return rows;
  }
  async byId(id) {
    const [
      [venta]
    ] = await this.db.execute('SELECT * FROM VENTA WHERE PK_ID_VENTA=?', [id]);
    if (!venta) return null;
    const [detalles] = await this.db.execute(`SELECT d.*, p.NOM PRODUCTO FROM DETALLE_VENTA d
      JOIN PRODUCTO p ON p.PK_PRO=d.ID_PRO WHERE d.ID_VENTA=? ORDER BY d.ID_PRO`, [id]);
    return {
      ...venta,
      detalles
    };
  }
  async lockSale(conn, id) {
    const [
      [row]
    ] = await conn.execute('SELECT * FROM VENTA WHERE PK_ID_VENTA=? FOR UPDATE', [id]);
    return row;
  }
  async lockProduct(conn, id) {
    const [
      [row]
    ] = await conn.execute('SELECT PK_PRO,PREC,STOCK,ACTIVO FROM PRODUCTO WHERE PK_PRO=? FOR UPDATE', [id]);
    return row;
  }
  async activeUsers(conn, ids) {
    const [rows] = await conn.execute('SELECT PK_COD_USU FROM USUARIO WHERE PK_COD_USU IN (?,?) AND ACTIVO=1', ids);
    return new Set(rows.map(r => r.PK_COD_USU));
  }
  async insert(conn, body, totals, cargo) {
    const [row] = await conn.execute(`INSERT INTO VENTA
      (FK_COD_CLIENTE,FK_COD_CAJERO,FECHA,HORA,SUBTOTAL,DESCUENTO,CARGO_OPERADOR,TASA_IMPUESTO,IMPUESTO,TOTAL,ESTADO,OBSERVACION,ID_OPERADOR,ID_ITEM_OPERADOR)
      VALUES (?,?,CURDATE(),CURTIME(),?,?,?,?,?,?,'REGISTRADA',?,?,?)`,
      [body.FK_COD_CLIENTE, body.FK_COD_CAJERO, totals.subtotal, totals.discount, cargo, body.TASA_IMPUESTO, totals.tax, totals.total, body.OBSERVACION ?? null, body.ID_OPERADOR ?? null, body.ID_ITEM_OPERADOR ?? null]);
    return row.insertId;
  }
  async insertLine(conn, saleId, line) {
    await conn.execute('INSERT INTO DETALLE_VENTA (ID_VENTA,ID_PRO,CANTIDAD,PRECIO,DESCUENTO,IMPORTE,OBSERVACION) VALUES (?,?,?,?,?,?,?)',
      [saleId, line.id, line.quantity, line.price, line.discount, line.amount, line.note]);
    await conn.execute('UPDATE PRODUCTO SET STOCK=STOCK-? WHERE PK_PRO=?', [line.quantity, line.id]);
  }
  async cancel(conn, id) {
    const [lines] = await conn.execute('SELECT ID_PRO,CANTIDAD FROM DETALLE_VENTA WHERE ID_VENTA=? ORDER BY ID_PRO', [id]);
    for (const line of lines) await conn.execute('UPDATE PRODUCTO SET STOCK=STOCK+? WHERE PK_PRO=?', [line.CANTIDAD, line.ID_PRO]);
    await conn.execute("UPDATE VENTA SET ESTADO='ANULADA' WHERE PK_ID_VENTA=?", [id]);
  }
}

module.exports = VentaData;
