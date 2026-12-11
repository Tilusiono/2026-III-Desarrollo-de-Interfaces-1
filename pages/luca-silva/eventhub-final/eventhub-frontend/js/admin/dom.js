import { nodo } from '../shared/dom.js';
export { boton, nodo, icono, soles } from '../shared/dom.js';

export function aviso(contenedor, texto, tipo = 'danger') {
    contenedor.replaceChildren(...(texto ? [nodo('p', { class: 'alert alert-' + tipo + ' py-2' }, texto)] : []));
}

export function estado(valor) {
    const textos = { activo: 'Activo', inactivo: 'Inactivo', activa: 'Activa', cancelada: 'Cancelada' };
    const modificador = ['activo', 'activa'].includes(valor) ? ' is-active' : valor === 'cancelada' ? ' is-cancelled' : '';
    return nodo('span', { class: 'admin-badge' + modificador }, textos[valor] || valor);
}

export const nombreCompleto = participante => participante.nombre + ' ' + participante.apellido;
export const humanizar = valor => valor.charAt(0).toUpperCase() + valor.slice(1);

const calendario = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'America/Lima' });
export function fecha(valor) {
    if (!valor) return '—';
    const momento = valor.length === 10 ? valor + 'T12:00:00Z' : valor;
    return calendario.format(new Date(momento));
}

export function identidadCelda({ titulo, detalle, marca }) {
    return nodo('div', { class: 'admin-row-main' },
        marca && nodo('span', { class: 'admin-row-icon', 'aria-hidden': 'true' }, marca),
        nodo('div', {}, nodo('strong', {}, titulo), detalle ? nodo('small', {}, detalle) : null));
}

export function detalleCampos(pares) {
    return nodo('dl', { class: 'admin-detail' }, pares.map(([nombre, valor]) =>
        nodo('div', {}, nodo('dt', {}, nombre), nodo('dd', {}, valor ?? '—'))));
}
