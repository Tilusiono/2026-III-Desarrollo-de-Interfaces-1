import { nodo, soles } from '../shared/dom.js';
import { CUPON_EVENTHUB, estimarImportes } from '../shared/precios.js';
import { invalido, validarIdentidad } from '../shared/validacion.js';
import { registrarInscripcion } from './api.js';

export class FormularioInscripcion {
    constructor(alRegistrar) {
        const porId = id => document.getElementById(id);
        this.alRegistrar = alRegistrar;
        this.eventos = new Map();
        this.form = porId('formInscripcion');
        this.selector = porId('eventoSeleccionado');
        this.bloqueExtras = porId('bloqueExtras');
        this.extras = porId('listaExtrasFormulario');
        this.cupon = porId('cuponDescuento');
        this.mensajeCupon = porId('mensajeCupon');
        this.aceptar = porId('aceptarCondiciones');
        this.base = porId('baseInscripcion');
        this.subtotal = porId('subtotalInscripcion');
        this.descuento = porId('descuentoInscripcion');
        this.total = porId('totalInscripcion');
        this.mensaje = porId('mensajeInscripcion');
        this.enviar = porId('btnRegistrar');
        this.cuponAplicado = null;
        this.prepararEventos(porId('btnAplicarCupon'));
    }

    prepararEventos(aplicar) {
        this.selector.addEventListener('change', () => this.cambiarEvento());
        this.extras.addEventListener('change', () => this.actualizarPrecios());
        aplicar.addEventListener('click', () => this.aplicarCupon());
        this.cupon.addEventListener('keydown', evento => {
            if (evento.key === 'Enter') {
                evento.preventDefault();
                this.aplicarCupon();
            }
        });
        this.cupon.addEventListener('input', () => {
            this.cuponAplicado = null;
            this.avisoCupon('');
            this.actualizarPrecios();
        });
        this.form.addEventListener('input', evento => evento.target.removeAttribute('aria-invalid'));
        this.form.addEventListener('reset', evento => {
            if (this.enviando) {
                evento.preventDefault();
                return;
            }
            this.selector.value = '';
            this.cambiarEvento();
            this.aviso('');
        });
        this.form.addEventListener('submit', evento => {
            evento.preventDefault();
            void this.registrar();
        });
    }

    cargarEventos(eventos) {
        if (this.enviando) {
            this.eventosPendientes = eventos;
            return;
        }
        const anterior = this.selector.value;
        const seleccionados = this.materialesSeleccionados();
        this.eventos = new Map(eventos.map(evento => [evento.id, evento]));
        this.selector.replaceChildren(nodo('option', { value: '', disabled: true, selected: true }, 'Selecciona una opción'),
            ...eventos.map(evento => nodo('option', { value: evento.id }, evento.nombre)));
        this.selector.disabled = eventos.length === 0;
        this.enviar.disabled = eventos.length === 0;
        if (anterior && this.eventos.has(Number(anterior))) {
            this.selector.value = anterior;
            this.mostrarExtras(seleccionados);
            const vigentes = this.materialesSeleccionados();
            if ([...seleccionados].some(id => !vigentes.has(id))) {
                this.aviso('El catálogo cambió. Revisa los materiales disponibles.', 'warning');
            }
        } else {
            this.cambiarEvento();
            if (anterior) this.aviso('El evento que elegiste ya no está disponible. Selecciona otro para continuar.', 'warning');
        }
    }

    elegir(eventoId) {
        if (this.enviando || !this.eventos.has(eventoId)) return;
        if (this.selector.value !== String(eventoId)) {
            this.selector.value = String(eventoId);
            this.cambiarEvento();
            this.aviso('');
        }
        this.selector.focus({ preventScroll: true });
    }

    get evento() {
        return this.eventos.get(Number(this.selector.value));
    }

    cambiarEvento() {
        this.cuponAplicado = null;
        this.cupon.value = '';
        this.avisoCupon('');
        this.mostrarExtras(new Set());
    }

    materialesSeleccionados() {
        return new Set([...this.extras.querySelectorAll('input:checked')].map(casilla => casilla.value));
    }

    mostrarExtras(seleccionados) {
        const evento = this.evento;
        const materiales = evento?.materiales ?? [];
        this.bloqueExtras.hidden = !evento;
        const filas = materiales.map(material => {
            const id = 'extra-' + material.id;
            return nodo('div', { class: 'form-check' },
                nodo('input', { type: 'checkbox', class: 'form-check-input', id, value: material.id, checked: seleccionados.has(material.id) }),
                nodo('label', { for: id, class: 'form-check-label' }, material.nombre + ' (+ ' + soles(material.precio) + ')'));
        });
        this.extras.replaceChildren(...(filas.length ? filas : [
            nodo('p', { class: 'small text-secondary mb-0' }, 'Este evento no ofrece materiales adicionales.')
        ]));
        this.actualizarPrecios();
    }

    cotizar() {
        const evento = this.evento;
        const ids = this.materialesSeleccionados();
        const materiales = evento.materiales.filter(material => ids.has(material.id));
        return estimarImportes(evento.precioBase, materiales, this.cuponAplicado);
    }

    actualizarPrecios() {
        try {
            const importes = this.evento ? this.cotizar() : null;
            this.base.textContent = importes ? 'Precio base: ' + soles(importes.precioBase) + ' · Extras: ' + soles(importes.totalMateriales) : '';
            this.subtotal.textContent = importes ? 'Subtotal: ' + soles(importes.subtotal) : '';
            this.descuento.textContent = 'Descuento: − ' + soles(importes?.descuento ?? 0);
            this.total.textContent = 'Total por pagar: ' + soles(importes?.total ?? 0);
        } catch (error) {
            this.base.textContent = '';
            this.subtotal.textContent = error.message;
            this.descuento.textContent = '';
            this.total.textContent = '';
        }
    }

    avisoCupon(mensaje, tipo = 'secondary') {
        this.mensajeCupon.className = 'small mt-2 mb-0 text-' + tipo;
        this.mensajeCupon.textContent = mensaje;
        if (tipo === 'danger') this.cupon.setAttribute('aria-invalid', 'true');
        else this.cupon.removeAttribute('aria-invalid');
    }

    aplicarCupon() {
        const codigo = this.cupon.value.trim().toUpperCase();
        this.cuponAplicado = codigo === CUPON_EVENTHUB ? codigo : null;
        if (this.cuponAplicado) {
            this.cupon.value = codigo;
            this.avisoCupon('Cupón aplicado. Obtienes un 10 % de descuento.', 'success');
        } else if (codigo) {
            this.avisoCupon('El cupón no es válido. Corrígelo o bórralo para continuar.', 'danger');
        } else {
            this.avisoCupon('No has ingresado ningún cupón.');
        }
        this.actualizarPrecios();
        return !codigo || Boolean(this.cuponAplicado);
    }

    aviso(mensaje, tipo = 'danger') {
        this.mensaje.className = mensaje ? 'alert alert-' + tipo + ' mt-3' : 'mt-3';
        this.mensaje.textContent = mensaje;
    }

    mostrarError(error) {
        this.aviso(error.message);
        const nombres = { eventoId: this.selector, cupon: this.cupon, aceptaCondiciones: this.aceptar };
        const control = Object.hasOwn(nombres, error.campo) ? nombres[error.campo] : this.form.elements.namedItem(error.campo ?? '');
        if (control instanceof HTMLElement) {
            control.setAttribute('aria-invalid', 'true');
            control.focus();
        }
    }

    cambiarEnvio(enviando) {
        this.enviando = enviando;
        this.form.setAttribute('aria-busy', String(enviando));
        if (enviando) this.controlesActivos = [...this.form.elements].filter(control => !control.disabled);
        for (const control of this.controlesActivos) control.disabled = enviando;
        if (!enviando && this.eventosPendientes) {
            const eventos = this.eventosPendientes;
            this.eventosPendientes = null;
            this.cargarEventos(eventos);
        }
    }

    async registrar() {
        if (this.enviando || this.enviar.disabled || !this.form.reportValidity()) return;
        let datos;
        try {
            const participante = validarIdentidad(Object.fromEntries(new FormData(this.form)));
            if (!this.evento) throw invalido('eventoId', 'Selecciona un evento disponible.');
            if (this.cupon.value.trim() && !this.aplicarCupon()) throw invalido('cupon', 'Revisa el cupón antes de confirmar.');
            this.cotizar();
            datos = {
                participante, eventoId: this.evento.id, aceptaCondiciones: this.aceptar.checked,
                materialesIds: [...this.materialesSeleccionados()], cupon: this.cuponAplicado
            };
        } catch (error) {
            this.mostrarError(error);
            return;
        }

        this.cambiarEnvio(true);
        this.aviso('Registrando tu inscripción…', 'info');
        let confirmada;
        try {
            confirmada = await registrarInscripcion(datos);
        } catch (error) {
            this.cambiarEnvio(false);
            this.mostrarError(error);
            return;
        }
        this.cambiarEnvio(false);
        this.form.reset();
        this.aviso('¡Inscripción realizada correctamente! Total confirmado: ' + soles(confirmada.detallePago.total) + '. Consulta el desglose en Mis inscripciones.', 'success');
        this.alRegistrar(confirmada);
    }
}
