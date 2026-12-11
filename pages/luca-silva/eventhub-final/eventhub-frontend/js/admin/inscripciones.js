import { detalleCampos, estado, fecha, icono, identidadCelda, nodo, nombreCompleto, soles } from './dom.js';
import { campo, estadosInscripcion, filtro, invalido } from './forms.js';
import { selectorRelacionado } from './lookup.js';
import { CUPON_EVENTHUB, estimarImportes } from '../shared/precios.js';

const etiquetaParticipante = persona => nombreCompleto(persona) + ' · ' + persona.correo;
const etiquetaEvento = evento => evento.nombre + ' · ' + fecha(evento.fecha);

function selector(api, tipo, opciones) {
    const evento = tipo === 'eventos';
    return selectorRelacionado({
        recurso: api[tipo], nombre: evento ? 'eventoId' : 'participanteId',
        etiqueta: evento ? 'Evento' : 'Participante', comoTexto: evento ? etiquetaEvento : etiquetaParticipante,
        ...opciones
    });
}

function listaImportes(detalle, incluirExtras = false, cancelada = false) {
    const cifras = [
        ['Precio base', detalle.precioBase], ['Materiales adicionales', detalle.totalMateriales],
        ['Subtotal', detalle.subtotal], [detalle.cupon ? 'Descuento · ' + detalle.cupon : 'Descuento', -detalle.descuento],
        ['Total', detalle.total]
    ];
    return nodo('div', { class: 'admin-money-summary' },
        cifras.map(([etiqueta, monto]) => nodo('div', {
            class: 'admin-money-line' + (etiqueta === 'Total' ? ' admin-money-total' : ''),
            'data-importe': etiqueta.toLowerCase().split(' ')[0]
        }, nodo('span', {}, cancelada && etiqueta === 'Total' ? 'Importe histórico de la inscripción' : etiqueta),
        nodo('strong', {}, (monto < 0 ? '− ' : '') + soles(Math.abs(monto))))),
        incluirExtras && detalle.materiales.length ? nodo('ul', { class: 'small mt-2 mb-0' },
            detalle.materiales.map(extra => nodo('li', {}, extra.nombre + ' · ' + soles(extra.precio)))) : null);
}

function editorEconomico(inscripcion) {
    const historico = inscripcion?.detallePago;
    const antiguos = new Set(historico?.materiales.map(extra => extra.id) ?? []);
    const extras = nodo('fieldset', { class: 'admin-inner-panel admin-wide' },
        nodo('legend', {}, 'Materiales adicionales'));
    const controles = nodo('div');
    extras.append(controles);
    const cupon = campo({ nombre: 'cupon', etiqueta: 'Cupón', valor: historico?.cupon,
        opciones: [['', 'Sin cupón'], [CUPON_EVENTHUB, CUPON_EVENTHUB + ' · 10 %']] });
    const resumen = nodo('section', { class: 'admin-inner-panel admin-wide', 'aria-labelledby': 'titulo-resumen' },
        nodo('h3', { id: 'titulo-resumen' }, 'Resumen económico'));
    const vista = nodo('div', { 'aria-live': 'polite' });
    resumen.append(vista, nodo('p', { class: 'admin-muted small mb-0 mt-2' }, 'Importes de demostración académica. EventHub no realiza cobros.'));
    let evento;

    function seleccionarEvento(nuevo) {
        evento = nuevo;
        controles.replaceChildren();
        const disponibles = evento?.materiales ?? [];
        const retiros = historico?.materiales.filter(extra => !disponibles.some(actual => actual.id === extra.id)) ?? [];
        for (const extra of [...disponibles, ...retiros]) {
            const id = 'seleccion-' + extra.id;
            const retirado = retiros.includes(extra);
            const casilla = nodo('input', { id, class: 'form-check-input', type: 'checkbox', value: extra.id, checked: antiguos.has(extra.id) });
            const precio = retirado ? ' (retirado del catálogo)' : ' · ' + soles(extra.precio);
            controles.append(nodo('div', { class: 'form-check' }, casilla, nodo('label', { class: 'form-check-label', for: id }, extra.nombre + precio)));
        }
        if (!controles.childElementCount) {
            controles.append(nodo('p', { class: 'admin-muted small mb-0' }, evento ? 'Este evento no ofrece materiales.' : 'Selecciona un evento.'));
        }
        actualizarResumen();
    }

    function cotizar() {
        if (!evento) return null;
        const materialesIds = [...controles.querySelectorAll('input:checked')].map(casilla => casilla.value);
        const codigo = cupon.control.value || null;
        if (historico && codigo === historico.cupon && materialesIds.length === antiguos.size && materialesIds.every(id => antiguos.has(id))) {
            return { detalle: historico, materialesIds, historico: true };
        }

        const seleccionados = evento.materiales.filter(extra => materialesIds.includes(extra.id));
        if (seleccionados.length !== materialesIds.length) {
            throw invalido('cupon', 'Retira los materiales fuera del catálogo para cambiar la selección o el cupón.');
        }
        try {
            return { materialesIds, detalle: estimarImportes(evento.precioBase, seleccionados, codigo) };
        } catch (error) {
            throw invalido('cupon', error.message);
        }
    }

    function actualizarResumen() {
        try {
            const cotizacion = cotizar();
            if (!cotizacion) {
                vista.replaceChildren(nodo('p', { class: 'admin-muted small mb-0' }, 'Selecciona un evento para calcular el importe.'));
                return;
            }
            const leyenda = cotizacion.historico ? 'Desglose guardado para esta inscripción.' : 'Importe estimado. El servidor confirma el total.';
            vista.replaceChildren(listaImportes(cotizacion.detalle), nodo('p', { class: 'admin-muted small mb-0 mt-2' }, leyenda));
        } catch (error) {
            vista.replaceChildren(nodo('p', { class: 'text-danger small mb-0' }, error.message));
        }
    }

    controles.addEventListener('change', actualizarResumen);
    cupon.control.addEventListener('change', actualizarResumen);
    return {
        elementos: [extras, cupon.elemento, resumen],
        seleccionarEvento,
        recoger() {
            const cotizacion = cotizar();
            if (!cotizacion) throw invalido('eventoId', 'Selecciona un evento.');
            return { materialesIds: cotizacion.materialesIds, cupon: cotizacion.detalle.cupon };
        }
    };
}

export const inscripciones = {
    titulo: 'Inscripciones',
    singular: 'inscripción',
    descripcion: 'Gestiona las inscripciones y consulta el detalle de sus importes.',
    nuevo: 'Nueva inscripción',
    columnas: ['Participante', 'Evento', 'Fecha de registro', 'Total', 'Estado'],
    nombre: fila => nombreCompleto(fila.participante) + ' · ' + fila.evento.nombre,
    puedeEditar: fila => fila.estado === 'activa',
    parcial: fila => fila.estado === 'activa'
        ? { etiqueta: 'Cancelar inscripción', icono: 'x-circle', datos: { estado: 'cancelada' } } : null,
    filtros: (api, signal) => [
        selector(api, 'participantes', { signal, prefijo: 'filtro' }).envoltura,
        selector(api, 'eventos', { signal, prefijo: 'filtro' }).envoltura,
        filtro({ nombre: 'estado', etiqueta: 'Estado', opciones: [['', 'Todos los estados'], ...estadosInscripcion] })
    ],
    celdas: fila => [
        identidadCelda({ titulo: nombreCompleto(fila.participante), detalle: fila.participante.correo, marca: icono('ticket-perforated') }),
        fila.evento.nombre, fecha(fila.creadaEn), soles(fila.detallePago.total), estado(fila.estado)
    ],
    detalle: fila => nodo('div', {},
        detalleCampos([
            ['Participante', nombreCompleto(fila.participante)], ['Evento', fila.evento.nombre],
            ['Correo', fila.participante.correo], ['Estado', estado(fila.estado)],
            ['Registrada', fecha(fila.creadaEn)], ['Cancelada', fecha(fila.canceladaEn)]
        ]),
        nodo('section', { class: 'admin-inner-panel mt-3' }, nodo('h3', {}, 'Desglose histórico'),
            listaImportes(fila.detallePago, true, fila.estado === 'cancelada'))),
    async formulario(grid, datos, { api, signal }) {
        const economico = editorEconomico(datos);
        if (datos) {
            if (datos.estado !== 'activa') throw new Error('La inscripción está cancelada y conserva su historial.');
            const evento = await api.eventos.obtener(datos.eventoId, { signal });
            economico.seleccionarEvento(evento);
            grid.append(nodo('div', { class: 'admin-wide' }, detalleCampos([
                ['Participante', nombreCompleto(datos.participante)], ['Evento', datos.evento.nombre]
            ])), ...economico.elementos);
            return () => ({ ...economico.recoger(), estado: datos.estado });
        }
        const opciones = { obligatorio: true, soloActivos: true, signal, prefijo: 'form' };
        const participante = selector(api, 'participantes', opciones);
        const evento = selector(api, 'eventos', { ...opciones, alCambiar: economico.seleccionarEvento });
        economico.seleccionarEvento();
        grid.append(participante.envoltura, evento.envoltura, ...economico.elementos);
        return () => ({
            participanteId: Number(participante.control.value), eventoId: Number(evento.control.value), ...economico.recoger()
        });
    }
};
