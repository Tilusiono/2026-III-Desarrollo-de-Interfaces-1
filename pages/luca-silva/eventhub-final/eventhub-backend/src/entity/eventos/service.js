const { pagina, texto } = require('../../shared/validation');
const { noEncontrado, conflicto } = require('../../shared/errors');
const { transaccion } = require('../../shared/data');
const { validarEvento, estadoEvento, categoriaEvento, modalidadEvento } = require('./validation');

class EventosService {
    constructor(data) {
        this.data = data;
    }

    listar(query, esAdmin) {
        const filtros = pagina(query, {
            q: (valor, campo) => texto(valor, campo, 100),
            categoria: categoriaEvento, modalidad: modalidadEvento, estado: estadoEvento
        });
        if (!esAdmin) filtros.estado = 'activo';
        return this.data.listar(filtros);
    }

    async obtener(id, esAdmin) {
        const evento = await this.data.buscar(id);
        if (!esAdmin && evento.estado !== 'activo') throw noEncontrado();
        return evento;
    }

    async crear(datos) {
        const id = await this.data.insertar(validarEvento(datos, 'post'));
        return this.data.buscar(id);
    }

    actualizar(id, datos, parcial) {
        const cambios = validarEvento(datos, parcial ? 'patch' : 'put');
        return transaccion(this.data.pool, async conexion => {
            await this.data.buscar(id, conexion, true);
            if (cambios.capacidad !== undefined && cambios.capacidad < await this.data.contarActivas(id, conexion)) {
                throw conflicto('CAPACIDAD_INSUFICIENTE', 'La capacidad no puede ser menor que las inscripciones activas.');
            }
            return this.data.actualizar(id, cambios, conexion);
        });
    }

    eliminar(id) {
        return this.data.eliminar(id);
    }
}

module.exports = EventosService;
