import { EventoPresencial } from '../modelos/eventoPresencial.js';
import { EventoVirtual } from '../modelos/eventoVirtual.js';
import { nodo } from '../shared/dom.js';
import { obtenerEventos } from './api.js';
import { bloquePrecios, fechaLocal, nombreCategoria, tarjetaEvento } from './render.js';

const comparar = valor => valor.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');

export class Catalogo {
    constructor({ alCargar, alElegir }) {
        this.alCargar = alCargar;
        this.alElegir = alElegir;
        this.eventos = new Map();
        this.lista = document.getElementById('listaEventos');
        this.plantilla = document.getElementById('plantillaEvento');
        this.buscar = document.getElementById('buscarEvento');
        this.categoria = document.getElementById('filtroCategoria');
        this.estado = document.getElementById('mensajeSinResultados');
        this.actualizar = document.getElementById('actualizarEventos');
        this.modal = document.getElementById('modalDetallesEvento');

        this.buscar.addEventListener('input', () => this.filtrar());
        this.categoria.addEventListener('change', () => this.filtrar());
        this.actualizar.addEventListener('click', () => this.cargar());
        this.lista.addEventListener('click', evento => this.accionTarjeta(evento));
        this.modal.addEventListener('hidden.bs.modal', () => {
            const origen = this.disparadorModal?.isConnected ? this.disparadorModal : this.actualizar;
            origen.focus({ preventScroll: true });
        });
    }

    async cargar() {
        if (this.actualizar.disabled) return;
        this.actualizar.disabled = true;
        this.lista.setAttribute('aria-busy', 'true');
        this.estado.textContent = 'Cargando eventos…';
        try {
            const datos = await obtenerEventos();
            const eventos = datos.map(evento => evento.modalidad === 'virtual'
                ? new EventoVirtual(evento, evento.detalleModalidad)
                : new EventoPresencial(evento, evento.detalleModalidad));
            this.eventos = new Map(eventos.map(evento => [evento.id, evento]));
            this.error = '';
            this.mostrar(eventos);
            this.alCargar(eventos);
        } catch (error) {
            this.error = 'No se pudo actualizar el catálogo. ' + error.message;
        } finally {
            this.actualizar.disabled = false;
            this.lista.setAttribute('aria-busy', 'false');
            this.filtrar();
        }
    }

    mostrar(eventos) {
        const seleccion = this.categoria.value;
        const categorias = [...new Set(eventos.map(evento => evento.categoria))]
            .sort((a, b) => nombreCategoria(a).localeCompare(nombreCategoria(b), 'es'));
        this.categoria.replaceChildren(nodo('option', { value: '' }, 'Todas las categorías'),
            ...categorias.map(categoria => nodo('option', { value: categoria }, nombreCategoria(categoria))));
        this.categoria.value = categorias.includes(seleccion) ? seleccion : '';
        this.lista.replaceChildren(...eventos.map(evento => tarjetaEvento(this.plantilla, evento)));
    }

    filtrar() {
        const consulta = comparar(this.buscar.value);
        let visibles = 0;
        for (const tarjeta of this.lista.querySelectorAll('.tarjeta-evento')) {
            const evento = this.eventos.get(Number(tarjeta.dataset.eventoId));
            const coincide = comparar(evento.nombre).includes(consulta) &&
                (!this.categoria.value || evento.categoria === this.categoria.value);
            tarjeta.parentElement.hidden = !coincide;
            if (coincide) visibles++;
        }
        if (this.actualizar.disabled) return;
        const sinResultados = this.eventos.size ? 'No se encontraron eventos. Prueba con otra búsqueda o categoría.' : 'No hay eventos disponibles.';
        this.estado.classList.toggle('text-danger', Boolean(this.error));
        this.estado.textContent = this.error || (visibles ? '' : sinResultados);
    }

    accionTarjeta(accion) {
        const control = accion.target.closest('[data-ver-detalles], [data-inscribirme]');
        if (!control) return;
        const tarjeta = control.closest('[data-evento-id]');
        const evento = this.eventos.get(Number(tarjeta.dataset.eventoId));
        if (!evento) return;
        if (control.hasAttribute('data-inscribirme')) {
            if (accion.ctrlKey || accion.metaKey || accion.shiftKey || accion.altKey) return;
            accion.preventDefault();
            if (location.hash !== control.hash) history.pushState(null, '', control.hash);
            document.getElementById('inscripcion').scrollIntoView({ block: 'start' });
            this.alElegir(evento.id);
            return;
        }

        const campos = {
            tituloModalEvento: evento.nombre, modalCategoria: nombreCategoria(evento.categoria),
            modalFecha: fechaLocal(evento.fecha), modalUbicacion: evento.ubicacion,
            modalModalidad: evento.modalidad, modalDescripcion: evento.descripcion, modalInformacion: evento.obtenerDetalles()
        };
        for (const [id, texto] of Object.entries(campos)) document.getElementById(id).textContent = texto;
        document.getElementById('modalPrecios').replaceChildren(...bloquePrecios(evento));
        this.disparadorModal = control;
        window.bootstrap.Modal.getOrCreateInstance(this.modal).show(control);
    }
}
