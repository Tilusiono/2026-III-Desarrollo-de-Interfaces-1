import { cancelarInscripcion, obtenerMisInscripciones } from './api.js';
import { inscripcionesVacias, tarjetaInscripcion } from './render.js';

export class MisInscripciones {
    constructor(dialogo) {
        this.dialogo = dialogo;
        this.lista = document.getElementById('contenedorInscripciones');
        this.estado = document.getElementById('estadoMisInscripciones');
        this.actualizar = document.getElementById('actualizarInscripciones');
        this.registros = [];
        this.cancelando = new Set();
        this.actualizar.addEventListener('click', () => this.cargar());
        this.lista.addEventListener('click', evento => {
            const boton = evento.target.closest('[data-cancelar-inscripcion]');
            if (boton) void this.cancelar(Number(boton.dataset.cancelarInscripcion), boton);
        });
    }

    estadoLista(mensaje, tipo = 'muted') {
        this.estado.className = 'text-' + tipo;
        this.estado.textContent = mensaje;
    }

    mostrar() {
        this.lista.className = this.registros.length ? 'row g-3' : '';
        this.lista.replaceChildren(...(this.registros.length ? this.registros.map(registro => {
            const tarjeta = tarjetaInscripcion(registro);
            if (this.cancelando.has(registro.id)) tarjeta.querySelector('button')?.setAttribute('disabled', '');
            return tarjeta;
        }) : [inscripcionesVacias()]));
    }

    async cargar() {
        this.consulta?.abort();
        const control = new AbortController();
        this.consulta = control;
        this.actualizar.disabled = true;
        this.lista.setAttribute('aria-busy', 'true');
        this.estadoLista('Cargando tus inscripciones…');
        try {
            const datos = await obtenerMisInscripciones(control.signal);
            if (control.signal.aborted) return;
            this.registros = datos;
            this.mostrar();
            this.estadoLista(datos.length ? (datos.length === 1 ? '1 inscripción en esta sesión.' : datos.length + ' inscripciones en esta sesión.') : '');
        } catch (error) {
            if (control.signal.aborted) return;
            if (error.status === 401) {
                this.registros = [];
                this.mostrar();
                this.estadoLista('');
            } else {
                this.estadoLista('No se pudieron cargar tus inscripciones. ' + error.message, 'danger');
            }
        } finally {
            if (this.consulta === control) this.finalizarConsulta();
        }
    }

    finalizarConsulta() {
        this.consulta?.abort();
        this.consulta = null;
        this.actualizar.disabled = false;
        this.lista.setAttribute('aria-busy', 'false');
    }

    agregar(registro) {
        this.registros = [registro, ...this.registros.filter(anterior => anterior.id !== registro.id)];
        this.mostrar();
        void this.cargar();
    }

    async cancelar(id, boton) {
        const registro = this.registros.find(item => item.id === id);
        if (registro?.estado !== 'activa' || this.cancelando.has(id)) return;
        const confirmada = await this.dialogo.confirmar({
            titulo: 'Cancelar inscripción',
            texto: '¿Cancelar la inscripción en ' + registro.evento.nombre + '? El historial quedará disponible.',
            etiqueta: 'Cancelar inscripción',
            peligro: true
        });
        if (!confirmada) return;

        this.cancelando.add(id);
        boton.disabled = true;
        this.dialogo.cerrar();
        this.estadoLista('Cancelando inscripción…');
        try {
            const cancelada = await cancelarInscripcion(id);
            this.finalizarConsulta();
            this.registros = this.registros.map(item => item.id === id ? cancelada : item);
            this.mostrar();
            this.estadoLista('Inscripción cancelada. Puedes volver a inscribirte si quedan cupos.', 'success');
            const tarjeta = this.lista.querySelector('[data-inscripcion-id="' + id + '"]');
            if (tarjeta) {
                tarjeta.tabIndex = -1;
                tarjeta.focus({ preventScroll: true });
            }
        } catch (error) {
            this.finalizarConsulta();
            if (error.status === 401) {
                this.registros = [];
                this.mostrar();
            }
            this.estadoLista('No se pudo cancelar. ' + error.message, 'danger');
            const actual = this.lista.querySelector('[data-cancelar-inscripcion="' + id + '"]');
            if (actual) {
                actual.disabled = false;
                actual.focus({ preventScroll: true });
            }
        } finally {
            this.cancelando.delete(id);
            const actual = this.lista.querySelector('[data-cancelar-inscripcion="' + id + '"]');
            if (actual) actual.disabled = false;
        }
    }
}
