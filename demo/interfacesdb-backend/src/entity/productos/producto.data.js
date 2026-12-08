// Capa de datos: consultas MySQL parametrizadas.
class ProductoData {
  constructor(db) {
    this.db = db;
  }
  async listar(filtros = {}) {
    const validBoolean = ['true', 'false'];
    if (filtros.activo !== undefined && !validBoolean.includes(filtros.activo)) {
      const error = new Error('activo debe ser true o false');
      error.status = 400;
      throw error;
    }
    for (const key of ['precioMin', 'precioMax', 'stockMin', 'stockMax', 'categoria', 'limite', 'pagina']) {
      if (filtros[key] !== undefined && (!Number.isFinite(Number(filtros[key])) || Number(filtros[key]) < 0)) {
        const error = new Error(`Filtro numérico inválido: ${key}`);
        error.status = 400;
        throw error;
      }
    }
    const condiciones = [];
    const valores = [];
    if (filtros.nombre !== undefined) {
      condiciones.push('NOM LIKE ?');
      valores.push(`%${filtros.nombre}%`);
    }
    if (filtros.categoria !== undefined) {
      condiciones.push('FK_CAT = ?');
      valores.push(Number(filtros.categoria));
    }
    if (filtros.activo !== undefined) {
      condiciones.push('ACTIVO = ?');
      valores.push(filtros.activo === 'true' ? 1 : 0);
    }
    if (filtros.precioMin !== undefined) {
      condiciones.push('PREC >= ?');
      valores.push(Number(filtros.precioMin));
    }
    if (filtros.precioMax !== undefined) {
      condiciones.push('PREC <= ?');
      valores.push(Number(filtros.precioMax));
    }
    if (filtros.stockMin !== undefined) {
      condiciones.push('STOCK >= ?');
      valores.push(Number(filtros.stockMin));
    }
    if (filtros.stockMax !== undefined) {
      condiciones.push('STOCK <= ?');
      valores.push(Number(filtros.stockMax));
    }
    const where = condiciones.length ? ' WHERE ' + condiciones.join(' AND ') : '';
    const limite = Math.min(100, Math.max(1, Number(filtros.limite) || 20));
    const pagina = Math.max(1, Number(filtros.pagina) || 1);
    const [filas] = await this.db.query(`SELECT * FROM PRODUCTO${where} ORDER BY PK_PRO LIMIT ? OFFSET ?`, [...valores, limite, (pagina - 1) * limite]);
    return filas;
  }
  async obtener(id) {
    const [
      [fila]
    ] = await this.db.execute('SELECT * FROM PRODUCTO WHERE PK_PRO = ?', [id]);
    return fila || null;
  }
  async crear(data) {
    const [result] = await this.db.execute(
      'INSERT INTO PRODUCTO (FK_CAT, NOM, PREC, DESCRIPCION, STOCK, PESO_KG, CALIFICACION, ACTIVO, FOTO_URL) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [data.FK_CAT, data.NOM, data.PREC, (data.DESCRIPCION ?? null), (data.STOCK ?? 0), (data.PESO_KG ?? null), (data.CALIFICACION ?? null), (data.ACTIVO ?? true), (data.FOTO_URL ?? null)]
    );
    return result.insertId;
  }
  async actualizar(id, data) {
    const campos = ["FK_CAT", "NOM", "PREC", "DESCRIPCION", "STOCK", "PESO_KG", "CALIFICACION", "ACTIVO", "FOTO_URL"].filter(campo => data[campo] !== undefined);
    if (!campos.length) return false;
    const sql = `UPDATE PRODUCTO SET ${campos.map(c => `${c} = ?`).join(', ')} WHERE PK_PRO = ?`;
    const [result] = await this.db.execute(sql, [...campos.map(c => data[c]), id]);
    return result.affectedRows > 0;
  }
  async eliminar(id) {
    const [result] = await this.db.execute('DELETE FROM PRODUCTO WHERE PK_PRO = ?', [id]);
    return result.affectedRows > 0;
  }
}

module.exports = ProductoData;
