# 06 · Ventas: carrito, transacción y concurrencia

La pantalla más completa. Aquí se juntan **todos** los conceptos del temario.

| Método | Endpoint | Body / filtros |
|--------|----------|----------------|
| GET | `/api/ventas?cliente=&cajero=&operador=&estado=&desde=&hasta=&pagina=&limite=` | Lista con `CLIENTE`, `CAJERO`, `OPERADOR_NOMBRE`, `ITEM_NOMBRE` |
| GET | `/api/ventas/:id` | Cabecera + `detalles[]` (con `PRODUCTO`) |
| GET | `/api/detalles/:ventaId` · `/api/detalles/:ventaId/:productoId` | Solo lectura |
| POST | `/api/ventas` | ver abajo · `201` · `400` · `409` stock insuficiente |
| PATCH | `/api/ventas/:id/anular` | sin body · `409` si ya está anulada |
| ~~PUT~~ / ~~DELETE~~ | **no existen** | Ver Pasos 4 y 5 |

Body del POST (`venta.validation.js`):

```json
{
  "FK_COD_CLIENTE": 1,
  "FK_COD_CAJERO": 9,
  "ID_OPERADOR": 3,            // opcional; si va, también ID_ITEM_OPERADOR
  "ID_ITEM_OPERADOR": 12,
  "TASA_IMPUESTO": 18,         // opcional (por defecto 18)
  "OBSERVACION": "Mostrador",
  "detalles": [                // 1..100 líneas, sin productos repetidos
    { "ID_PRO": 21, "CANTIDAD": 1, "DESCUENTO": 0, "OBSERVACION": null }
  ]
}
```

**Lo que NO se envía:** precio, importes, subtotal ni total. **Los calcula el servidor** con el precio actual de la BD.
El frontend solo muestra una **vista previa** con la misma fórmula (`venta.pricing.js`).

### Qué hace el backend dentro de la transacción (`venta.service.js → crear`)

```
BEGIN
 ├─ ¿cliente y cajero existen y están activos?                    → si no, 400
 ├─ ¿plan activo del operador activo? → cargo (Entel/Bitel)       → si no, 400
 ├─ por cada producto, ORDENADO por ID_PRO:
 │     SELECT … FROM PRODUCTO WHERE PK_PRO=? FOR UPDATE   ← bloquea la fila
 │     ¿activo? ¿STOCK >= CANTIDAD?                               → si no, 400 / 409
 ├─ INSERT VENTA (totales calculados)
 ├─ INSERT DETALLE_VENTA + UPDATE PRODUCTO SET STOCK = STOCK - n  (por línea)
COMMIT            ← cualquier error en medio → ROLLBACK: no queda nada a medias
```

- `FOR UPDATE`: dos cajeros que venden el último celular **a la vez** no pueden pasar ambos la comprobación de stock. El segundo espera el bloqueo, ve stock 0 y recibe 409.
- **Ordenar por `ID_PRO`**: todas las transacciones bloquean las filas en el mismo orden, y así se evitan *deadlocks*.

---

## Paso 1 · Formulario (cabecera + líneas + totales reactivos)

### 1.1 `ventas.html` (contenido de `<main>`)

```html
<main>
  <h1>Ventas</h1>
  <p id="mensaje" class="mensaje" role="status" aria-live="polite"></p>

  <form id="form-venta" data-titulo="Nueva venta" novalidate>
    <input type="hidden" name="id">
    <fieldset>
      <legend>Nueva venta</legend>
      <label>Cliente * <select name="FK_COD_CLIENTE" required></select><small data-error="FK_COD_CLIENTE"></small></label>
      <label>Cajero * <select name="FK_COD_CAJERO" required></select><small data-error="FK_COD_CAJERO"></small></label>
      <label>Operador <select name="ID_OPERADOR"></select><small data-error="ID_OPERADOR"></small></label>
      <label>Plan <select name="ID_ITEM_OPERADOR" disabled></select><small data-error="ID_ITEM_OPERADOR"></small></label>
      <label>IGV (%) <input name="TASA_IMPUESTO" type="number" min="0" max="100" step="0.01" value="18"><small data-error="TASA_IMPUESTO"></small></label>
      <label style="grid-column: 1 / -1">Observación <textarea name="OBSERVACION" maxlength="500" rows="2"></textarea></label>
    </fieldset>

    <!-- Las líneas NO son un <form> aparte (no se pueden anidar formularios) -->
    <fieldset id="linea">
      <legend>Agregar producto</legend>
      <label>Producto <select id="linea-producto"></select></label>
      <label>Cantidad <input id="linea-cantidad" type="number" min="1" step="1" value="1"></label>
      <label>Descuento (S/) <input id="linea-descuento" type="number" min="0" step="0.01" value="0"></label>
      <label>Observación <input id="linea-observacion" maxlength="500"></label>
      <div><button type="button" id="agregar">Agregar</button></div>
      <small data-error="linea" style="grid-column: 1 / -1"></small>
    </fieldset>

    <table>
      <thead><tr><th>Producto</th><th>Precio</th><th>Cant.</th><th>Desc.</th><th>Importe</th><th></th></tr></thead>
      <tbody id="carrito"></tbody>
      <tfoot id="totales"></tfoot>
    </table>
    <small data-error="detalles"></small>

    <p><button type="submit">Registrar venta</button> <button type="button" id="cancelar">Vaciar</button></p>
  </form>

  <form id="filtros" role="search">
    <fieldset>
      <legend>Historial</legend>
      <label>Cliente <select name="cliente"></select></label>
      <label>Estado
        <select name="estado"><option value="">Todos</option><option>REGISTRADA</option><option>ANULADA</option></select>
      </label>
      <label>Desde <input name="desde" type="date"></label>
      <label>Hasta <input name="hasta" type="date"></label>
      <label>Por página <input name="limite" type="number" min="1" max="100" value="20"></label>
    </fieldset>
  </form>

  <table>
    <thead><tr><th>#</th><th>Fecha</th><th>Cliente</th><th>Cajero</th><th>Operador / plan</th><th>Total</th><th>Estado</th><th></th></tr></thead>
    <tbody id="tabla"></tbody>
  </table>

  <section id="detalle" class="oculto">
    <h2 id="detalle-titulo"></h2>
    <table>
      <thead><tr><th>Producto</th><th>Cant.</th><th>Precio</th><th>Desc.</th><th>Importe</th></tr></thead>
      <tbody id="detalle-lineas"></tbody>
      <tfoot id="detalle-totales"></tfoot>
    </table>
  </section>
</main>
<!-- … dialog … -->
<script type="module" src="/src/ventas/venta.page.js"></script>
```

### 1.2 `src/ventas/venta.calculo.js`: misma fórmula que `venta.pricing.js`

```js
// src/ventas/venta.calculo.js
// Se trabaja en CÉNTIMOS (enteros) para evitar errores de coma flotante: 0.1 + 0.2 !== 0.3
const centimos = (valor) => Math.round(Number(valor) * 100 + Number.EPSILON);
const soles = (c) => Number((c / 100).toFixed(2));

export const importeLinea = ({ precio, CANTIDAD, DESCUENTO = 0 }) =>
  soles(centimos(precio) * CANTIDAD - centimos(DESCUENTO));

export function calcularTotales(lineas, cargo = 0, tasa = 18) {
  const subtotal = lineas.reduce((suma, { precio, CANTIDAD }) => suma + centimos(precio) * CANTIDAD, 0);
  const descuento = lineas.reduce((suma, { DESCUENTO }) => suma + centimos(DESCUENTO), 0);
  const base = subtotal - descuento + centimos(cargo);
  const impuesto = Math.round((base * tasa) / 100);
  return {
    subtotal: soles(subtotal),
    descuento: soles(descuento),
    cargo: soles(centimos(cargo)),
    impuesto: soles(impuesto),
    total: soles(base + impuesto),
  };
}
```

### 1.3 `src/ventas/venta.form.js`

```js
// src/ventas/venta.form.js
import { z } from 'zod';
import { FormBase } from '../utils/FormBase.js';
import { numero, texto } from '../utils/dom.js';

export const esquemaLinea = z.object({
  ID_PRO: z.number({ invalid_type_error: 'Elige un producto' }).int().positive(),
  CANTIDAD: z.number({ invalid_type_error: 'Cantidad requerida' }).int('Debe ser entero').positive('Mínimo 1'),
  DESCUENTO: z.number().nonnegative('El descuento no puede ser negativo').default(0),
  OBSERVACION: z.string().max(500).nullable().optional(),
}).strict();

const id = (mensaje) => z.number({ invalid_type_error: mensaje }).int().positive();

export const esquemaVenta = z.object({
  FK_COD_CLIENTE: id('Elige un cliente'),
  FK_COD_CAJERO: id('Elige un cajero'),
  ID_OPERADOR: z.number().int().positive().nullable().optional(),
  ID_ITEM_OPERADOR: z.number().int().positive().nullable().optional(),
  TASA_IMPUESTO: z.number().min(0, 'Entre 0 y 100').max(100, 'Entre 0 y 100').default(18),
  OBSERVACION: z.string().max(500).nullable().optional(),
  detalles: z.array(esquemaLinea).min(1, 'Agrega al menos un producto').max(100, 'Máximo 100 líneas'),
}).strict()
  // Mismas reglas de negocio que validateSale() del backend:
  .refine(({ ID_OPERADOR, ID_ITEM_OPERADOR }) => (ID_OPERADOR == null) === (ID_ITEM_OPERADOR == null), {
    message: 'Si eliges operador, elige también el plan', path: ['ID_ITEM_OPERADOR'],
  })
  .refine(({ detalles }) => new Set(detalles.map(({ ID_PRO }) => ID_PRO)).size === detalles.length, {
    message: 'No repitas productos', path: ['detalles'],
  });

export class VentaForm extends FormBase {
  /** El carrito (BehaviorSubject) se inyecta por constructor, igual que en el backend. */
  constructor(form, carrito$) {
    super(form, esquemaVenta);
    this.carrito$ = carrito$;
  }

  leer() {
    const { FK_COD_CLIENTE, FK_COD_CAJERO, ID_OPERADOR, ID_ITEM_OPERADOR, TASA_IMPUESTO, OBSERVACION } = this.campos;
    return {
      FK_COD_CLIENTE: numero(FK_COD_CLIENTE.value),
      FK_COD_CAJERO: numero(FK_COD_CAJERO.value),
      ID_OPERADOR: numero(ID_OPERADOR.value),
      ID_ITEM_OPERADOR: numero(ID_ITEM_OPERADOR.value),
      TASA_IMPUESTO: numero(TASA_IMPUESTO.value) ?? undefined,
      OBSERVACION: texto(OBSERVACION.value),
      // Solo los campos que acepta la API (precio y nombre son para la vista, no se envían).
      detalles: this.carrito$.value.map(({ ID_PRO, CANTIDAD, DESCUENTO, OBSERVACION: obs }) =>
        ({ ID_PRO, CANTIDAD, DESCUENTO, OBSERVACION: obs })),
    };
  }
}
```

### 1.4 `src/ventas/venta.api.js`

```js
// src/ventas/venta.api.js
import { CrudApi } from '../api/CrudApi.js';
import { request } from '../api/http.js';

export class VentaApi extends CrudApi {
  constructor() { super('ventas'); }

  /** PATCH /api/ventas/:id/anular (transaccional en el backend) */
  anular(id) { return request(`${this.ruta}/${id}/anular`, { method: 'PATCH' }); }

  /** GET /api/detalles/:ventaId (alternativa de solo lectura) */
  detalles(id, signal) { return request(`/detalles/${id}`, { signal }); }
}
export const ventaApi = new VentaApi();
```

### 1.5 `src/ventas/venta.page.js`: catálogos, carrito y totales

```js
// src/ventas/venta.page.js
import '../app.js';
import { BehaviorSubject, combineLatest, fromEvent, map, startWith, switchMap, of, catchError } from 'rxjs';
import { ventaApi } from './venta.api.js';
import { usuarioApi } from '../usuarios/usuario.api.js';
import { productoApi } from '../productos/producto.api.js';
import { operadorApi } from '../operadores/operador.api.js';
import { planApi } from '../planes/plan.api.js';
import { VentaForm, esquemaLinea } from './venta.form.js';
import { calcularTotales, importeLinea } from './venta.calculo.js';
import { crearListado, alEnviar, desdeApi } from '../utils/reactivo.js';
import { confirmar } from '../utils/dialogo.js';
import { escapar, numero, texto, moneda, fechaISO, mensaje, mostrarError } from '../utils/dom.js';

// ---------- Estado ----------
const carrito$ = new BehaviorSubject([]); // líneas: { ID_PRO, CANTIDAD, DESCUENTO, OBSERVACION, nombre, precio }
const formulario = new VentaForm(document.querySelector('#form-venta'), carrito$);
const { campos } = formulario;
const $ = (selector) => document.querySelector(selector);
let productos = new Map(); // ID_PRO → producto con su STOCK actual
let planes = [];

const opciones = (lista, valor, etiqueta, primera) =>
  `<option value="">${primera}</option>` +
  lista.map((item) => `<option value="${item[valor]}">${escapar(etiqueta(item))}</option>`).join('');

// ---------- Catálogos: 4 GET en PARALELO con Promise.all ----------
async function cargarProductos() {
  const lista = await productoApi.listar({ activo: 'true', limite: 100 });
  productos = new Map(lista.map((p) => [p.PK_PRO, p]));
  $('#linea-producto').innerHTML = opciones(lista, 'PK_PRO',
    ({ NOM, PREC, STOCK }) => `${NOM} — ${moneda(PREC)} (stock ${STOCK})`, '— Producto —');
}

async function cargarCatalogos() {
  const [usuarios, , operadores, listaPlanes] = await Promise.all([ // el hueco ", ," ignora el 2.º resultado
    usuarioApi.listar({ activo: 'true', limite: 100 }),
    cargarProductos(),
    operadorApi.listar({ activo: 'true' }),
    planApi.listar({ activo: 'true' }),
  ]);
  const nombre = ({ NOM, APE }) => `${NOM} ${APE}`;
  campos.FK_COD_CLIENTE.innerHTML = opciones(usuarios, 'PK_COD_USU', nombre, '— Cliente —');
  campos.FK_COD_CAJERO.innerHTML = opciones(usuarios, 'PK_COD_USU', nombre, '— Cajero —');
  $('#filtros').elements.cliente.innerHTML = opciones(usuarios, 'PK_COD_USU', nombre, 'Todos');
  campos.ID_OPERADOR.innerHTML = opciones(operadores, 'ID_OPERADOR', ({ NOMBRE }) => NOMBRE, 'Sin operador');
  planes = listaPlanes;
}

// ---------- Reactivo: operador → planes de ese operador ----------
fromEvent(campos.ID_OPERADOR, 'change')
  .pipe(map(() => numero(campos.ID_OPERADOR.value)), startWith(null))
  .subscribe((idOperador) => {
    const delOperador = planes.filter(({ ID_OPERADOR }) => ID_OPERADOR === idOperador);
    campos.ID_ITEM_OPERADOR.innerHTML = opciones(delOperador, 'ID_ITEM', ({ NOMBRE }) => NOMBRE,
      idOperador ? '— Elige plan —' : '—');
    campos.ID_ITEM_OPERADOR.disabled = !idOperador;
    campos.ID_ITEM_OPERADOR.dispatchEvent(new Event('change'));
  });

// ---------- Reactivo: plan → cargo (Entel/Bitel) con switchMap (cancela la consulta anterior) ----------
const cargo$ = fromEvent(campos.ID_ITEM_OPERADOR, 'change').pipe(
  map(() => planes.find(({ ID_ITEM }) => ID_ITEM === numero(campos.ID_ITEM_OPERADOR.value))),
  switchMap((plan) => {
    if (!plan) return of(0);
    return desdeApi((signal) => planApi.especializacion(plan.CODIGO_OPERADOR, plan.ID_ITEM, signal)).pipe(
      // Desestructuración con valores por defecto: Movistar/Claro no traen estos campos → 0
      map(({ COSTO_GARANTIA = 0, COSTO_ACTIVACION = 0 }) => Number(COSTO_GARANTIA) + Number(COSTO_ACTIVACION)),
      catchError((error) => { mostrarError(error); return of(0); }),
    );
  }),
  startWith(0),
);

const tasa$ = fromEvent(campos.TASA_IMPUESTO, 'input').pipe(
  map(() => numero(campos.TASA_IMPUESTO.value) ?? 0),
  startWith(18),
);

// ---------- Reactivo: cualquier cambio en carrito, cargo o tasa → se recalcula y se pinta ----------
let totalesVista = null;
combineLatest([carrito$, cargo$, tasa$]).subscribe(([lineas, cargo, tasa]) => {
  $('#carrito').innerHTML = lineas.map((linea) => `
    <tr>
      <td>${escapar(linea.nombre)}</td><td>${moneda(linea.precio)}</td><td>${linea.CANTIDAD}</td>
      <td>${moneda(linea.DESCUENTO)}</td><td>${moneda(importeLinea(linea))}</td>
      <td><button type="button" data-quitar="${linea.ID_PRO}">✕</button></td>
    </tr>`).join('') || '<tr><td colspan="6">Carrito vacío</td></tr>';

  totalesVista = calcularTotales(lineas, cargo, tasa);
  const { subtotal, descuento, cargo: cargoOp, impuesto, total } = totalesVista;
  $('#totales').innerHTML = `
    <tr><td colspan="4">Subtotal</td><td>${moneda(subtotal)}</td></tr>
    <tr><td colspan="4">Descuentos</td><td>-${moneda(descuento)}</td></tr>
    <tr><td colspan="4">Cargo operador</td><td>${moneda(cargoOp)}</td></tr>
    <tr><td colspan="4">IGV (${tasa}%)</td><td>${moneda(impuesto)}</td></tr>
    <tr><th colspan="4">Total (vista previa)</th><th>${moneda(total)}</th></tr>`;
});

// ---------- Agregar línea (validación de la línea + stock conocido) ----------
$('#agregar').addEventListener('click', () => {
  const error = $('[data-error="linea"]');
  const ID_PRO = numero($('#linea-producto').value);
  const resultado = esquemaLinea.safeParse({
    ID_PRO,
    CANTIDAD: numero($('#linea-cantidad').value),
    DESCUENTO: numero($('#linea-descuento').value) ?? 0,
    OBSERVACION: texto($('#linea-observacion').value),
  });
  if (!resultado.success) { error.textContent = resultado.error.issues[0].message; return; }

  const { data } = resultado;
  const producto = productos.get(ID_PRO);
  const actual = carrito$.value;
  const existente = actual.find((linea) => linea.ID_PRO === ID_PRO);
  const CANTIDAD = data.CANTIDAD + (existente?.CANTIDAD ?? 0); // mismo producto → se suma (la API no acepta repetidos)
  const DESCUENTO = data.DESCUENTO + (existente?.DESCUENTO ?? 0);

  if (CANTIDAD > producto.STOCK) { error.textContent = `Stock insuficiente: quedan ${producto.STOCK}`; return; }
  if (DESCUENTO > producto.PREC * CANTIDAD) { error.textContent = 'El descuento supera el importe de la línea'; return; }

  error.textContent = '';
  const nueva = { ...data, CANTIDAD, DESCUENTO, nombre: producto.NOM, precio: producto.PREC }; // spread
  // Inmutabilidad: se emite un ARRAY NUEVO → combineLatest recalcula los totales.
  carrito$.next(existente ? actual.map((linea) => (linea.ID_PRO === ID_PRO ? nueva : linea)) : [...actual, nueva]);
});

$('#carrito').addEventListener('click', (evento) => {
  const id = Number(evento.target.dataset.quitar);
  if (id) carrito$.next(carrito$.value.filter(({ ID_PRO }) => ID_PRO !== id));
});

function reiniciarFormulario() {
  carrito$.next([]);
  formulario.limpiar();
  campos.ID_OPERADOR.dispatchEvent(new Event('change'));
  campos.TASA_IMPUESTO.dispatchEvent(new Event('input'));
}
$('#cancelar').addEventListener('click', reiniciarFormulario);
```

✅ Agrega "Celular de prueba" ×1. Elige **Entel → Garantía Entel 12 meses**: el cargo pasa a S/ 80 y el total se recalcula solo.
Intenta agregar más unidades que el stock y la línea se rechaza.

---

## Paso 2 · GET (historial y detalle)

Agrega al final de `venta.page.js`:

```js
// ---------- GET /api/ventas ----------
const fila = ({ PK_ID_VENTA, FECHA, HORA, CLIENTE, CAJERO, OPERADOR_NOMBRE, ITEM_NOMBRE, TOTAL, ESTADO }) => `
  <tr>
    <td>${PK_ID_VENTA}</td>
    <td>${fechaISO(FECHA)} ${escapar(HORA)}</td>
    <td>${escapar(CLIENTE)}</td>
    <td>${escapar(CAJERO)}</td>
    <td>${OPERADOR_NOMBRE ? `${escapar(OPERADOR_NOMBRE)} / ${escapar(ITEM_NOMBRE)}` : '—'}</td>
    <td>${moneda(TOTAL)}</td>
    <td>${ESTADO}</td>
    <td>
      <button data-accion="ver" data-id="${PK_ID_VENTA}">Ver</button>
      ${ESTADO === 'REGISTRADA' ? `<button data-accion="anular" data-id="${PK_ID_VENTA}" class="peligro">Anular</button>` : ''}
    </td>
  </tr>`;

const listado = crearListado({
  formFiltros: $('#filtros'),
  cargar: (filtros, signal) => ventaApi.listar(filtros, signal),
  render: (ventas) => { $('#tabla').innerHTML = ventas.map(fila).join('') || '<tr><td colspan="8">Sin ventas</td></tr>'; },
  onError: mostrarError,
});

// ---------- GET /api/ventas/:id (cabecera + detalles) ----------
const acciones = {
  async ver(id) {
    const { PK_ID_VENTA, ESTADO, detalles, SUBTOTAL, DESCUENTO, CARGO_OPERADOR, IMPUESTO, TOTAL } = await ventaApi.obtener(id);
    $('#detalle-titulo').textContent = `Venta #${PK_ID_VENTA} · ${ESTADO}`;
    $('#detalle-lineas').innerHTML = detalles.map(({ PRODUCTO, CANTIDAD, PRECIO, DESCUENTO: desc, IMPORTE }) =>
      `<tr><td>${escapar(PRODUCTO)}</td><td>${CANTIDAD}</td><td>${moneda(PRECIO)}</td><td>${moneda(desc)}</td><td>${moneda(IMPORTE)}</td></tr>`).join('');
    $('#detalle-totales').innerHTML = [
      ['Subtotal', SUBTOTAL], ['Descuento', DESCUENTO], ['Cargo operador', CARGO_OPERADOR], ['Impuesto', IMPUESTO], ['Total', TOTAL],
    ].map(([etiqueta, valor]) => `<tr><td colspan="4">${etiqueta}</td><td>${moneda(valor)}</td></tr>`).join('');
    $('#detalle').classList.remove('oculto');
    $('#detalle').scrollIntoView({ behavior: 'smooth' });
  },
};

$('#tabla').addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const { accion, id } = boton.dataset;
  try { await acciones[accion](Number(id), boton); } catch (error) { mostrarError(error); }
});

cargarCatalogos().catch(mostrarError);
```

✅ Deben salir las 10 ventas (la más reciente primero). Filtra por cliente "Ana Torres López" y verás las ventas #1 y #9.

---

## Paso 3 · POST (la venta es UNA transacción)

```js
// ---------- POST /api/ventas ----------
async function registrar() {
  const datos = formulario.validar(); // Zod: cabecera + líneas + reglas (operador/plan, sin repetidos)
  if (!datos) return;
  try {
    // UNA sola petición con TODA la venta: o se guarda completa o no se guarda nada (ROLLBACK).
    const venta = await ventaApi.crear(datos);
    const aviso = venta.TOTAL !== totalesVista.total ? ' (el precio cambió en el servidor; vale el total guardado)' : '';
    mensaje(`Venta #${venta.PK_ID_VENTA} registrada · Total ${moneda(venta.TOTAL)}${aviso}`);
    reiniciarFormulario();
    listado.recargar();
  } finally {
    // Haya éxito o 409, el stock cambió: se refresca el catálogo (sin bloquear el resultado).
    cargarProductos().catch(mostrarError);
  }
}

// exhaustMap: un doble clic NO crea dos ventas (la API no tiene clave de idempotencia).
alEnviar(formulario.form, registrar, (error) => {
  formulario.mostrarErrores(error.detalles);
  if (error.status === 409) {
    return mensaje(`${error.message}. Otro cajero vendió antes que tú: el stock se actualizó, ajusta el carrito.`, 'error');
  }
  mostrarError(error); // 400: cliente/cajero inactivo, plan inactivo, descuento excesivo…
});
```

✅ **Prueba de transacción y concurrencia** (dos pestañas = dos cajeros):

1. En Productos, crea "Último celular" con **stock 1**.
2. Pestaña A y pestaña B: agrega "Último celular" ×1 al carrito (las dos lo ven con stock 1).
3. Registra en A → **201**.
4. Registra en B → **409 "Stock insuficiente: producto X"**. El `SELECT … FOR UPDATE` lo impidió y el `ROLLBACK` evitó que quedara
   una venta sin detalle. El catálogo de B se recarga y muestra stock 0.

✅ **Prueba de atomicidad:** agrega dos productos y pon en uno un descuento mayor que su importe, saltándote la validación del cliente
(por ejemplo, enviándolo desde Swagger). El backend responde 400 y **no** se descuenta stock de ninguno de los dos.

---

## Paso 4 · "PUT": no existe → `PATCH /:id/anular`

Una venta **no se edita**: es un documento con valor contable. Si estaba mal, se **anula** y se registra otra.
La anulación también es **transaccional**: bloquea la venta (`FOR UPDATE`), devuelve el stock de cada línea y cambia `ESTADO='ANULADA'`.

```js
// ---------- PATCH /api/ventas/:id/anular ----------
acciones.anular = async (id) => {
  if (!(await confirmar(`¿Anular la venta #${id}? Se devolverá el stock de sus productos.`))) return;
  try {
    const venta = await ventaApi.anular(id);
    mensaje(`Venta #${venta.PK_ID_VENTA} anulada`);
  } catch (error) {
    // Dos usuarios anulando la misma venta a la vez: el segundo recibe 409.
    if (error.status === 409) mensaje('La venta ya estaba anulada (otro usuario se adelantó).', 'error');
    else throw error;
  } finally {
    listado.recargar();
    cargarProductos().catch(mostrarError);
  }
};
```

## Paso 5 · "DELETE": no existe → la anulación es la baja lógica

No se borran ventas: borrar perdería el historial y el stock no cuadraría. La venta anulada **sigue existiendo**
(filtra `Estado = ANULADA`) y ya no muestra el botón "Anular".

✅ **Prueba de concurrencia:** abre el historial en dos pestañas y pulsa "Anular" en la misma venta en ambas. Una dice "anulada" y la
otra recibe **409**. El stock se devuelve **una sola vez**.

---

### Resumen de conceptos en esta guía

| Concepto | Dónde |
|----------|-------|
| Desestructuración | `const [usuarios, , operadores, listaPlanes] = await Promise.all(…)`, `({ COSTO_GARANTIA = 0 })`, `const { data } = resultado` |
| Callbacks | delegación en `#carrito` y `#tabla`, `.map/.filter/.reduce` |
| Promesas | `Promise.all` (catálogos), `try/finally`, `cargarProductos().catch(…)` |
| Async/await | `registrar()`, `acciones.ver/anular` |
| Reactiva | `carrito$` (BehaviorSubject), `combineLatest` (totales), `switchMap` (cargo del plan), `exhaustMap` (envío) |
| Middleware | Todas las peticiones pasan por la cadena de `middlewares.js`; el POST **no** se reintenta |
| Formularios | cabecera + líneas, `refine` para reglas entre campos, errores del servidor en su campo |
| Transacciones / concurrencia | POST y anulación atómicos, `FOR UPDATE`, 409 de stock y anulación doble, refresco de stock |

Siguiente: [07-conceptos.md](07-conceptos.md)
