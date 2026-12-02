// src/api/middlewares.js
import { usar, ApiError } from './http.js';
import { pendientes$ } from '../utils/reactivo.js';

// 1) Indicador de carga: cuenta peticiones en curso (estado reactivo).
usar(async (ctx, next) => {
  pendientes$.next(pendientes$.value + 1);
  try {
    return await next();
  } finally {
    pendientes$.next(pendientes$.value - 1); // se ejecuta haya éxito o error
  }
});

// 2) Logger: método, ruta, estado y duración (como morgan en Express).
usar(async (ctx, next) => {
  const inicio = performance.now();
  try {
    return await next();
  } finally {
    const { method, url, status = 'ERR' } = ctx;
    console.info(`[api] ${method} ${url.pathname}${url.search} → ${status} (${Math.round(performance.now() - inicio)} ms)`);
  }
});

// 3) Normaliza errores de red/timeout a ApiError (los AbortError de cancelación pasan tal cual).
usar(async (ctx, next) => {
  try {
    return await next();
  } catch (error) {
    if (error instanceof ApiError || error.name === 'AbortError') throw error;
    if (error.name === 'TimeoutError') throw new ApiError(0, { error: 'La API tardó demasiado en responder' });
    throw new ApiError(0, { error: 'No se pudo conectar con la API. ¿Está corriendo el backend (npm start)?' });
  }
});

// 4) Reintento SOLO para GET (idempotente) ante fallos de red o 5xx. Nunca se reintenta un POST:
//    repetir un POST de venta duplicaría la venta y descontaría stock dos veces.
usar(async (ctx, next) => {
  const MAX = ctx.method === 'GET' ? 2 : 1;
  for (;;) {
    try {
      return await next();
    } catch (error) {
      const reintentable = error.name !== 'AbortError' && (!(error instanceof ApiError) || error.status >= 500);
      if (!reintentable || ctx.intento >= MAX) throw error;
      ctx.intento += 1;
      await new Promise((resolver) => setTimeout(resolver, 300 * ctx.intento)); // callback → promesa
    }
  }
});

// 5) Cabeceras JSON.
usar((ctx, next) => {
  ctx.headers.Accept = 'application/json';
  if (ctx.body !== undefined) ctx.headers['Content-Type'] = 'application/json';
  return next();
});

// 6) Timeout de 10 s combinado con la señal de cancelación que manda RxJS (switchMap).
usar((ctx, next) => {
  // Se parte de la señal ORIGINAL para que cada reintento tenga sus propios 10 s.
  const senales = [AbortSignal.timeout(10_000), ctx.signalOriginal].filter(Boolean);
  ctx.signal = AbortSignal.any(senales);
  return next();
});
