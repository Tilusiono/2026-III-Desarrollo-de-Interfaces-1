import { aviso, boton, nodo } from './dom.js';
export { invalido } from '../shared/validacion.js';

export const estadosGenerales = [['activo', 'Activo'], ['inactivo', 'Inactivo']];
export const estadosInscripcion = [['activa', 'Activa'], ['cancelada', 'Cancelada']];
export const modalidades = [['presencial', 'Presencial'], ['virtual', 'Virtual']];

export function alternarEstado(fila) {
    const activo = fila.estado === 'activo';
    return {
        etiqueta: activo ? 'Desactivar' : 'Activar',
        icono: activo ? 'pause-circle' : 'play-circle',
        datos: { estado: activo ? 'inactivo' : 'activo' }
    };
}

export function campo({ nombre, etiqueta, valor = '', opciones, tipo = 'text', ancho, prefijo = 'form', ...atributos }) {
    const id = prefijo + '-' + nombre;
    const clase = opciones ? 'form-select' : 'form-control';
    const comunes = { id, name: nombre, class: clase, ...atributos };
    const control = opciones
        ? nodo('select', comunes, opciones.map(([codigo, texto]) => nodo('option', { value: codigo }, texto)))
        : tipo === 'textarea' ? nodo('textarea', comunes) : nodo('input', { type: tipo, ...comunes });
    control.value = valor ?? '';
    const elemento = nodo('div', { class: ancho },
        nodo('label', { class: 'form-label', for: id }, etiqueta), control);
    return { elemento, control };
}

export function filtro(config) {
    return campo({
        ...config,
        ancho: 'admin-filter' + (config.tipo === 'search' ? ' admin-filter-search' : ''),
        prefijo: 'filtro'
    }).elemento;
}

export function filtrosDelFormulario(form) {
    return Object.fromEntries([...new FormData(form)].map(([clave, valor]) => [clave, valor.trim()]));
}

export function prepararFormulario(editor) {
    const form = nodo('form', { novalidate: true });
    const errores = nodo('div', { role: 'alert' });
    const grid = nodo('div', { class: 'admin-form-grid' });
    const enviar = boton(editor ? 'Guardar cambios' : 'Registrar', { type: 'submit', clase: 'btn btn-primary' });
    const cancelar = boton('Volver');
    form.append(errores, grid, nodo('div', { class: 'eventhub-dialog-buttons' }, cancelar, enviar));
    form.addEventListener('input', evento => evento.target.removeAttribute('aria-invalid'));
    return { form, grid, cancelar, enviar, mostrarError(error) {
        aviso(errores, error?.message);
        const control = error?.campo && form.elements.namedItem(error.campo);
        if (control instanceof HTMLElement) {
            control.setAttribute('aria-invalid', 'true');
            control.focus();
        }
    } };
}
