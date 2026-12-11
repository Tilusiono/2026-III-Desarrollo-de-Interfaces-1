import { boton, detalleCampos, estado, fecha, humanizar, icono, identidadCelda, nodo, soles } from './dom.js';
import { alternarEstado, campo, estadosGenerales, filtro, filtrosDelFormulario, invalido, modalidades } from './forms.js';

const nombresCategoria = { tecnologia: 'Tecnología', educacion: 'Educación', emprendimiento: 'Emprendimiento' };
const mostrarCategoria = categoria => Object.hasOwn(nombresCategoria, categoria)
    ? nombresCategoria[categoria] : humanizar(categoria.replaceAll('-', ' '));

function slug(valor) {
    return valor.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function sugerenciasCategorias(id) {
    return nodo('datalist', { id }, Object.values(nombresCategoria).map(nombre => nodo('option', { value: nombre })));
}

function importe(valor, nombre) {
    if (!/^\d{1,8}(?:\.\d{1,2})?$/.test(valor)) {
        throw invalido(nombre, 'Ingresa un importe válido con hasta dos decimales.');
    }
    return Number(valor);
}

function editorMateriales(materiales) {
    const lista = nodo('div', { class: 'admin-material-list' });
    const ninguno = nodo('p', { class: 'admin-muted small mb-0' }, 'Este evento no tiene materiales adicionales.');
    const agregar = boton('Añadir material', { signo: 'plus-lg', 'data-material-agregar': true });
    const grupo = nodo('section', { class: 'admin-inner-panel admin-wide', 'aria-labelledby': 'titulo-materiales-evento' },
        nodo('h3', { id: 'titulo-materiales-evento' }, 'Materiales adicionales'), ninguno, lista,
        nodo('div', { class: 'mt-2' }, agregar));
    const filas = new Map();
    let contador = 0;

    function actualizar() {
        ninguno.hidden = filas.size > 0;
        agregar.disabled = filas.size >= 20;
    }

    function nuevaFila(material, enfocar) {
        const indice = ++contador;
        const nombre = campo({ nombre: 'extra-nombre-' + indice, etiqueta: 'Nombre del material', valor: material?.nombre,
            maxlength: 100, required: true });
        const precio = campo({ nombre: 'extra-precio-' + indice, etiqueta: 'Precio (S/)', valor: material?.precio,
            tipo: 'number', min: '0', max: '99999999.99', step: '0.01', required: true });
        const retirar = boton('Retirar material ' + indice, {
            clase: 'admin-icon-button is-danger', signo: 'trash3', soloIcono: true
        });
        const fila = nodo('div', { class: 'admin-material-row' }, nombre.elemento, precio.elemento, retirar);
        retirar.addEventListener('click', () => {
            filas.delete(indice);
            fila.remove();
            actualizar();
            agregar.focus();
        });
        filas.set(indice, { nombre: nombre.control, precio: precio.control, id: material?.id });
        lista.append(fila);
        actualizar();
        if (enfocar) nombre.control.focus();
    }

    materiales.forEach(material => nuevaFila(material, false));
    agregar.addEventListener('click', () => nuevaFila(null, true));
    actualizar();

    return {
        grupo,
        recoger() {
            const reservados = new Set(materiales.map(material => material.id));
            return [...filas.values()].map(fila => {
                const nombre = fila.nombre.value.trim();
                if (!nombre) throw invalido(fila.nombre.name, 'Ingresa el nombre del material.');
                const base = slug(nombre).slice(0, 34) || 'material';
                let id = fila.id || base;
                if (!fila.id) {
                    let numero = 2;
                    while (reservados.has(id)) id = base + '-' + numero++;
                }
                reservados.add(id);
                return { id, nombre, precio: importe(fila.precio.value, fila.precio.name) };
            });
        }
    };
}

export const eventos = {
    titulo: 'Eventos',
    singular: 'evento',
    descripcion: 'Gestiona el catálogo, los cupos, las tarifas y los materiales de cada evento.',
    nuevo: 'Nuevo evento',
    columnas: ['Evento', 'Fecha', 'Precio base', 'Capacidad', 'Estado'],
    nombre: fila => fila.nombre,
    parcial: alternarEstado,
    filtros: () => [
        filtro({ nombre: 'q', etiqueta: 'Buscar evento', tipo: 'search', placeholder: 'Nombre del evento', maxlength: 100 }),
        filtro({ nombre: 'categoria', etiqueta: 'Categoría', list: 'categorias-filtro', maxlength: 45, placeholder: 'Todas' }),
        sugerenciasCategorias('categorias-filtro'),
        filtro({ nombre: 'modalidad', etiqueta: 'Modalidad', opciones: [['', 'Todas las modalidades'], ...modalidades] }),
        filtro({ nombre: 'estado', etiqueta: 'Estado', opciones: [['', 'Todos los estados'], ...estadosGenerales] })
    ],
    prepararFiltros: entrada => ({ ...entrada, categoria: slug(entrada.categoria) }),
    celdas: fila => [
        identidadCelda({ titulo: fila.nombre, detalle: mostrarCategoria(fila.categoria) + ' · ' + humanizar(fila.modalidad),
            marca: icono(fila.modalidad === 'virtual' ? 'camera-video' : 'calendar-event') }),
        fecha(fila.fecha), soles(fila.precioBase), fila.capacidad, estado(fila.estado)
    ],
    detalle: fila => detalleCampos([
        ['Evento', fila.nombre], ['Estado', estado(fila.estado)], ['Descripción', fila.descripcion],
        ['Categoría', mostrarCategoria(fila.categoria)], ['Modalidad', humanizar(fila.modalidad)], ['Fecha', fecha(fila.fecha)],
        ['Ubicación', fila.ubicacion], ['Dirección o plataforma', fila.detalleModalidad],
        ['Capacidad', fila.capacidad], ['Precio base', soles(fila.precioBase)],
        ['Materiales adicionales', fila.materiales.length ? nodo('ul', { class: 'ps-3 mb-0' }, fila.materiales.map(material =>
            nodo('li', {}, material.nombre + ' · ' + soles(material.precio)))) : 'Ninguno']
    ]),
    formulario(grid, registro) {
        for (const config of [
            { nombre: 'nombre', etiqueta: 'Nombre del evento', maxlength: 120, ancho: 'admin-wide' },
            { nombre: 'descripcion', etiqueta: 'Descripción', tipo: 'textarea', rows: 3, maxlength: 2000, ancho: 'admin-wide' },
            { nombre: 'categoria', etiqueta: 'Categoría', list: 'categorias-form', maxlength: 45 },
            { nombre: 'modalidad', etiqueta: 'Modalidad', opciones: modalidades, valor: 'presencial' },
            { nombre: 'fecha', etiqueta: 'Fecha', tipo: 'date' },
            { nombre: 'capacidad', etiqueta: 'Capacidad', tipo: 'number', min: '1', max: '100000', step: '1' },
            { nombre: 'ubicacion', etiqueta: 'Ubicación', maxlength: 180 },
            { nombre: 'detalleModalidad', etiqueta: 'Dirección o plataforma', maxlength: 240 },
            { nombre: 'precioBase', etiqueta: 'Precio base (S/)', tipo: 'number', min: '0', max: '99999999.99', step: '0.01' },
            { nombre: 'estado', etiqueta: 'Estado', opciones: estadosGenerales, valor: 'activo' }
        ]) {
            const valor = registro?.[config.nombre] ?? config.valor;
            grid.append(campo({ required: true, ...config, valor }).elemento);
        }
        const materiales = editorMateriales(registro?.materiales ?? []);
        grid.append(sugerenciasCategorias('categorias-form'), materiales.grupo);
        return form => {
            const { nombre, descripcion, categoria, modalidad, fecha, capacidad, ubicacion, detalleModalidad, precioBase, estado } =
                filtrosDelFormulario(form);
            const codigo = slug(categoria);
            if (!codigo) throw invalido('categoria', 'Ingresa una categoría con letras o números.');
            for (const [clave, valor] of Object.entries({ nombre, descripcion, ubicacion, detalleModalidad })) {
                if (!valor) throw invalido(clave, 'Completa el campo con texto.');
            }
            return { nombre, descripcion, categoria: codigo, modalidad, fecha, capacidad: Number(capacidad), ubicacion,
                detalleModalidad, precioBase: importe(precioBase, 'precioBase'), estado, materiales: materiales.recoger() };
        };
    }
};
