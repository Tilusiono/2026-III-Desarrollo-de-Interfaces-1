class RecursoApi {
    constructor(solicitar, recurso) {
        this.solicitar = solicitar;
        this.recurso = recurso;
    }

    listar(filtros, opciones) {
        return this.solicitar(this.recurso, { ...opciones, filtros });
    }

    async obtener(id, opciones) {
        return (await this.solicitar(this.recurso + '/' + id, opciones)).data;
    }

    crear(datos, opciones) {
        return this.solicitar(this.recurso, { ...opciones, metodo: 'POST', datos });
    }

    reemplazar(id, datos, opciones) {
        return this.solicitar(this.recurso + '/' + id, { ...opciones, metodo: 'PUT', datos });
    }

    actualizar(id, datos, opciones) {
        return this.solicitar(this.recurso + '/' + id, { ...opciones, metodo: 'PATCH', datos });
    }

    eliminar(id, opciones) {
        return this.solicitar(this.recurso + '/' + id, { ...opciones, metodo: 'DELETE' });
    }
}

export function crearApi(solicitar) {
    return Object.fromEntries(['participantes', 'eventos', 'inscripciones']
        .map(nombre => [nombre, new RecursoApi(solicitar, nombre)]));
}
