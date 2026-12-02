# 00 · Preparación del proyecto frontend

Al final de esta guía tendrás:

- Un proyecto **Vite + JavaScript (módulos ES, clases)**, con las dependencias guardadas en `libs/` como en el backend.
- Un **cliente HTTP con cadena de middlewares** (igual que Express, pero en el navegador).
- Utilidades **reactivas con RxJS**, una clase **`FormBase`** con validación **Zod** y un diálogo de confirmación basado en promesas.

> Stack: `vite@8.3.5` (servidor de desarrollo + build), `rxjs@7.8.2` (programación reactiva) y `zod@3.24.2` (la misma versión de validación que usa el backend).
> `fetch` viene en el navegador, así que no hace falta axios.

---

## Paso 0.1 · Crear el proyecto y descargar las libs a `libs/`

Crea la carpeta al lado del backend (`C:\Users\DAMN\source\interfacesdb-frontend`):

```powershell
mkdir C:\Users\DAMN\source\interfacesdb-frontend
```

```powershell
cd C:\Users\DAMN\source\interfacesdb-frontend
```

```powershell
mkdir libs
```

Empaqueta las dependencias (solo esta vez necesitas internet):

```powershell
npm pack vite@8.3.5 --pack-destination ./libs
```

```powershell
npm pack rxjs@7.8.2 --pack-destination ./libs
```

Zod ya lo tienes en el backend, así que solo lo copias:

```powershell
Copy-Item ..\interfacesdb-backend\libs\zod-3.24.2.tgz .\libs\
```

> `npm pack` guarda **solo** el paquete, no sus dependencias (Vite usa rolldown, esbuild, etc.).
> Por eso, igual que en el `demo.md` del backend, se usa una **caché local** (`libs/npm-cache`) que guarda todo el árbol de dependencias.

## Paso 0.2 · `package.json`

```json
{
  "name": "interfacesdb-frontend",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "rxjs": "file:libs/rxjs-7.8.2.tgz",
    "zod": "file:libs/zod-3.24.2.tgz"
  },
  "devDependencies": {
    "vite": "file:libs/vite-8.3.5.tgz"
  }
}
```

Primera instalación (con internet; llena la caché local):

```powershell
npm install --cache .\libs\npm-cache
```

Instalaciones siguientes (sin internet, reproducibles):

```powershell
npm ci --offline --cache .\libs\npm-cache
```

> Vite 8 necesita una versión moderna de Node (20.19+ o 22.12+). Compruébala con `node -v`.
> La caché guarda binarios nativos para **tu** sistema operativo (Windows x64). En otro SO hay que regenerarla.

`.gitignore`:

```
node_modules
dist
.env
```

## Paso 0.3 · Configuración: variables de entorno y proxy

**Buena práctica:** la URL de la API nunca se escribe a mano dentro del código. Se lee de `.env`.

`.env` (y una copia como `.env.example`):

```
VITE_API_URL=/api
# Debe coincidir con PORT del .env del backend (en tu máquina es 8082)
API_PROXY_TARGET=http://localhost:8082
```

`vite.config.js`:

```js
import { defineConfig, loadEnv } from 'vite';
import { resolve } from 'node:path';

// Agrega aquí cada página nueva a medida que implementes sus guías.
const paginas = ['index', 'usuarios', 'categorias', 'productos', 'operadores', 'planes', 'ventas'];

export default defineConfig(({ mode }) => {
  // API_PROXY_TARGET no lleva prefijo VITE_: solo lo usa el servidor de desarrollo, no llega al navegador.
  const { API_PROXY_TARGET = 'http://localhost:3000' } = loadEnv(mode, process.cwd(), '');

  return {
    server: {
      port: 5173,
      // En desarrollo, /api/* se reenvía al backend Express: mismo origen, sin problemas de CORS.
      proxy: { '/api': API_PROXY_TARGET },
    },
    build: {
      // Aplicación multipágina: un HTML por entidad.
      rollupOptions: {
        input: Object.fromEntries(paginas.map((p) => [p, resolve(import.meta.dirname, `${p}.html`)])),
      },
    },
  };
});
```

> Vite solo procesa en el build las páginas que existen: lista únicamente las que ya creaste.

> **¿Por qué proxy y no la URL directa?** Con el proxy, el navegador cree que la API está en el mismo origen (`localhost:5173`).
> Así no dependes de que el backend tenga `cors()` abierto a todos (ver [08-mejoras-backend.md](08-mejoras-backend.md)).
> Si prefieres llamar directo, usa `VITE_API_URL=http://localhost:3000/api`.

## Paso 0.4 · Estructura de carpetas

Es la misma idea que el backend (`data → service → controller`):

```
interfacesdb-frontend/
├─ libs/                        ← .tgz + npm-cache
├─ index.html  usuarios.html  categorias.html  productos.html
├─ operadores.html  planes.html  ventas.html
├─ vite.config.js  package.json  .env
└─ src/
   ├─ app.js                    ← se importa en cada página: estilos + middlewares + indicador de carga
   ├─ styles.css
   ├─ api/
   │  ├─ http.js                ← request() + ApiError + motor de middlewares
   │  ├─ middlewares.js         ← middlewares registrados (carga, logger, cabeceras, timeout, reintento, errores)
   │  └─ CrudApi.js             ← clase base GET/POST/PUT/PATCH/DELETE
   ├─ utils/
   │  ├─ dom.js                 ← escapar HTML, formateadores, mensajes
   │  ├─ dialogo.js             ← confirmar() = callback convertido en promesa
   │  ├─ reactivo.js            ← RxJS: pendientes$, desdeApi, crearListado, alEnviar
   │  └─ FormBase.js            ← validación Zod + errores por campo + snapshot para concurrencia
   └─ <entidad>/
      ├─ <entidad>.api.js       ≈ *.data.js      (habla con la API)
      ├─ <entidad>.form.js      ≈ Entidad.js     (esquema + leer/escribir el formulario)
      └─ <entidad>.page.js      ≈ *.controller.js (eventos, tabla, flujo)
```

---

## Paso 0.5 · Cliente HTTP con middlewares: `src/api/http.js`

Es la pieza central. **Todas** las llamadas pasan por `request()`. Igual que en Express, cada middleware recibe
`(ctx, next)` y decide si sigue la cadena llamando a `next()`.

```js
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
```

## Paso 0.6 · Los middlewares: `src/api/middlewares.js`

El orden importa: el primero envuelve a todos los demás, como `app.use()` en Express.

```js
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
```

> **Nota:** el middleware de reintento llama a `next()` varias veces. Funciona porque `componer` crea la función `ejecutar(i + 1)`
> de nuevo en cada llamada. Es el mismo patrón que `asyncHandler` del backend: funciones que envuelven a otras funciones.

## Paso 0.7 · Clase base CRUD: `src/api/CrudApi.js`

```js
// src/api/CrudApi.js
import { request, ApiError } from './http.js';

export class CrudApi {
  constructor(recurso) {
    this.ruta = `/${recurso}`;
  }

  listar(filtros = {}, signal) { return request(this.ruta, { query: filtros, signal }); }      // GET /recurso?…
  obtener(id, signal) { return request(`${this.ruta}/${id}`, { signal }); }                     // GET /recurso/:id
  crear(datos) { return request(this.ruta, { method: 'POST', body: datos }); }                  // POST (201)
  reemplazar(id, datos) { return request(`${this.ruta}/${id}`, { method: 'PUT', body: datos }); }   // PUT (todos los campos)
  actualizar(id, datos) { return request(`${this.ruta}/${id}`, { method: 'PATCH', body: datos }); } // PATCH (algunos campos)
  eliminar(id) { return request(`${this.ruta}/${id}`, { method: 'DELETE' }); }                  // DELETE (204)

  /**
   * Control de concurrencia OPTIMISTA (lado cliente):
   * antes de guardar, comprueba que nadie haya cambiado el registro desde que lo abriste.
   * Limitación: entre el GET y el PUT pasan unos milisegundos (no es atómico).
   * La solución completa necesita al backend (ETag/If-Match): ver 08-mejoras-backend.md.
   */
  async reemplazarSiNoCambio(id, original, datos) {
    const actual = await this.obtener(id);
    if (JSON.stringify(actual) !== JSON.stringify(original)) {
      const conflicto = new ApiError(409, { error: 'Otro usuario modificó este registro. Se recargaron los datos; revisa y vuelve a guardar.' });
      conflicto.concurrencia = true; // distingue este 409 del 409 "registro duplicado" del backend
      throw conflicto;
    }
    return this.reemplazar(id, datos);
  }
}
```

## Paso 0.8 · Utilidades de DOM: `src/utils/dom.js`

```js
// src/utils/dom.js
const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Buena práctica de seguridad: TODO texto que venga de la API se escapa antes de ir a innerHTML (evita XSS). */
export const escapar = (valor) => String(valor ?? '').replace(/[&<>"']/g, (c) => ENTIDADES[c]);

/** '' → null (para campos opcionales nullable). */
export const texto = (valor) => {
  const limpio = String(valor ?? '').trim();
  return limpio === '' ? null : limpio;
};

/** '' → null; '12.5' → 12.5. Zod exige number, no string. */
export const numero = (valor) => (valor === '' || valor === null || valor === undefined ? null : Number(valor));

/** mysql2 devuelve DATE como ISO ('1998-04-12T05:00:00.000Z'); <input type="date"> necesita 'AAAA-MM-DD'. */
export const fechaISO = (valor) => (valor ? String(valor).slice(0, 10) : '');

/** MySQL devuelve BOOLEAN como 1/0. */
export const siNo = (valor) => (Boolean(valor) ? 'Sí' : 'No');

export const moneda = (valor) =>
  Number(valor ?? 0).toLocaleString('es-PE', { style: 'currency', currency: 'PEN' });

export function mensaje(textoMensaje, tipo = 'ok') {
  const salida = document.querySelector('#mensaje');
  salida.textContent = textoMensaje;
  salida.className = `mensaje ${tipo}`;
}

export function mostrarError(error) {
  mensaje(error?.message ?? 'Error inesperado', 'error');
  console.error(error);
}
```

> ⚠️ `fechaISO` funciona bien si el servidor MySQL está en una zona horaria con UTC negativo (Perú es UTC-5).
> En UTC positivo la fecha podría salir con un día menos. La solución definitiva está en el backend
> (`dateStrings: true`): ver [08-mejoras-backend.md](08-mejoras-backend.md).

## Paso 0.9 · Confirmación con promesa: `src/utils/dialogo.js`

`<dialog>` avisa con un **callback** (evento `close`). Aquí ese callback se envuelve en una **Promesa** para poder usar `await confirmar(...)`.

```js
// src/utils/dialogo.js
export function confirmar(textoPregunta) {
  return new Promise((resolver) => {
    const dialogo = document.querySelector('#confirmacion');
    dialogo.querySelector('p').textContent = textoPregunta;
    dialogo.returnValue = '';
    dialogo.addEventListener('close', () => resolver(dialogo.returnValue === 'si'), { once: true }); // callback
    dialogo.showModal();
  });
}
```

HTML que deben tener todas las páginas (antes de `</body>`):

```html
<dialog id="confirmacion">
  <form method="dialog">
    <p></p>
    <menu>
      <button value="no">Cancelar</button>
      <button value="si" class="peligro">Confirmar</button>
    </menu>
  </form>
</dialog>
```

## Paso 0.10 · Utilidades reactivas: `src/utils/reactivo.js`

```js
// src/utils/reactivo.js
import {
  BehaviorSubject, Observable, Subject, EMPTY, of, merge, combineLatest, fromEvent, defer,
  debounceTime, map, startWith, switchMap, exhaustMap, catchError, finalize, tap,
} from 'rxjs';

/** Estado global reactivo: número de peticiones en curso. */
export const pendientes$ = new BehaviorSubject(0);

/**
 * Convierte una función async cancelable en un Observable.
 * Si alguien se desuscribe (por ejemplo, switchMap ante un filtro nuevo), se aborta el fetch.
 */
export const desdeApi = (fn) =>
  new Observable((suscriptor) => {
    const control = new AbortController();
    fn(control.signal).then(
      (valor) => { suscriptor.next(valor); suscriptor.complete(); },
      (error) => (error.name === 'AbortError' ? suscriptor.complete() : suscriptor.error(error)),
    );
    return () => control.abort(); // limpieza al desuscribirse
  });

const leerFiltros = (form) => Object.fromEntries(new FormData(form));

/**
 * Listado reactivo: filtros con debounce, recarga manual y cancelación de peticiones viejas.
 *   escribir "An" → (300 ms) → GET ?nombre=An
 *   escribir "Ana" antes de que responda → se CANCELA la anterior (switchMap) → GET ?nombre=Ana
 */
export function crearListado({ formFiltros, cargar, render, onError }) {
  const recargar$ = new Subject();

  const filtros$ = formFiltros
    ? merge(
        fromEvent(formFiltros, 'input'),
        fromEvent(formFiltros, 'reset'),
        fromEvent(formFiltros, 'submit').pipe(tap((evento) => evento.preventDefault())),
      ).pipe(
        debounceTime(300),
        map(() => leerFiltros(formFiltros)),
        startWith(leerFiltros(formFiltros)),
      )
    : of({});

  const suscripcion = combineLatest([filtros$, recargar$.pipe(startWith(null))])
    .pipe(
      switchMap(([filtros]) =>
        desdeApi((signal) => cargar(filtros, signal)).pipe(
          catchError((error) => { onError(error); return EMPTY; }), // el flujo sigue vivo tras un error
        ),
      ),
    )
    .subscribe(render);

  return { recargar: () => recargar$.next(null), suscripcion };
}

/**
 * Envío de formulario con exhaustMap: mientras la petición está en curso se IGNORAN nuevos submits
 * (doble clic, Enter repetido). Es control de concurrencia en el cliente.
 */
export function alEnviar(form, accion, onError) {
  const boton = form.querySelector('[type="submit"]');
  return fromEvent(form, 'submit')
    .pipe(
      tap((evento) => evento.preventDefault()),
      exhaustMap(() =>
        defer(() => { boton.disabled = true; return accion(); }).pipe(
          catchError((error) => { onError(error); return EMPTY; }),
          finalize(() => { boton.disabled = false; }),
        ),
      ),
    )
    .subscribe();
}
```

## Paso 0.11 · Clase base de formularios: `src/utils/FormBase.js`

```js
// src/utils/FormBase.js
export class FormBase {
  #original = null; // snapshot del registro al empezar a editar (concurrencia optimista)

  constructor(form, esquema) {
    this.form = form;
    this.esquema = esquema;
    this.campos = form.elements;
    this.titulo = form.querySelector('legend');
  }

  get id() { return this.campos.namedItem('id').value || null; }
  get editando() { return this.id !== null; }
  get original() { return this.#original; }

  /** Las subclases convierten inputs → objeto JSON con los tipos correctos. */
  leer() { throw new Error('Implementa leer() en la subclase'); }
  /** Las subclases convierten registro de la API → inputs. */
  escribir() { throw new Error('Implementa escribir() en la subclase'); }

  llenar(registro) {
    this.limpiar();
    this.#original = registro;
    this.escribir(registro);
    this.titulo.textContent = `Editando #${this.id}`;
  }

  limpiar() {
    this.form.reset();
    this.campos.namedItem('id').value = ''; // reset() NO limpia los input hidden
    this.#original = null;
    this.titulo.textContent = this.form.dataset.titulo;
    this.limpiarErrores();
  }

  /** Valida con Zod. Devuelve los datos limpios o null (y pinta los errores). */
  validar(esquema = this.esquema) {
    this.limpiarErrores();
    const resultado = esquema.safeParse(this.leer());
    if (resultado.success) return resultado.data;
    this.mostrarErrores(resultado.error.issues);
    return null;
  }

  /** Sirve para errores de Zod del cliente Y para error.detalles del backend (mismo formato). */
  mostrarErrores(issues = []) {
    for (const { path: [campo], message } of issues) {
      if (campo === undefined) continue;
      const salida = this.form.querySelector(`[data-error="${campo}"]`);
      if (salida) salida.textContent = message;
      this.campos.namedItem(campo)?.setAttribute('aria-invalid', 'true');
    }
  }

  limpiarErrores() {
    this.form.querySelectorAll('[data-error]').forEach((salida) => { salida.textContent = ''; });
    this.form.querySelectorAll('[aria-invalid]').forEach((campo) => campo.removeAttribute('aria-invalid'));
  }
}
```

## Paso 0.12 · `src/app.js`, estilos e `index.html`

```js
// src/app.js — se importa al inicio de cada *.page.js
import './styles.css';
import './api/middlewares.js';
import { distinctUntilChanged, map } from 'rxjs';
import { pendientes$ } from './utils/reactivo.js';

// Reactivo: la clase "cargando" del <body> sigue al número de peticiones en curso.
pendientes$
  .pipe(map((n) => n > 0), distinctUntilChanged())
  .subscribe((cargando) => document.body.classList.toggle('cargando', cargando));
```

```css
/* src/styles.css */
:root { font-family: system-ui, sans-serif; color-scheme: light dark; }
body { margin: 0; }
nav { display: flex; gap: 1rem; padding: .75rem 1.5rem; background: #1f2937; }
nav a { color: #fff; text-decoration: none; }
main { max-width: 1100px; margin: auto; padding: 1rem 1.5rem; }
fieldset { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: .75rem; border-radius: 8px; }
label { display: grid; gap: .25rem; font-size: .9rem; }
input, select, textarea, button { font: inherit; padding: .4rem .5rem; }
[aria-invalid="true"] { outline: 2px solid #dc2626; }
[data-error] { color: #dc2626; font-size: .8rem; min-height: 1em; }
table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
th, td { border-bottom: 1px solid #8884; padding: .4rem; text-align: left; }
.mensaje.ok { color: #15803d; } .mensaje.error { color: #dc2626; }
.peligro { background: #dc2626; color: #fff; border: 0; }
body.cargando { cursor: progress; }
body.cargando::before { content: ''; position: fixed; inset: 0 0 auto; height: 3px; background: #2563eb; animation: barra 1s infinite; }
@keyframes barra { from { transform: scaleX(0); } to { transform: scaleX(1); } }
.oculto { display: none; }
```

```html
<!-- index.html -->
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>InterfacesDB</title>
</head>
<body>
  <nav>
    <a href="/usuarios.html">Usuarios</a> <a href="/categorias.html">Categorías</a>
    <a href="/productos.html">Productos</a> <a href="/operadores.html">Operadores</a>
    <a href="/planes.html">Planes</a> <a href="/ventas.html">Ventas</a>
  </nav>
  <main>
    <h1>InterfacesDB</h1>
    <p id="mensaje" class="mensaje" role="status"></p>
  </main>
  <script type="module">
    import '/src/app.js';
    import { request } from '/src/api/http.js';
    import { mensaje, mostrarError } from '/src/utils/dom.js';
    // Promesa con .then/.catch (estilo encadenado) para comprobar la salud de la API
    request('/salud')
      .then(({ ok }) => mensaje(ok ? 'API conectada ✔' : 'API sin respuesta'))
      .catch(mostrarError);
  </script>
</body>
</html>
```

## Paso 0.13 · Probar

```powershell
npm run dev
```

Abre `http://localhost:5173`. Deberías ver **"API conectada ✔"**, y en la consola (F12) la línea
`[api] GET /api/salud → 200 (…ms)` que escribe el middleware logger.

Si apagas el backend y recargas, verás el mensaje del middleware de errores y, antes, dos intentos (middleware de reintento).

---

## Buenas prácticas aplicadas (resumen)

| Práctica | Dónde |
|----------|-------|
| URL de la API en `.env`, nunca escrita en el código | `VITE_API_URL` |
| Proxy de desarrollo (mismo origen) | `vite.config.js` |
| Un único punto de acceso HTTP | `request()` en `http.js` |
| Errores tipados con el formato del backend | `ApiError` (`status`, `message`, `detalles`) |
| 204 sin `res.json()` | `enviar()` |
| Filtros vacíos no se envían | `request()` |
| Timeout y cancelación | middleware 6 + `desdeApi` |
| Reintentar solo operaciones idempotentes (GET) | middleware 4 |
| Escapar HTML de datos externos (XSS) | `escapar()` |
| Validar en cliente **y** confiar en el servidor | Zod en `FormBase` + `mostrarErrores(error.detalles)` |
| Evitar el doble envío | `alEnviar` con `exhaustMap` |
| Accesibilidad básica | `label`, `aria-invalid`, `role="status"`, `<dialog>` |

Siguiente: [01-usuarios.md](01-usuarios.md)
