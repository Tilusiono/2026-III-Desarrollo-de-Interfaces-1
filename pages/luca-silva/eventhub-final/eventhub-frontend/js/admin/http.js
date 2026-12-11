import { solicitarApi } from '../shared/http.js';

export function clienteHttp(sesion, cerrarSesion) {
    return async function solicitar(ruta, { token = sesion.token, ...opciones } = {}) {
        try {
            return await solicitarApi(ruta, { ...opciones, token });
        } catch (error) {
            if ([401, 403].includes(error.status) && token && token === sesion.token) cerrarSesion();
            throw error;
        }
    };
}
