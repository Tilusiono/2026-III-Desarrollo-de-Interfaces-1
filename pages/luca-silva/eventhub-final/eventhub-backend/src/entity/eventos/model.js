class Evento {
    constructor(fila) {
        this.id = fila.id;
        this.nombre = fila.nombre;
        this.descripcion = fila.descripcion;
        this.categoria = fila.categoria;
        this.modalidad = fila.modalidad;
        this.fecha = fila.fecha;
        this.ubicacion = fila.ubicacion;
        this.detalleModalidad = fila.detalle_modalidad;
        this.precioBase = Number(fila.precio_base);
        this.materiales = fila.materiales;
        this.capacidad = fila.capacidad;
        this.estado = fila.estado;
        this.creadoEn = fila.creado_en;
    }
}

module.exports = Evento;
