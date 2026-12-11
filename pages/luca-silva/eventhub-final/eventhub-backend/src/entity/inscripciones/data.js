const Inscripcion = require('./model');
const { Datos } = require('../../shared/data');
const { noEncontrado } = require('../../shared/errors');

class InscripcionesData extends Datos {
    constructor(pool) {
        super(pool, 'inscripciones', {
            participanteId: 'id_participante',
            eventoId: 'id_evento',
            precioBase: 'precio_base',
            materiales: 'materiales',
            totalMateriales: 'total_materiales',
            subtotal: 'subtotal',
            cupon: 'cupon',
            descuento: 'descuento',
            total: 'total',
            estado: 'estado',
            accesoHash: 'acceso_hash',
            canceladaEn: 'cancelada_en'
        }, Inscripcion, [
            'SELECT t.*, p.nombre, p.apellido, p.correo, e.nombre AS evento_nombre, e.fecha AS evento_fecha',
            'FROM inscripciones t',
            'JOIN participantes p ON p.id = t.id_participante',
            'JOIN eventos e ON e.id = t.id_evento'
        ].join(' '));
    }

    listar({ estado, eventoId, participanteId, ...pagina }, accesoHash) {
        const filtros = [];
        const valores = [];
        for (const [columna, dato] of [
            ['estado', estado], ['id_evento', eventoId], ['id_participante', participanteId], ['acceso_hash', accesoHash]
        ]) {
            if (dato === undefined) continue;
            filtros.push('t.' + columna + ' = ?');
            valores.push(dato);
        }
        return super.listar(pagina, filtros, valores, 't.id DESC');
    }

    async obtenerPropia(id, accesoHash) {
        const [[fila]] = await this.pool.execute(this.seleccion + ' WHERE t.id = ? AND t.acceso_hash = ?', [id, accesoHash]);
        if (!fila) throw noEncontrado();
        return new Inscripcion(fila);
    }

    async eventoDe(id, accesoHash) {
        const filtro = accesoHash ? ' AND acceso_hash = ?' : '';
        const [[fila]] = await this.pool.execute(
            'SELECT id_evento FROM inscripciones WHERE id = ?' + filtro,
            accesoHash ? [id, accesoHash] : [id]
        );
        if (!fila) throw noEncontrado();
        return fila.id_evento;
    }

    async bloquear(id, conexion) {
        const [[fila]] = await conexion.execute('SELECT * FROM inscripciones WHERE id = ? FOR UPDATE', [id]);
        if (!fila) throw noEncontrado();
        return new Inscripcion(fila);
    }

    async existeActiva(participanteId, eventoId, conexion) {
        const [[fila]] = await conexion.execute(
            'SELECT id FROM inscripciones WHERE id_participante = ? AND id_evento = ? AND activa = 1',
            [participanteId, eventoId]
        );
        return Boolean(fila);
    }
}

module.exports = InscripcionesData;
