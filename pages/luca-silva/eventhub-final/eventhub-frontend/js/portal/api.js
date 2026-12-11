import { solicitarApi } from '../shared/http.js';

function solicitar(ruta, opciones = {}) {
    const limite = AbortSignal.timeout(12000);
    const signal = opciones.signal ? AbortSignal.any([opciones.signal, limite]) : limite;
    return solicitarApi(ruta, { ...opciones, signal });
}

async function listarTodo(ruta, signal) {
    const registros = new Map();
    let pagina = 1;
    let ultima;
    do {
        const { data, meta } = await solicitar(ruta, { filtros: { pagina, limite: 100 }, signal });
        for (const registro of data) registros.set(registro.id, registro);
        if (data.length === 0) break;
        ultima = Math.ceil(meta.total / meta.limite);
        pagina++;
    } while (pagina <= ultima);
    return [...registros.values()];
}

export const obtenerEventos = signal => listarTodo('eventos', signal);
export const obtenerMisInscripciones = signal => listarTodo('inscripciones', signal);

export async function registrarInscripcion(datos) {
    const { data } = await solicitar('inscripciones', { metodo: 'POST', datos });
    if (!data?.id || !Number.isFinite(data.detallePago?.total)) {
        throw new Error('No se recibió el importe confirmado. Consulta Mis inscripciones antes de reintentar.');
    }
    return data;
}

export async function cancelarInscripcion(id) {
    const { data } = await solicitar('inscripciones/' + id, { metodo: 'PATCH', datos: { estado: 'cancelada' } });
    return data;
}
