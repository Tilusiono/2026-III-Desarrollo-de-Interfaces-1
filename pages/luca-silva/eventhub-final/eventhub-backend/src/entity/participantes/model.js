class Participante {
    constructor(fila) {
        this.id = fila.id;
        this.nombre = fila.nombre;
        this.apellido = fila.apellido;
        this.correo = fila.correo;
        this.telefono = fila.telefono;
        this.estado = fila.estado;
        this.creadoEn = fila.creado_en;
    }

    coincideIdentidad({ nombre, apellido }) {
        const normalizar = valor => valor.normalize('NFD')
            .replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toLowerCase();
        return normalizar(this.nombre) === normalizar(nombre) && normalizar(this.apellido) === normalizar(apellido);
    }
}

module.exports = Participante;
