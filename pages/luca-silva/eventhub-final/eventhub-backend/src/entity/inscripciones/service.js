const { transaccion } = require('../../shared/data');
const { pagina, entero } = require('../../shared/validation');
const { conflicto } = require('../../shared/errors');
const { calcularDetalle } = require('./pricing');
const { estadoInscripcion, validarCreacion, validarCambios, validarCancelacionPropia } = require('./validation');

function duplicado() {
    return conflicto('INSCRIPCION_DUPLICADA', 'El participante ya tiene una inscripción activa en este evento.');
}

function guardarDetalle(detalle) {
    return { ...detalle, materiales: JSON.stringify(detalle.materiales) };
}

class InscripcionesService {
    constructor(data, eventos, participantes) {
        this.data = data;
        this.eventos = eventos;
        this.participantes = participantes;
    }

    listar(query, accesoHash) {
        return this.data.listar(pagina(query, { estado: estadoInscripcion, eventoId: entero, participanteId: entero }), accesoHash);
    }

    obtener(id, accesoHash) {
        return accesoHash ? this.data.obtenerPropia(id, accesoHash) : this.data.buscar(id);
    }

    async crear(datos, esAdmin, accesoHash) {
        const entrada = validarCreacion(datos, esAdmin);
        try {
            return await transaccion(this.data.pool, async conexion => {
                const evento = await this.eventos.buscar(entrada.eventoId, conexion, true);
                if (evento.estado !== 'activo') throw conflicto('EVENTO_INACTIVO', 'El evento no admite inscripciones.');

                const detalle = calcularDetalle(evento, entrada.materialesIds, entrada.cupon);
                const participante = entrada.participante
                    ? await this.participantes.resolverPorCorreo(entrada.participante, conexion)
                    : await this.participantes.buscar(entrada.participanteId, conexion, true);

                if (entrada.participante && !participante.coincideIdentidad(entrada.participante)) {
                    throw conflicto('IDENTIDAD_EN_CONFLICTO', 'El correo ya está asociado a otro nombre o apellido.');
                }
                if (participante.estado !== 'activo') {
                    throw conflicto('PARTICIPANTE_INACTIVO', 'No es posible inscribir a este participante.');
                }
                if (await this.data.existeActiva(participante.id, evento.id, conexion)) throw duplicado();
                if (await this.eventos.contarActivas(evento.id, conexion) >= evento.capacidad) {
                    throw conflicto('SIN_CUPOS', 'El evento ya no tiene cupos disponibles.');
                }

                const id = await this.data.insertar({
                    participanteId: participante.id,
                    eventoId: evento.id,
                    accesoHash: accesoHash ?? null,
                    ...guardarDetalle(detalle)
                }, conexion);
                return this.data.buscar(id, conexion);
            });
        } catch (error) {
            if (error.code === 'ER_DUP_ENTRY') throw duplicado();
            throw error;
        }
    }

    async actualizar(id, datos, parcial, accesoHash) {
        const cambios = accesoHash ? validarCancelacionPropia(datos) : validarCambios(datos, parcial);
        const eventoId = await this.data.eventoDe(id, accesoHash);
        return transaccion(this.data.pool, async conexion => {
            const evento = await this.eventos.buscar(eventoId, conexion, true);
            const inscripcion = await this.data.bloquear(id, conexion);
            const estado = cambios.estado ?? inscripcion.estado;
            const extras = cambios.materialesIds ?? inscripcion.materialesIds();
            const cupon = cambios.cupon === undefined ? inscripcion.detallePago.cupon : cambios.cupon;
            const cambiaDetalle = inscripcion.cambiaDetalle(extras, cupon);

            if (inscripcion.estado === 'cancelada' && (estado !== 'cancelada' || cambiaDetalle)) {
                throw conflicto('INSCRIPCION_CANCELADA', 'La inscripción cancelada conserva su historial. Crea una nueva para reinscribirte.');
            }

            const actualizar = {};
            if (estado !== inscripcion.estado) {
                actualizar.estado = estado;
                actualizar.canceladaEn = new Date();
            }
            if (cambiaDetalle) {
                if (estado === 'cancelada') throw conflicto('HISTORIAL_PROTEGIDO', 'Cancela sin cambiar el desglose de la inscripción.');
                Object.assign(actualizar, guardarDetalle(calcularDetalle(evento, extras, cupon)));
            }
            return this.data.actualizar(id, actualizar, conexion);
        });
    }

    async eliminar(id) {
        const eventoId = await this.data.eventoDe(id);
        return transaccion(this.data.pool, async conexion => {
            await this.eventos.buscar(eventoId, conexion, true);
            await this.data.eliminar(id, conexion);
        });
    }
}

module.exports = InscripcionesService;
