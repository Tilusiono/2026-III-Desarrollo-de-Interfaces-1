const Evento = require('./model');
const { Datos, textoLike } = require('../../shared/data');

class EventosData extends Datos {
    constructor(pool) {
        super(pool, 'eventos', {
            nombre: 'nombre',
            descripcion: 'descripcion',
            categoria: 'categoria',
            modalidad: 'modalidad',
            fecha: 'fecha',
            ubicacion: 'ubicacion',
            detalleModalidad: 'detalle_modalidad',
            precioBase: 'precio_base',
            materiales: 'materiales',
            capacidad: 'capacidad',
            estado: 'estado'
        }, Evento);
    }

    listar({ q, categoria, modalidad, estado, ...pagina }) {
        const filtros = [];
        const valores = [];
        if (q) {
            filtros.push("t.nombre LIKE ? ESCAPE '='");
            valores.push(textoLike(q));
        }
        if (categoria) {
            filtros.push('t.categoria = ?');
            valores.push(categoria);
        }
        if (modalidad) {
            filtros.push('t.modalidad = ?');
            valores.push(modalidad);
        }
        if (estado) {
            filtros.push('t.estado = ?');
            valores.push(estado);
        }
        return super.listar(pagina, filtros, valores, 't.fecha, t.id');
    }

    async contarActivas(id, conexion) {
        const [[fila]] = await conexion.execute(
            "SELECT COUNT(*) AS total FROM inscripciones WHERE id_evento = ? AND estado = 'activa'", [id]
        );
        return Number(fila.total);
    }
}

module.exports = EventosData;
