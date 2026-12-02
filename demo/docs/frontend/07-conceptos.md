# 07 · Conceptos del temario (teoría + dónde está en el código)

Cada sección explica el concepto, muestra un ejemplo mínimo y señala dónde se usa en el **frontend** (guías 00–06)
y en el **backend** (`src/`).

---

## 1. Desestructuración de objetos (y arrays)

Extrae propiedades o posiciones a variables en una sola línea.

```js
const venta = { PK_ID_VENTA: 7, TOTAL: 1180, detalles: [/* … */] };

const { PK_ID_VENTA, TOTAL } = venta;                 // por nombre
const { TOTAL: total } = venta;                       // renombrar
const { CARGO_OPERADOR = 0 } = venta;                 // valor por defecto
const { detalles, ...cabecera } = venta;              // rest: "todo lo demás"
const [primero, , tercero] = ['a', 'b', 'c'];         // arrays, saltando posiciones
function fila({ PK_PRO, NOM }) { /* … */ }            // en parámetros
for (const { path: [campo], message } of issues) {}  // anidada
const copia = { ...venta, ESTADO: 'ANULADA' };        // spread (lo contrario: construir)
```

| Dónde | Ejemplo |
|-------|---------|
| `http.js` | `constructor(status, { error = …, detalles = [] } = {})` |
| `FormBase.mostrarErrores` | `for (const { path: [campo], message } of issues)` |
| `producto.form.js` | `const { PK_PRO, ACTIVO, ...resto } = producto` |
| `plan.page.js` | `cargar: async ({ operador, ...filtrosApi }, signal)` |
| `venta.page.js` | `const [usuarios, , operadores, listaPlanes] = await Promise.all(…)` |
| Backend `plan.service.js` | `const { ACTIVO } = z.object(…).parse(data)` |

---

## 2. Callbacks

Un callback es **una función que se pasa a otra para que la llame después**: cuando ocurre un evento, por cada elemento o cuando termina algo.

```js
boton.addEventListener('click', () => guardar());      // evento
usuarios.map((u) => `<tr>…</tr>`);                      // por cada elemento
setTimeout(() => console.log('300 ms'), 300);           // al terminar un tiempo
```

**El problema del "callback hell"**: cuando cada paso depende del anterior, el código se anida hacia la derecha.

```js
obtenerPlan(id, (err, plan) => {
  if (err) return mostrar(err);
  obtenerEspecializacion(plan.CODIGO_OPERADOR, id, (err2, detalle) => {
    if (err2) return mostrar(err2);
    pintar(plan, detalle); // … y así sucesivamente
  });
});
```

| Dónde | Ejemplo |
|-------|---------|
| Todas las páginas | delegación de eventos: **un** `addEventListener` en `<tbody>` para todos los botones |
| `dialogo.js` | `addEventListener('close', () => resolver(…), { once: true })` |
| `middlewares.js` | `next` **es un callback**: el middleware decide si lo llama y cuándo |
| Backend | `router.get('/', safe(controller.listar))`: Express llama a tu función cuando llega la petición |

---

## 3. Promesas

Una promesa representa **un valor que llegará en el futuro**. Tiene 3 estados: *pending → fulfilled | rejected*.

```js
// Crear una promesa a partir de un callback ("promisificar")
const esperar = (ms) => new Promise((resolver) => setTimeout(resolver, ms));

// Consumir con .then / .catch / .finally (encadenado, sin anidar)
planApi.obtener(5)
  .then((plan) => planApi.especializacion(plan.CODIGO_OPERADOR, 5)) // devolver una promesa encadena la siguiente
  .then((detalle) => pintar(detalle))
  .catch(mostrarError)                                               // un solo catch para toda la cadena
  .finally(() => console.log('fin'));

// Combinadores
await Promise.all([a(), b()]);        // en paralelo; falla si falla una
await Promise.allSettled([a(), b()]); // en paralelo; devuelve el estado de cada una
await Promise.race([a(), timeout()]); // la primera que termine
```

| Dónde | Ejemplo |
|-------|---------|
| `index.html` | `request('/salud').then(…).catch(…)` |
| `dialogo.js` | `new Promise(…)` que envuelve el `<dialog>` |
| `middlewares.js` | `await new Promise((r) => setTimeout(r, 300))` entre reintentos |
| `producto.page.js`, `venta.page.js` | `Promise.all` para cargar catálogos en paralelo |
| Backend | `mysql2/promise`: `await db.execute(…)` devuelve promesas |

---

## 4. Async / Await

Es una sintaxis **sobre promesas** que permite escribir código asíncrono como si fuera secuencial.

```js
async function verPlan(id) {          // async → la función SIEMPRE devuelve una promesa
  try {
    const plan = await planApi.obtener(id);                               // espera sin bloquear el navegador
    const detalle = await planApi.especializacion(plan.CODIGO_OPERADOR, id);
    pintar(plan, detalle);
  } catch (error) {                   // los rechazos se capturan con try/catch
    mostrarError(error);
  } finally {
    ocultarCarga();
  }
}
```

**Secuencial frente a paralelo**:

```js
// ❌ Lento: espera a uno para pedir el otro, aunque no dependen entre sí
const usuarios = await usuarioApi.listar();
const productos = await productoApi.listar();
// ✅ Rápido: ambas peticiones salen a la vez
const [usuarios, productos] = await Promise.all([usuarioApi.listar(), productoApi.listar()]);
// ✅ Secuencial SOLO cuando hay dependencia (planes: el 2.º GET necesita CODIGO_OPERADOR del 1.º)
```

| Dónde | Ejemplo |
|-------|---------|
| `http.js` | `await fetch(…)`, `await respuesta.json()` |
| `CrudApi.reemplazarSiNoCambio` | `await this.obtener(id)` y después `this.reemplazar(…)` |
| Todas las `acciones.*` | `async editar(id) { … await … }` |
| Backend | servicios `async crear(data)`, `transaction(async (conn) => …)` |

---

## 5. Programación reactiva (RxJS)

En lugar de *"cuando pase X, haz Y"* disperso por el código, se modelan **flujos de valores en el tiempo (Observables)**
y se **declara** cómo se transforman. La vista "reacciona" cuando cambia el flujo.

| Pieza | Qué es | Dónde |
|-------|--------|-------|
| `Observable` | flujo de valores (eventos, respuestas HTTP…) | `fromEvent(form, 'input')`, `desdeApi(…)` |
| `Subject` | Observable al que se le puede empujar valores con `.next()` | `recargar$` en `crearListado` |
| `BehaviorSubject` | Subject con **valor actual** (`.value`) | `pendientes$` (indicador de carga), `carrito$` |
| `debounceTime(300)` | espera a que el usuario deje de teclear | filtros |
| `switchMap` | ante un valor nuevo, **cancela** la operación anterior | filtros → GET; plan → cargo |
| `exhaustMap` | **ignora** valores nuevos mientras la operación sigue en curso | `alEnviar` (anti doble envío) |
| `combineLatest` | combina los últimos valores de varios flujos | totales = f(carrito, cargo, tasa) |
| `catchError` | maneja el error sin "matar" el flujo | listados |
| `distinctUntilChanged` | solo emite si el valor cambia | `app.js` (barra de carga) |

```
teclas:   A─n─a──────────────M─a─r
debounce: ──────────"Ana"──────────"Mar"
switchMap:          GET?nombre=Ana ✕ (cancelada)  GET?nombre=Mar ✔
```

> Async/await gestiona **un** valor futuro. La programación reactiva gestiona **muchos valores a lo largo del tiempo**
> (teclas, clics, cambios del carrito) y **cómo se combinan**.

---

## 6. Funciones middleware

Un middleware es una función que se mete **en medio** de una petición, con la firma `(contexto, next)`. Puede:
1. Hacer algo **antes** (añadir cabeceras, iniciar un temporizador).
2. Llamar a `next()` para pasar al siguiente, o **no** llamarlo para cortar la cadena.
3. Hacer algo **después** (registrar el tiempo, transformar el error).

```
request() → [carga] → [logger] → [errores] → [reintento] → [cabeceras] → [timeout] → fetch
                ↑________ las respuestas y errores vuelven en orden inverso ________|
```

### En el backend (Express)

```js
// app.js — middlewares globales, en orden
app.use(helmet());                    // cabeceras de seguridad
app.use(cors());                      // permite llamadas desde otro origen
app.use(express.json({ limit: '1mb' })); // parsea el body JSON
app.use('/api/usuarios', router);     // rutas
app.use((req, res) => res.status(404)…); // 404: nadie respondió
app.use(errorHandler);                // middleware de ERROR: firma (error, req, res, next)

// async.middleware.js — envuelve controladores async para que sus errores lleguen a errorHandler
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
```

`error.middleware.js` traduce errores técnicos a respuestas HTTP: `ZodError → 400`, `ER_DUP_ENTRY → 409`,
`ER_ROW_IS_REFERENCED_2 → 409`, etc. El frontend se apoya en ese contrato (`{ error, detalles }`).

### En el frontend

`src/api/http.js` implementa el mismo patrón (`usar()` ≈ `app.use()`), y `src/api/middlewares.js` registra seis middlewares.
Para añadir uno nuevo (por ejemplo, un token cuando haya login) no se toca ninguna página:

```js
usar((ctx, next) => {
  const token = sessionStorage.getItem('token');
  if (token) ctx.headers.Authorization = `Bearer ${token}`;
  return next();
});
```

---

## 7. Diseño de formularios y validación de datos

**Principios aplicados:**

1. **HTML semántico**: `<form>`, `<fieldset>/<legend>`, `<label>` que envuelve el input, tipos (`email`, `number`, `date`) y `autocomplete`.
2. **Atributos HTML5** (`required`, `min`, `maxlength`) para semántica y teclado móvil. Con `novalidate` se desactivan las burbujas nativas, porque la validación la hace Zod.
3. **Validación en dos capas:**

| Capa | Para qué | ¿Se puede saltar? |
|------|----------|-------------------|
| Cliente (Zod en `FormBase`) | respuesta inmediata, evita peticiones inútiles | **Sí** (DevTools, Postman, Swagger) |
| Servidor (Zod en `*.service.js` + CHECK/FK en MySQL) | **fuente de verdad** | No |

4. **Mismo contrato en ambos lados**: los esquemas del cliente copian los del backend (incluido `.strict()`). Los errores de ambos tienen el formato `issues[]`, así que `mostrarErrores()` sirve para los dos.
5. **Tipos correctos**: los inputs devuelven *strings*; `leer()` convierte a `number`, `boolean` o `null` antes de validar.
6. **Errores junto al campo** (`data-error`) + `aria-invalid` + `role="status"` para lectores de pantalla.
7. **Esquemas por modo**: crear frente a editar (`omit({ CAT: true })`), y esquemas compuestos (planes: `base.extend(…)`) con reglas entre campos (`refine` en ventas).

> Diferencia que señala el README del backend: **validación de entrada** (Zod: tipos y formatos) frente a **reglas de la entidad o
> del negocio** (`Usuario.js`, stock suficiente, operador activo). La segunda solo la puede hacer el servidor, porque necesita la BD.

---

## 8. Gestión de transacciones y control de concurrencia

### Transacción (ACID)

Conjunto de operaciones que se ejecutan **todas o ninguna**.

```js
// backend: src/config/transaction.js
async function transaction(work) {
  const connection = await db.getConnection();  // UNA conexión para todas las operaciones
  try {
    await connection.beginTransaction();         // BEGIN
    const result = await work(connection);
    await connection.commit();                   // COMMIT: todo se guarda
    return result;
  } catch (error) {
    await connection.rollback();                 // ROLLBACK: nada se guarda
    throw error;
  } finally {
    connection.release();                        // siempre se devuelve al pool
  }
}
```

Se usa en: **crear venta** (cabecera + líneas + stock), **anular venta** (estado + devolución de stock) y **crear plan** (ítem + especialización).

### Control de concurrencia

| Problema | Ejemplo | Solución en este proyecto |
|----------|---------|---------------------------|
| **Sobreventa** (condición de carrera) | 2 cajeros venden el último celular a la vez | Backend: `SELECT … FOR UPDATE` (bloqueo **pesimista**) dentro de la transacción → el segundo recibe 409 |
| **Deadlock** | T1 bloquea A y espera B; T2 bloquea B y espera A | Backend: bloquear productos **ordenados por `ID_PRO`** |
| **Doble anulación** | 2 usuarios anulan la misma venta | Backend: `FOR UPDATE` en la venta + comprobar `ESTADO === 'REGISTRADA'` → 409 |
| **Doble envío** | doble clic en "Registrar" | Frontend: `exhaustMap` + botón deshabilitado; nunca se reintenta un POST |
| **Actualización perdida** | A y B editan el mismo producto; el último PUT pisa al primero | Frontend: control **optimista** `reemplazarSiNoCambio` (parcial; la versión completa está en [08](08-mejoras-backend.md)) |
| **Respuestas desordenadas** | la respuesta de "An" llega después que la de "Ana" | Frontend: `switchMap` + `AbortController` |
| **Datos viejos en pantalla** | el stock del select ya no es real | Frontend: recargar productos tras cada venta, 409 o anulación |

**Pesimista frente a optimista**

- *Pesimista*: "bloqueo antes, por si acaso" (`FOR UPDATE`). Es seguro, pero hace esperar a los demás. Se usa en operaciones cortas y críticas (stock).
- *Optimista*: "no bloqueo; al guardar compruebo que nadie cambió nada". No hace esperar, pero puede fallar y obligar a reintentar. Se usa en formularios que la persona tiene abiertos varios minutos.
