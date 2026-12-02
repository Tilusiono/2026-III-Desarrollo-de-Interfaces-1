# Frontend de InterfacesDB: guía paso a paso

Guías para construir **`interfacesdb-frontend`**, un proyecto separado que consume esta API
(`http://localhost:3000/api`). Mismo enfoque que el backend: **JavaScript con clases, sin TypeScript,
y dependencias guardadas en `libs/`** para instalar sin internet.

## Orden de lectura

| # | Guía | Qué construyes |
|---|------|----------------|
| 0 | [00-preparacion.md](00-preparacion.md) | Proyecto Vite, libs locales, cliente HTTP con middlewares, utilidades reactivas, `FormBase` |
| 1 | [01-usuarios.md](01-usuarios.md) | CRUD completo (Form → GET → POST → PUT/PATCH → DELETE) |
| 2 | [02-categorias.md](02-categorias.md) | CRUD con clave manual (`CAT`) |
| 3 | [03-productos.md](03-productos.md) | CRUD con relación (select de categorías) y paginación |
| 4 | [04-operadores.md](04-operadores.md) | CRUD con campo inmutable (`CODIGO`) |
| 5 | [05-planes.md](05-planes.md) | Formulario dinámico según el operador; sin PUT/DELETE |
| 6 | [06-ventas.md](06-ventas.md) | Carrito, totales reactivos, **transacción** y anulación |
| 7 | [07-conceptos.md](07-conceptos.md) | Teoría de cada concepto del temario con referencias al código |
| 8 | [08-mejoras-backend.md](08-mejoras-backend.md) | Mejoras recomendadas a la API Express (**solo documentadas, no implementadas**) |
| 9 | [09-levantar-proyectos.md](09-levantar-proyectos.md) | Cómo levantar backend + frontend y cómo se conectan (proxy, `.env`, puertos) |

## Conceptos del temario: dónde se implementa cada uno

| Concepto | Dónde lo ves en el código |
|----------|---------------------------|
| **Desestructuración de objetos** | `const { error, detalles } = …` en `http.js`; `for (const { path: [campo], message } of issues)` en `FormBase`; `const [usuarios, productos] = await Promise.all(…)` en ventas; parámetros `({ formFiltros, cargar, render })` en `crearListado`; `const { NOM, APE } = this.campos` en cada formulario |
| **Callbacks** | `addEventListener`, delegación de eventos en la tabla, `next()` de los middlewares, `confirmar()` envuelve un callback en una promesa, `.map/.reduce` |
| **Promesas** | `fetch`, `new Promise` en `confirmar()`, `Promise.all` para cargar catálogos en paralelo, versión `.then().catch()` comparada con `async/await` |
| **Async / Await** | Todos los métodos de `CrudApi`, `guardar()`, `acciones.editar/eliminar`, `try/catch/finally` |
| **Programación reactiva** | RxJS: `BehaviorSubject` (carga, carrito), `debounceTime + switchMap` (filtros con cancelación), `exhaustMap` (evita doble envío), `combineLatest` (totales de la venta en vivo) |
| **Funciones middleware** | Cadena `(ctx, next)` del cliente HTTP (`src/api/middlewares.js`): carga, logger, cabeceras, timeout y errores. En el backend: `asyncHandler` y `errorHandler` |
| **Diseño de formularios y validación** | HTML semántico + atributos HTML5, esquemas **Zod** iguales a los del backend, errores por campo (`data-error`), errores 400 del servidor mostrados en el mismo lugar |
| **Transacciones y control de concurrencia** | Venta enviada como **una sola unidad** (POST transaccional), `exhaustMap` contra el doble envío, manejo de 409 por stock, anulación transaccional, **control optimista** antes de cada PUT, `AbortController` para cancelar peticiones viejas |

## Antes de empezar

1. El backend debe estar corriendo (`npm start` en `interfacesdb-backend`), con la BD importada.
2. Comprueba que `http://localhost:3000/api/salud` responde `{"ok":true}`.
3. Ten Swagger a mano: `http://localhost:3000/api-docs`.
