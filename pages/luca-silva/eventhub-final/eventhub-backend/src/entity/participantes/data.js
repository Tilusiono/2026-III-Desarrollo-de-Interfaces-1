const Participante = require('./model');
const { Datos, textoLike } = require('../../shared/data');

class ParticipantesData extends Datos {
    constructor(pool) {
        super(pool, 'participantes', {
            nombre: 'nombre', apellido: 'apellido', correo: 'correo', telefono: 'telefono', estado: 'estado'
        }, Participante);
    }

    listar({ q, estado, ...pagina }) {
        const filtros = [];
        const valores = [];
        if (q) {
            filtros.push("(CONCAT(t.nombre, ' ', t.apellido) LIKE ? ESCAPE '=' OR t.correo LIKE ? ESCAPE '=')");
            valores.push(textoLike(q), textoLike(q));
        }
        if (estado) {
            filtros.push('t.estado = ?');
            valores.push(estado);
        }
        return super.listar(pagina, filtros, valores);
    }

    async resolverPorCorreo(participante, conexion) {
        await conexion.execute(
            'INSERT INTO participantes (nombre, apellido, correo, telefono) VALUES (?, ?, ?, ?) ' +
            'ON DUPLICATE KEY UPDATE id = participantes.id',
            [participante.nombre, participante.apellido, participante.correo, participante.telefono ?? null]
        );
        const [[fila]] = await conexion.execute('SELECT * FROM participantes WHERE correo = ? FOR UPDATE', [participante.correo]);
        return new Participante(fila);
    }
}

module.exports = ParticipantesData;
