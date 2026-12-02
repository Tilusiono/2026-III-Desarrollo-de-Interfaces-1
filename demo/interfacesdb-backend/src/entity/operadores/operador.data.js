// Capa de datos: consultas MySQL parametrizadas.
class OperadorData {
  constructor(db) { this.db = db; }
  async listar(filtros = {}) {
    const validBoolean = ['true', 'false'];
    if (filtros.activo !== undefined && !validBoolean.includes(filtros.activo)) {
      const error = new Error('activo debe ser true o false'); error.status = 400; throw error;
    }
    for (const key of ['precioMin', 'precioMax', 'stockMin', 'stockMax', 'categoria', 'limite', 'pagina']) {
      if (filtros[key] !== undefined && (!Number.isFinite(Number(filtros[key])) || Number(filtros[key]) < 0)) {
        const error = new Error(`Filtro numérico inválido: ${key}`); error.status = 400; throw error;
      }
    }
    const condiciones = [];
    const valores = [];
    if (filtros.nombre !== undefined) { condiciones.push('NOMBRE LIKE ?'); valores.push(`%${filtros.nombre}%`); }
    if (filtros.codigo !== undefined) { condiciones.push('CODIGO = ?'); valores.push(filtros.codigo); }
    if (filtros.activo !== undefined) { condiciones.push('ACTIVO = ?'); valores.push(filtros.activo === 'true' ? 1 : 0); }
    const where = condiciones.length ? ' WHERE ' + condiciones.join(' AND ') : '';
    const limite = Math.min(100, Math.max(1, Number(filtros.limite) || 20));
    const pagina = Math.max(1, Number(filtros.pagina) || 1);
    const [filas] = await this.db.query(`SELECT * FROM OPERADOR${where} ORDER BY ID_OPERADOR LIMIT ? OFFSET ?`, [...valores, limite, (pagina - 1) * limite]);
    return filas;
  }
  async obtener(id) {
    const [[fila]] = await this.db.execute('SELECT * FROM OPERADOR WHERE ID_OPERADOR = ?', [id]);
    return fila || null;
  }
  async crear(data) {
    const [result] = await this.db.execute(
      'INSERT INTO OPERADOR (CODIGO, NOMBRE, ACTIVO) VALUES (?, ?, ?)',
      [data.CODIGO, data.NOMBRE, (data.ACTIVO ?? true)]
    );
    return result.insertId;
  }
  async actualizar(id, data) {
    const campos = ["NOMBRE", "ACTIVO"].filter(campo => data[campo] !== undefined);
    if (!campos.length) return false;
    const sql = `UPDATE OPERADOR SET ${campos.map(c => `${c} = ?`).join(', ')} WHERE ID_OPERADOR = ?`;
    const [result] = await this.db.execute(sql, [...campos.map(c => data[c]), id]);
    return result.affectedRows > 0;
  }
  async eliminar(id) {
    const [result] = await this.db.execute('DELETE FROM OPERADOR WHERE ID_OPERADOR = ?', [id]);
    return result.affectedRows > 0;
  }
}

module.exports = OperadorData;
