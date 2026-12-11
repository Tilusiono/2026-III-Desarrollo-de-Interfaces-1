import { boton, nodo } from './dom.js';

export class Dialogo {
    constructor(elemento) {
        this.elemento = elemento;
        this.titulo = elemento.querySelector('#titulo-dialogo');
        this.contenido = elemento.querySelector('#contenido-dialogo');
        this.salir = elemento.querySelector('#cerrar-dialogo');
        this.salir.addEventListener('click', () => this.cerrar());
        elemento.addEventListener('cancel', evento => {
            evento.preventDefault();
            this.cerrar();
        });
    }

    abrir(titulo) {
        this.cerrar();
        this.control = new AbortController();
        this.titulo.textContent = titulo;
        this.poner(nodo('p', { class: 'text-secondary mb-0', role: 'status' }, 'Cargando…'));
        this.elemento.showModal();
        return this.control.signal;
    }

    poner(...elementos) {
        this.contenido.replaceChildren(...elementos);
    }

    bloquear(bloqueado) {
        this.salir.disabled = bloqueado;
    }

    cerrar(forzar = false) {
        if (this.salir.disabled && !forzar) return;
        this.bloquear(false);
        this.control?.abort();
        if (this.elemento.open) this.elemento.close();
        this.contenido.replaceChildren();
    }

    confirmar({ titulo, texto, etiqueta, peligro }) {
        const signal = this.abrir(titulo);
        const cerrar = boton('Volver');
        const confirmar = boton(etiqueta, { clase: 'btn ' + (peligro ? 'btn-danger' : 'btn-primary') });
        this.poner(nodo('p', {}, texto), nodo('div', { class: 'eventhub-dialog-buttons' }, cerrar, confirmar));
        cerrar.focus();
        return new Promise(resolve => {
            signal.addEventListener('abort', () => resolve(false), { once: true });
            cerrar.addEventListener('click', () => this.cerrar(), { signal });
            confirmar.addEventListener('click', () => resolve(true), { signal, once: true });
        });
    }
}
