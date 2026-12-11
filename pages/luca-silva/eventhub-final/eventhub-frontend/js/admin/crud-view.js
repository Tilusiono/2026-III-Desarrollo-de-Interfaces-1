import { aviso, boton, nodo } from './dom.js';
import { filtrosDelFormulario, prepararFormulario } from './forms.js';

const LIMITE = 5;
const noFilas = 'No se encontraron registros. Puedes cambiar los filtros o registrar uno nuevo.';

export class VistaCrud {
    constructor({ raiz, avisos, dialogo, api, modulo, config }) {
        this.raiz = raiz;
        this.avisos = avisos;
        this.dialogo = dialogo;
        this.api = api;
        this.recurso = api[modulo];
        this.config = config;
        this.control = new AbortController();
        this.pagina = 1;
    }

    montar() {
        const { signal } = this.control;
        this.filtros = nodo('form', { class: 'admin-filters', 'aria-label': 'Filtrar registros' });
        this.estadoLista = nodo('p', { class: 'admin-list-status', role: 'status' });
        this.cuerpo = nodo('tbody');
        const cabecera = nodo('tr', {}, [...this.config.columnas, 'Acciones'].map(texto =>
            nodo('th', { scope: 'col', class: texto === 'Acciones' ? 'text-end' : null }, texto)));
        this.tabla = nodo('div', {
            class: 'admin-table-scroll', tabindex: '0', role: 'region', 'aria-label': 'Tabla de ' + this.config.titulo.toLowerCase()
        }, nodo('table', { class: 'table admin-table' }, nodo('thead', {}, cabecera), this.cuerpo));
        this.resumen = nodo('span', { 'aria-live': 'polite' });
        this.anterior = boton('Página anterior', { signo: 'chevron-left', soloIcono: true });
        this.siguiente = boton('Página siguiente', { signo: 'chevron-right', soloIcono: true });
        const paginas = nodo('div', { class: 'admin-pager' }, this.resumen,
            nodo('div', { class: 'admin-pager-buttons', role: 'group', 'aria-label': 'Paginación' }, this.anterior, this.siguiente));

        this.raiz.replaceChildren(nodo('div', { class: 'admin-panel' }, this.filtros, this.estadoLista, this.tabla, paginas));
        this.construirFiltros();
        this.filtros.addEventListener('submit', e => { e.preventDefault(); void this.listar(1); }, { signal });
        this.anterior.addEventListener('click', () => this.listar(this.pagina - 1), { signal });
        this.siguiente.addEventListener('click', () => this.listar(this.pagina + 1), { signal });
        this.cuerpo.addEventListener('click', evento => this.ejecutarAccion(evento), { signal });
        void this.listar(1);
    }

    construirFiltros() {
        this.controlFiltros?.abort();
        this.controlFiltros = new AbortController();
        const { signal } = this.controlFiltros;
        const limpiar = boton('Limpiar');
        limpiar.addEventListener('click', () => {
            this.construirFiltros();
            void this.listar(1);
            this.filtros.querySelector('input, select')?.focus();
        }, { signal });
        this.filtros.replaceChildren(...this.config.filtros(this.api, signal),
            nodo('div', { class: 'd-flex gap-2' },
                boton('Filtrar', { type: 'submit', signo: 'funnel', clase: 'btn btn-outline-primary' }), limpiar));
    }

    desmontar() {
        this.control.abort();
        this.controlFiltros?.abort();
        this.peticionLista?.abort();
        this.dialogo.cerrar(true);
        this.raiz.replaceChildren();
        aviso(this.avisos);
    }

    async listar(pagina = this.pagina) {
        this.peticionLista?.abort();
        this.peticionLista = new AbortController();
        const { signal } = this.peticionLista;
        this.anterior.disabled = true;
        this.siguiente.disabled = true;
        this.tabla.hidden = true;
        this.estadoLista.textContent = 'Cargando registros…';
        this.resumen.textContent = '';

        try {
            const entrada = filtrosDelFormulario(this.filtros);
            const filtros = this.config.prepararFiltros?.(entrada) ?? entrada;
            const { data, meta } = await this.recurso.listar({ ...filtros, pagina, limite: LIMITE }, { signal });
            if (signal.aborted) return;
            const ultima = Math.max(1, Math.ceil(meta.total / meta.limite));
            if (pagina > ultima) {
                await this.listar(ultima);
                return;
            }
            this.pagina = meta.pagina;
            this.filas = new Map(data.map(fila => [String(fila.id), fila]));
            this.cuerpo.replaceChildren(...data.map(fila => this.renderFila(fila)));
            this.estadoLista.textContent = data.length ? '' : noFilas;
            this.tabla.hidden = !data.length;
            const inicio = (meta.pagina - 1) * meta.limite + 1;
            this.resumen.textContent = data.length ? 'Mostrando ' + inicio + '–' + (inicio + data.length - 1) + ' de ' + meta.total : '0 registros';
            this.anterior.disabled = pagina <= 1;
            this.siguiente.disabled = pagina >= ultima;
        } catch (error) {
            if (!signal.aborted) {
                this.estadoLista.textContent = error.message + ' Vuelve a aplicar los filtros para reintentar.';
            }
        }
    }

    renderFila(fila) {
        const parcial = this.config.parcial(fila);
        const acciones = [
            ['ver', 'Ver detalle', 'eye'],
            this.config.puedeEditar?.(fila) === false ? null : ['editar', 'Editar', 'pencil-square'],
            parcial ? ['parcial', parcial.etiqueta, parcial.icono] : null,
            ['eliminar', 'Eliminar', 'trash3', true]
        ].filter(Boolean);
        const botones = acciones.map(([accion, titulo, signo, peligro]) => boton(titulo, {
            clase: 'admin-icon-button' + (peligro ? ' is-danger' : ''),
            signo, soloIcono: true, 'aria-label': titulo + ' · ' + this.config.nombre(fila), 'data-accion': accion, 'data-id': fila.id
        }));
        const celdas = this.config.celdas(fila).map(contenido => nodo('td', {}, contenido));
        return nodo('tr', {}, celdas, nodo('td', {}, nodo('div', { class: 'admin-actions' }, botones)));
    }

    async ejecutarAccion(evento) {
        const accion = evento.target.closest('[data-accion]');
        if (!accion) return;
        const fila = this.filas.get(accion.dataset.id);
        if (!fila) return;
        switch (accion.dataset.accion) {
            case 'ver': await this.ver(fila); break;
            case 'editar': await this.editar(fila); break;
            case 'parcial': await this.cambiar(fila, this.config.parcial(fila)); break;
            case 'eliminar': await this.cambiar(fila, { etiqueta: 'Eliminar', peligro: true }); break;
        }
    }

    async ver(fila) {
        const signal = this.dialogo.abrir('Detalle de ' + this.config.singular);
        try {
            const datos = await this.recurso.obtener(fila.id, { signal });
            if (!signal.aborted) this.dialogo.poner(this.config.detalle(datos));
        } catch (error) {
            if (!signal.aborted) aviso(this.dialogo.contenido, error.message);
        }
    }

    async editar(fila) {
        const signal = this.dialogo.abrir(fila ? 'Editar ' + this.config.singular : this.config.nuevo);
        const editor = prepararFormulario(Boolean(fila));
        try {
            const datos = fila ? await this.recurso.obtener(fila.id, { signal }) : null;
            if (signal.aborted) return;
            const extraer = await this.config.formulario(editor.grid, datos, { api: this.api, signal });
            if (signal.aborted) return;

            this.dialogo.poner(editor.form);
            editor.cancelar.addEventListener('click', () => this.dialogo.cerrar(), { signal });
            editor.form.querySelector('input, select, textarea, button')?.focus();
            editor.form.addEventListener('submit', async evento => {
                evento.preventDefault();
                if (editor.enviar.disabled) return;
                editor.mostrarError();
                if (!editor.form.reportValidity()) return;
                try {
                    const cuerpo = extraer(editor.form);
                    editor.enviar.disabled = true;
                    editor.cancelar.disabled = true;
                    this.dialogo.bloquear(true);
                    if (fila) await this.recurso.reemplazar(fila.id, cuerpo, { signal });
                    else await this.recurso.crear(cuerpo, { signal });
                    if (signal.aborted) return;
                    this.dialogo.cerrar(true);
                    aviso(this.avisos, fila ? 'Cambios guardados correctamente.' : 'Registro creado correctamente.', 'success');
                    await this.listar(fila ? this.pagina : 1);
                } catch (error) {
                    if (!signal.aborted) editor.mostrarError(error);
                } finally {
                    if (!signal.aborted) {
                        this.dialogo.bloquear(false);
                        editor.enviar.disabled = false;
                        editor.cancelar.disabled = false;
                    }
                }
            }, { signal });
        } catch (error) {
            if (!signal.aborted) aviso(this.dialogo.contenido, error.message);
        }
    }

    async cambiar(fila, accion) {
        const { etiqueta, peligro } = accion;
        const nombre = this.config.nombre(fila);
        const confirmar = await this.dialogo.confirmar({
            titulo: peligro ? etiqueta + ' ' + this.config.singular : etiqueta,
            texto: peligro ? '¿Eliminar «' + nombre + '»? Esta acción es definitiva.' : '¿Confirmas esta acción para «' + nombre + '»?',
            etiqueta, peligro
        });
        if (!confirmar || this.control.signal.aborted) return;
        const signal = this.dialogo.control.signal;
        this.dialogo.poner(nodo('p', { class: 'admin-muted mb-0', role: 'status' }, 'Guardando cambios…'));
        this.dialogo.bloquear(true);
        try {
            if (peligro) await this.recurso.eliminar(fila.id, { signal });
            else await this.recurso.actualizar(fila.id, accion.datos, { signal });
            if (signal.aborted) return;
            this.dialogo.cerrar(true);
            aviso(this.avisos, peligro ? 'Registro eliminado correctamente.' : 'Estado actualizado correctamente.', 'success');
            await this.listar();
        } catch (error) {
            if (!signal.aborted) {
                this.dialogo.bloquear(false);
                aviso(this.dialogo.contenido, error.message);
            }
        }
    }
}
