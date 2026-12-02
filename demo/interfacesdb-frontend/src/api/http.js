// src/api/http.js
const BASE_URL = import.meta.env.VITE_API_URL ?? '/api';

/** Error de la API con el formato del error.middleware.js del backend: { error, detalles? } */
export class ApiError extends Error {
  constructor(status, { error = `Error HTTP ${status}`, detalles = [] } = {}) { // desestructuración con valores por defecto
    super(error);
    this.name = 'ApiError';
    this.status = status;
    this.detalles = detalles; // issues de Zod cuando el backend responde 400
  }
}

const middlewares = [];

/** Registra un middleware: (ctx, next) => Promise */
export const usar = (middleware) => { middlewares.push(middleware); };

/** Compone la cadena: m1(ctx, () => m2(ctx, () => … final(ctx))) */
function componer(lista, final) {
  return (ctx) => {
    const ejecutar = (i) => (i === lista.length ? final(ctx) : lista[i](ctx, () => ejecutar(i + 1)));
    return ejecutar(0);
  };
}

/** Último eslabón: la petición real con fetch. */
async function enviar(ctx) {
  const { url, method, headers, body, signal } = ctx;
  const respuesta = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });
  ctx.status = respuesta.status;
  // 204 No Content (DELETE): no hay cuerpo que leer.
  ctx.data = respuesta.status === 204 ? null : await respuesta.json().catch(() => null);
  if (!respuesta.ok) throw new ApiError(respuesta.status, ctx.data ?? undefined);
  return ctx.data;
}

/**
 * request('/usuarios', { query: { nombre: 'Ana' } })
 * request('/usuarios', { method: 'POST', body: { … } })
 */
export function request(path, { method = 'GET', body, query = {}, signal } = {}) {
  const url = new URL(BASE_URL + path, window.location.origin);
  for (const [clave, valor] of Object.entries(query)) {
    // Buena práctica: no se envían filtros vacíos (el backend validaría '' como número inválido).
    if (valor !== '' && valor !== null && valor !== undefined) url.searchParams.set(clave, valor);
  }
  const ctx = { url, method, headers: {}, body, signal, signalOriginal: signal, intento: 1 };
  return componer(middlewares, enviar)(ctx);
}
