const { noEncontrado } = require('./errors');

async function transaccion(pool, ejecutar) {
    const conexion = await pool.getConnection();
    try {
        await conexion.beginTransaction();
        const resultado = await ejecutar(conexion);
        await conexion.commit();
        return resultado;
    } catch (error) {
        try {
            await conexion.rollback();
        } catch {
            conexion.destroy();
        }
        throw error;
    } finally {
        conexion.release();
    }
}

function textoLike(texto) {
    return '%' + texto.replace(/[=%_]/g, caracter => '=' + caracter) + '%';
}

class Datos {
    constructor(pool, tabla, columnas, modelo, seleccion) {
        this.pool = pool;
        this.tabla = tabla;
        this.columnas = columnas;
        this.Modelo = modelo;
        this.seleccion = seleccion || 'SELECT t.* FROM ' + tabla + ' t';
    }

    async listar({ pagina, limite }, filtros, parametros, orden = 't.id', db = this.pool) {
        const where = filtros.length ? ' WHERE ' + filtros.join(' AND ') : '';
        const [filas] = await db.execute(
            this.seleccion + where + ' ORDER BY ' + orden + ' LIMIT ? OFFSET ?',
            [...parametros, limite, (pagina - 1) * limite]
        );
        const [[{ total }]] = await db.execute(
            'SELECT COUNT(*) AS total FROM ' + this.tabla + ' t' + where,
            parametros
        );
        return { data: filas.map(fila => new this.Modelo(fila)), meta: { pagina, limite, total: Number(total) } };
    }

    async buscar(id, db = this.pool, bloquear = false) {
        const [[fila]] = await db.execute(
            this.seleccion + ' WHERE t.id = ?' + (bloquear ? ' FOR UPDATE' : ''),
            [id]
        );
        if (!fila) throw noEncontrado();
        return new this.Modelo(fila);
    }

    async insertar(datos, db = this.pool) {
        const claves = Object.keys(datos);
        const nombres = claves.map(clave => this.columnas[clave]);
        const [resultado] = await db.execute(
            'INSERT INTO ' + this.tabla + ' (' + nombres.join(', ') + ') VALUES (' + claves.map(() => '?').join(', ') + ')',
            Object.values(datos)
        );
        return resultado.insertId;
    }

    async actualizar(id, datos, db = this.pool) {
        const cambios = Object.keys(datos).map(clave => this.columnas[clave] + ' = ?');
        if (cambios.length === 0) return this.buscar(id, db);
        await db.execute(
            'UPDATE ' + this.tabla + ' SET ' + cambios.join(', ') + ' WHERE id = ?',
            [...Object.values(datos), id]
        );
        return this.buscar(id, db);
    }

    async eliminar(id, db = this.pool) {
        const [resultado] = await db.execute('DELETE FROM ' + this.tabla + ' WHERE id = ?', [id]);
        if (!resultado.affectedRows) throw noEncontrado();
    }
}

module.exports = { Datos, transaccion, textoLike };
