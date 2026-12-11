import { detalleCampos, estado, fecha, identidadCelda, nombreCompleto } from './dom.js';
import { alternarEstado, campo, estadosGenerales, filtro, filtrosDelFormulario } from './forms.js';
import { validarIdentidad } from '../shared/validacion.js';

function validarParticipante(form) {
    const datos = filtrosDelFormulario(form);
    return { ...validarIdentidad(datos), estado: datos.estado };
}

export const participantes = {
    titulo: 'Participantes',
    singular: 'participante',
    descripcion: 'Registra participantes y mantén actualizados sus datos de contacto.',
    nuevo: 'Nuevo participante',
    columnas: ['Participante', 'Teléfono', 'Estado', 'Fecha de registro'],
    nombre: nombreCompleto,
    parcial: alternarEstado,
    filtros: () => [
        filtro({ nombre: 'q', etiqueta: 'Buscar participante', tipo: 'search', placeholder: 'Nombre, apellido o correo', maxlength: 100 }),
        filtro({ nombre: 'estado', etiqueta: 'Estado', opciones: [['', 'Todos los estados'], ...estadosGenerales] })
    ],
    celdas: persona => [
        identidadCelda({ titulo: nombreCompleto(persona), detalle: persona.correo, marca: (persona.nombre[0] + persona.apellido[0]).toUpperCase() }),
        persona.telefono ?? '—', estado(persona.estado), fecha(persona.creadoEn)
    ],
    detalle: persona => detalleCampos([
        ['Nombre completo', nombreCompleto(persona)], ['Correo', persona.correo],
        ['Teléfono', persona.telefono], ['Estado', estado(persona.estado)], ['Fecha de registro', fecha(persona.creadoEn)]
    ]),
    formulario(grid, registro) {
        for (const config of [
            { nombre: 'nombre', etiqueta: 'Nombre', required: true, minlength: 2, maxlength: 80, autocomplete: 'given-name' },
            { nombre: 'apellido', etiqueta: 'Apellido', required: true, minlength: 2, maxlength: 80, autocomplete: 'family-name' },
            { nombre: 'correo', etiqueta: 'Correo electrónico', tipo: 'email', required: true, maxlength: 254, autocomplete: 'email', ancho: 'admin-wide' },
            { nombre: 'telefono', etiqueta: 'Teléfono (opcional)', tipo: 'tel', maxlength: 40, autocomplete: 'tel' },
            { nombre: 'estado', etiqueta: 'Estado', opciones: estadosGenerales, required: true }
        ]) {
            grid.append(campo({ ...config, valor: registro?.[config.nombre] ?? (config.nombre === 'estado' ? 'activo' : '') }).elemento);
        }
        return validarParticipante;
    }
};
