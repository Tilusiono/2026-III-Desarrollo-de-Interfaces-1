class Inscripcion {
    constructor(fila) {
        this.id = fila.id;
        this.participanteId = fila.id_participante;
        this.eventoId = fila.id_evento;
        this.estado = fila.estado;
        this.creadaEn = fila.creada_en;
        this.canceladaEn = fila.cancelada_en;
        this.detallePago = {
            precioBase: Number(fila.precio_base),
            materiales: fila.materiales,
            totalMateriales: Number(fila.total_materiales),
            subtotal: Number(fila.subtotal),
            cupon: fila.cupon,
            descuento: Number(fila.descuento),
            total: Number(fila.total)
        };
        if (fila.evento_nombre !== undefined) {
            this.evento = { nombre: fila.evento_nombre, fecha: fila.evento_fecha };
            this.participante = { nombre: fila.nombre, apellido: fila.apellido, correo: fila.correo };
        }
    }

    materialesIds() {
        return this.detallePago.materiales.map(extra => extra.id);
    }

    cambiaDetalle(ids, cupon) {
        const actuales = this.materialesIds();
        return cupon !== this.detallePago.cupon ||
            ids.length !== actuales.length || ids.some(id => !actuales.includes(id));
    }
}

module.exports = Inscripcion;
