export class ErrorApi extends Error {
    constructor(status, error = {}) {
        super(error.message || 'No se pudo completar la solicitud.');
        this.status = status;
        this.codigo = error.code;
        this.campo = error.details?.campo;
    }
}

export async function solicitarApi(ruta, { metodo = 'GET', filtros, datos, signal, token } = {}) {
    const url = new URL('/api/' + ruta, window.location.origin);
    for (const [clave, valor] of Object.entries(filtros || {})) {
        if (valor !== '' && valor !== undefined && valor !== null) url.searchParams.set(clave, valor);
    }

    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;
    if (datos !== undefined) headers['Content-Type'] = 'application/json';

    let respuesta;
    try {
        respuesta = await fetch(url, {
            method: metodo, headers, signal, body: JSON.stringify(datos), cache: 'no-store', credentials: 'same-origin'
        });
    } catch (error) {
        if (error.name === 'AbortError') throw error;
        throw new Error('No se pudo conectar con EventHub. Intenta nuevamente.');
    }
    if (respuesta.status === 204) return null;

    const json = await respuesta.json().catch(error => {
        if (error.name === 'AbortError') throw error;
        return null;
    });
    if (!respuesta.ok || !json) throw new ErrorApi(respuesta.status, json?.error);
    return json;
}
