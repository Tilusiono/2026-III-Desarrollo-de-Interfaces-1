// Capa de datos: consultas MySQL parametrizadas.
class UsuarioData {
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
    if (filtros.apellido !== undefined) {
      condiciones.push('APE LIKE ?');
      valores.push(`%${filtros.apellido}%`);
    }
    if (filtros.correo !== undefined) {
      condiciones.push('CORREO LIKE ?');
      valores.push(`%${filtros.correo}%`);
    }
    if (filtros.activo !== undefined) {
      condiciones.push('ACTIVO = ?');
      valores.push(filtros.activo === 'true' ? 1 : 0);
    }
    const where = condiciones.length ? ' WHERE ' + condiciones.join(' AND ') : '';
    const limite = Math.min(100, Math.max(1, Number(filtros.limite) || 20));
    const pagina = Math.max(1, Number(filtros.pagina) || 1);
    const [filas] = await this.db.query(`SELECT * FROM USUARIO${where} ORDER BY PK_COD_USU LIMIT ? OFFSET ?`, [...valores, limite, (pagina - 1) * limite]);
    return filas;
  }
  async obtener(id) {
    const [
      [fila]
    ] = await this.db.execute('SELECT * FROM USUARIO WHERE PK_COD_USU = ?', [id]);
    return fila || null;
  }
  async crear(data) {
    const [result] = await this.db.execute(
      'INSERT INTO USUARIO (NOM, APE, CORREO, FECHA_NACIMIENTO, ACTIVO) VALUES (?, ?, ?, ?, ?)',
      [data.NOM, data.APE, data.CORREO, (data.FECHA_NACIMIENTO ?? null), (data.ACTIVO ?? true)]
    );
    return result.insertId;
  }
  async actualizar(id, data) {
    const campos = ["NOM", "APE", "CORREO", "FECHA_NACIMIENTO", "ACTIVO"].filter(campo => data[campo] !== undefined);
    if (!campos.length) return false;
    const sql = `UPDATE USUARIO SET ${campos.map(c => `${c} = ?`).join(', ')} WHERE PK_COD_USU = ?`;
    const [result] = await this.db.execute(sql, [...campos.map(c => data[c]), id]);
    return result.affectedRows > 0;
  }
  async eliminar(id) {
    const [result] = await this.db.execute('DELETE FROM USUARIO WHERE PK_COD_USU = ?', [id]);
    return result.affectedRows > 0;
  }
}

module.exports = UsuarioData;
