import { nodo, icono, soles } from '../shared/dom.js';

const categorias = new Map([
    ['tecnologia', ['Tecnología', 'primary']],
    ['educacion', ['Educación', 'success']],
    ['emprendimiento', ['Emprendimiento', 'warning']]
]);
const calendario = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' });

export function nombreCategoria(codigo) {
    return categorias.get(codigo)?.[0] ?? codigo.replaceAll('-', ' ').replace(/^./u, inicial => inicial.toUpperCase());
}

export function fechaLocal(valor) {
    return calendario.format(new Date(valor.length === 10 ? valor + 'T12:00:00Z' : valor));
}

export function bloquePrecios(evento) {
    const precio = nodo('p', { class: 'fw-bold text-primary mb-2' }, 'Precio de inscripción: ' + soles(evento.precioBase));
    const extras = evento.materiales.length
        ? nodo('ul', { class: 'small text-secondary ps-3 mb-0' }, evento.materiales.map(extra =>
            nodo('li', {}, extra.nombre + ' (+ ' + soles(extra.precio) + ')')))
        : nodo('p', { class: 'small text-secondary mb-0' }, 'Sin materiales adicionales.');
    return [precio, nodo('p', { class: 'small fw-semibold mb-1' }, 'Extras opcionales:'), extras];
}

export function tarjetaEvento(plantilla, evento) {
    const columna = plantilla.content.firstElementChild.cloneNode(true);
    const tarjeta = columna.querySelector('.tarjeta-evento');
    tarjeta.dataset.eventoId = evento.id;
    tarjeta.dataset.categoria = evento.categoria;
    const insignia = tarjeta.querySelector('[data-categoria-evento]');
    insignia.classList.add('text-bg-' + (categorias.get(evento.categoria)?.[1] ?? 'secondary'));
    insignia.textContent = nombreCategoria(evento.categoria);
    tarjeta.querySelector('.card-title').textContent = evento.nombre;
    tarjeta.querySelector('[data-descripcion]').textContent = evento.descripcion;
    tarjeta.querySelector('[data-fecha]').textContent = fechaLocal(evento.fecha);
    tarjeta.querySelector('[data-ubicacion]').textContent = evento.ubicacion;
    tarjeta.querySelector('[data-modalidad]').textContent = evento.modalidad;
    tarjeta.querySelector('[data-precios]').append(...bloquePrecios(evento));
    tarjeta.querySelector('[data-ver-detalles]').setAttribute('aria-label', 'Ver detalles de ' + evento.nombre);
    tarjeta.querySelector('[data-inscribirme]').setAttribute('aria-label', 'Inscribirme en ' + evento.nombre);
    return columna;
}

function desglose(detalle, activa) {
    const extras = detalle.materiales.length
        ? nodo('ul', { class: 'small mb-2' }, detalle.materiales.map(extra => nodo('li', {}, extra.nombre + ': ' + soles(extra.precio))))
        : nodo('p', { class: 'small mb-2' }, 'Ninguno');
    return nodo('div', { class: 'border-top pt-3 mt-3 mb-2' },
        nodo('h4', { class: 'h6 fw-bold mb-3' }, 'Resumen de la inscripción'),
        nodo('p', { class: 'mb-2' }, 'Precio base: ' + soles(detalle.precioBase)),
        nodo('p', { class: 'fw-semibold mb-1' }, 'Materiales adicionales: ' + soles(detalle.totalMateriales)),
        extras,
        nodo('p', { class: 'mb-2' }, 'Subtotal: ' + soles(detalle.subtotal)),
        nodo('p', { class: 'mb-2' }, 'Cupón: ' + (detalle.cupon ?? 'Sin cupón')),
        nodo('p', { class: 'mb-2' }, 'Descuento: − ' + soles(detalle.descuento)),
        nodo('p', { class: 'fw-bold text-primary fs-5 mb-2', 'data-total-inscripcion': true },
            (activa ? 'Total de la inscripción: ' : 'Importe histórico de la inscripción: ') + soles(detalle.total)));
}

export function tarjetaInscripcion(inscripcion) {
    const activa = inscripcion.estado === 'activa';
    const participante = inscripcion.participante.nombre + ' ' + inscripcion.participante.apellido;
    const acciones = activa ? nodo('button', {
        type: 'button', class: 'btn btn-outline-danger mt-2', 'data-cancelar-inscripcion': inscripcion.id,
        'aria-label': 'Cancelar inscripción en ' + inscripcion.evento.nombre
    }, 'Cancelar inscripción') : nodo('p', { class: 'small text-secondary mb-0' }, 'Cancelada el ' + fechaLocal(inscripcion.canceladaEn));
    return nodo('div', { class: 'col-md-6' },
        nodo('article', { class: 'card h-100 shadow-sm', 'data-inscripcion-id': inscripcion.id, 'data-estado': inscripcion.estado },
            nodo('div', { class: 'card-body' },
                nodo('div', { class: 'd-flex flex-wrap justify-content-between align-items-start gap-2 mb-2' },
                    nodo('h3', { class: 'h5 mb-0' }, inscripcion.evento.nombre),
                    nodo('span', { class: 'badge ' + (activa ? 'text-bg-success' : 'text-bg-secondary') }, activa ? 'Activa' : 'Cancelada')),
                nodo('p', { class: 'mb-1' }, 'Participante: ' + participante),
                nodo('p', { class: 'mb-1' }, 'Correo: ' + inscripcion.participante.correo),
                nodo('p', { class: 'mb-1' }, 'Fecha del evento: ' + fechaLocal(inscripcion.evento.fecha)),
                nodo('p', { class: 'small text-secondary mb-0' }, 'Fecha de registro: ' + fechaLocal(inscripcion.creadaEn)),
                desglose(inscripcion.detallePago, activa),
                acciones)));
}

export function inscripcionesVacias() {
    return nodo('div', { class: 'estado-vacio text-center p-5' },
        nodo('span', { class: 'icono-vacio' }, icono('calendar-x')),
        nodo('h3', { class: 'h5 mt-3' }, 'Todavía no tienes inscripciones'),
        nodo('p', { class: 'text-secondary mb-0' }, 'Las inscripciones de esta sesión aparecerán aquí cuando te registres.'));
}
