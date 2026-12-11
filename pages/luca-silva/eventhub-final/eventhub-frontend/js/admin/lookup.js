import { boton, nodo } from './dom.js';

export function selectorRelacionado({ recurso, nombre, etiqueta, comoTexto, signal, prefijo, obligatorio = false, soloActivos = false, alCambiar }) {
    const id = prefijo + '-' + nombre;
    const buscar = nodo('input', { id: id + '-q', type: 'search', class: 'form-control form-control-sm', maxlength: 100 });
    const consultar = boton('Buscar ' + etiqueta.toLowerCase(), { signo: 'search', soloIcono: true, clase: 'btn btn-outline-secondary btn-sm' });
    const control = nodo('select', { id, name: nombre, class: 'form-select', required: obligatorio, 'aria-describedby': id + '-estado' });
    const anterior = boton('Resultados anteriores de ' + etiqueta.toLowerCase(), { signo: 'chevron-left', soloIcono: true,
        clase: 'btn btn-outline-secondary btn-sm', disabled: true });
    const siguiente = boton('Más resultados de ' + etiqueta.toLowerCase(), { signo: 'chevron-right', soloIcono: true,
        clase: 'btn btn-outline-secondary btn-sm', disabled: true });
    const mensaje = nodo('span', { id: id + '-estado', class: 'admin-lookup-status', role: 'status' });
    const envoltura = nodo('div', { class: prefijo === 'filtro' ? 'admin-filter admin-filter-lookup' : null },
        nodo('label', { class: 'form-label', for: buscar.id }, 'Buscar ' + etiqueta.toLowerCase()),
        nodo('div', { class: 'admin-lookup-search' }, buscar, consultar),
        nodo('label', { class: 'form-label', for: id }, etiqueta), control,
        nodo('div', { class: 'd-flex justify-content-between gap-2 align-items-center' }, mensaje,
            nodo('div', { class: 'd-flex gap-1', hidden: true }, anterior, siguiente)));
    const limite = 10;
    let pagina = 1;
    let consulta = '';
    let opciones = new Map();
    let peticion;

    async function cargar(destino, q) {
        peticion?.abort();
        peticion = new AbortController();
        const actual = peticion.signal;
        mensaje.textContent = 'Cargando opciones…';
        anterior.disabled = siguiente.disabled = true;
        try {
            const { data, meta } = await recurso.listar({
                q, pagina: destino, limite, estado: soloActivos ? 'activo' : undefined
            }, { signal: actual });
            if (actual.aborted) return;
            const idActual = control.value;
            const seleccionado = opciones.get(idActual);
            opciones = new Map(data.map(item => [String(item.id), item]));
            if (seleccionado && !opciones.has(idActual)) opciones.set(idActual, seleccionado);
            const sinFiltro = obligatorio ? 'Selecciona ' + (nombre === 'eventoId' ? 'un evento' : 'un participante') :
                (nombre === 'eventoId' ? 'Todos los eventos' : 'Todos los participantes');
            control.replaceChildren(nodo('option', { value: '' }, sinFiltro),
                ...[...opciones].map(([clave, item]) => nodo('option', { value: clave }, comoTexto(item))));
            control.value = idActual;
            consulta = q;
            pagina = meta.pagina;
            anterior.disabled = pagina <= 1;
            siguiente.disabled = pagina * meta.limite >= meta.total;
            anterior.parentElement.hidden = anterior.disabled && siguiente.disabled;
            mensaje.textContent = data.length === 0 ? 'Sin coincidencias.' :
                (data.length < meta.total ? 'Página ' + pagina + ' de ' + Math.ceil(meta.total / meta.limite) : '');
        } catch (error) {
            if (!actual.aborted) mensaje.textContent = error.message;
        }
    }

    const nuevaBusqueda = () => cargar(1, buscar.value.trim());
    consultar.addEventListener('click', nuevaBusqueda, { signal });
    buscar.addEventListener('keydown', evento => {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            void nuevaBusqueda();
        }
    }, { signal });
    anterior.addEventListener('click', () => cargar(pagina - 1, consulta), { signal });
    siguiente.addEventListener('click', () => cargar(pagina + 1, consulta), { signal });
    control.addEventListener('change', () => alCambiar?.(opciones.get(control.value)), { signal });
    signal.addEventListener('abort', () => peticion?.abort(), { once: true });
    void cargar(1, '');
    return { envoltura, control };
}
