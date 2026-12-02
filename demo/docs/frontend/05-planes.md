# 05 · Planes: formulario dinámico por operador

Un **plan** (`OPERADOR_ITEM`) tiene datos comunes y **una especialización según el operador** (herencia en la BD):

| Operador | Tabla hija | Campos propios | Efecto en la venta |
|----------|-----------|----------------|--------------------|
| movistar | `OPERADOR_MOVISTAR` | `PLAN` (texto 2–80), `DESCUENTO_FIJO` (≥ 0) | informativo |
| claro | `OPERADOR_CLARO` | `PAQUETE` (texto 2–80), `PORCENTAJE_DESCUENTO` (0–100, entero) | informativo |
| entel | `OPERADOR_ENTEL` | `MESES_GARANTIA` (1–36), `COSTO_GARANTIA` (≥ 0) | **suma cargo** |
| bitel | `OPERADOR_BITEL` | `GB_BONO` (1–1000), `COSTO_ACTIVACION` (≥ 0) | **suma cargo** |

| Método | Endpoint | Body |
|--------|----------|------|
| GET | `/api/planes?nombre=&activo=` | — (sin paginación) |
| GET | `/api/planes/:id` | — |
| GET | `/api/{movistar\|claro\|entel\|bitel}/:id` | — (especialización, solo lectura) |
| POST | `/api/planes` | `ID_OPERADOR, NOMBRE` + campos del operador |
| PATCH | `/api/planes/:id/estado` | `{ ACTIVO: boolean }` |
| ~~PUT~~ / ~~DELETE~~ | **no existen** | Ver Pasos 4 y 5 |

> 🧠 **Transacción en el backend:** `POST /api/planes` inserta en `OPERADOR_ITEM` **y** en la tabla hija dentro de `transaction()`.
> Si falla la segunda inserción (por ejemplo, un CHECK), se hace `ROLLBACK` y no queda un plan "huérfano" sin especialización.

---

## Paso 1 · Formulario dinámico

### 1.1 `planes.html` (contenido de `<main>`)

```html
<main>
  <h1>Planes de operador</h1>
  <p id="mensaje" class="mensaje" role="status" aria-live="polite"></p>

  <form id="form-plan" data-titulo="Nuevo plan" novalidate>
    <fieldset>
      <legend>Nuevo plan</legend>
      <input type="hidden" name="id">
      <label>Operador *
        <select name="ID_OPERADOR" required><option value="">— Elige —</option></select>
        <small data-error="ID_OPERADOR"></small>
      </label>
      <label>Nombre comercial *
        <input name="NOMBRE" required minlength="2" maxlength="100" placeholder="Plan Plus Movistar">
        <small data-error="NOMBRE"></small>
      </label>
    </fieldset>

    <!-- Un fieldset por tipo: solo se muestra el del operador elegido -->
    <fieldset data-operador="movistar" class="oculto">
      <legend>Datos Movistar</legend>
      <label>Plan * <input name="PLAN" minlength="2" maxlength="80"><small data-error="PLAN"></small></label>
      <label>Descuento fijo (S/) * <input name="DESCUENTO_FIJO" type="number" min="0" step="0.01"><small data-error="DESCUENTO_FIJO"></small></label>
    </fieldset>
    <fieldset data-operador="claro" class="oculto">
      <legend>Datos Claro</legend>
      <label>Paquete * <input name="PAQUETE" minlength="2" maxlength="80"><small data-error="PAQUETE"></small></label>
      <label>% descuento * <input name="PORCENTAJE_DESCUENTO" type="number" min="0" max="100" step="1"><small data-error="PORCENTAJE_DESCUENTO"></small></label>
    </fieldset>
    <fieldset data-operador="entel" class="oculto">
      <legend>Datos Entel</legend>
      <label>Meses de garantía * <input name="MESES_GARANTIA" type="number" min="1" max="36" step="1"><small data-error="MESES_GARANTIA"></small></label>
      <label>Costo garantía (S/) * <input name="COSTO_GARANTIA" type="number" min="0" step="0.01"><small data-error="COSTO_GARANTIA"></small></label>
    </fieldset>
    <fieldset data-operador="bitel" class="oculto">
      <legend>Datos Bitel</legend>
      <label>GB de bono * <input name="GB_BONO" type="number" min="1" max="1000" step="1"><small data-error="GB_BONO"></small></label>
      <label>Costo activación (S/) * <input name="COSTO_ACTIVACION" type="number" min="0" step="0.01"><small data-error="COSTO_ACTIVACION"></small></label>
    </fieldset>

    <p><button type="submit">Crear plan</button> <button type="reset">Limpiar</button></p>
  </form>

  <form id="filtros" role="search">
    <fieldset>
      <legend>Buscar</legend>
      <label>Nombre <input name="nombre"></label>
      <label>Operador (filtro en cliente)
        <select name="operador"><option value="">Todos</option><option>movistar</option><option>claro</option><option>entel</option><option>bitel</option></select>
      </label>
      <label>Estado
        <select name="activo"><option value="">Todos</option><option value="true">Activos</option><option value="false">Inactivos</option></select>
      </label>
    </fieldset>
  </form>

  <table>
    <thead><tr><th>ID</th><th>Operador</th><th>Nombre</th><th>Activo</th><th>Acciones</th></tr></thead>
    <tbody id="tabla"></tbody>
  </table>

  <section id="detalle" class="oculto">
    <h2>Detalle del plan</h2>
    <dl id="detalle-datos"></dl>
  </section>
</main>
<!-- … dialog … -->
<script type="module" src="/src/planes/plan.page.js"></script>
```

### 1.2 `src/planes/plan.form.js`: esquema compuesto

```js
// src/planes/plan.form.js
import { z } from 'zod';
import { FormBase } from '../utils/FormBase.js';
import { numero } from '../utils/dom.js';

const base = z.object({
  ID_OPERADOR: z.number({ invalid_type_error: 'Elige un operador' }).int().positive(),
  NOMBRE: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
});

const requerido = { invalid_type_error: 'Campo requerido' };

// Igual que `detalles` en plan.service.js
export const DETALLES = {
  movistar: z.object({
    PLAN: z.string().trim().min(2, 'Mínimo 2 caracteres').max(80),
    DESCUENTO_FIJO: z.number(requerido).nonnegative('No puede ser negativo'),
  }),
  claro: z.object({
    PAQUETE: z.string().trim().min(2, 'Mínimo 2 caracteres').max(80),
    PORCENTAJE_DESCUENTO: z.number(requerido).int('Entero').min(0).max(100, 'Máximo 100'),
  }),
  entel: z.object({
    MESES_GARANTIA: z.number(requerido).int().min(1, 'Mínimo 1').max(36, 'Máximo 36'),
    COSTO_GARANTIA: z.number(requerido).nonnegative(),
  }),
  bitel: z.object({
    GB_BONO: z.number(requerido).int().min(1).max(1000, 'Máximo 1000'),
    COSTO_ACTIVACION: z.number(requerido).nonnegative(),
  }),
};

/** Esquema = base + especialización del operador elegido. */
export const esquemaPlan = (codigo) =>
  (codigo ? base.extend(DETALLES[codigo].shape) : base).strict();

export class PlanForm extends FormBase {
  constructor(form) { super(form, esquemaPlan(null)); }

  /** El código del operador viaja en data-codigo de la <option> seleccionada. */
  get codigo() {
    return this.campos.ID_OPERADOR.selectedOptions[0]?.dataset.codigo ?? null;
  }

  validar() { return super.validar(esquemaPlan(this.codigo)); }

  leer() {
    const { ID_OPERADOR, NOMBRE } = this.campos;
    const datos = { ID_OPERADOR: numero(ID_OPERADOR.value), NOMBRE: NOMBRE.value.trim() };
    if (!this.codigo) return datos;
    // Solo se leen los campos del operador elegido (Object.keys del shape de Zod).
    for (const campo of Object.keys(DETALLES[this.codigo].shape)) {
      const input = this.campos.namedItem(campo);
      datos[campo] = input.type === 'number' ? numero(input.value) : input.value.trim();
    }
    return datos;
  }

  /** Muestra el fieldset del operador y oculta los demás. */
  mostrarCamposDe(codigo) {
    this.form.querySelectorAll('fieldset[data-operador]').forEach((fieldset) => {
      fieldset.classList.toggle('oculto', fieldset.dataset.operador !== codigo);
    });
  }
}
```

### 1.3 `src/planes/plan.api.js`

```js
// src/planes/plan.api.js
import { CrudApi } from '../api/CrudApi.js';
import { request } from '../api/http.js';

export class PlanApi extends CrudApi {
  constructor() { super('planes'); }

  /** PATCH /api/planes/:id/estado */
  cambiarEstado(id, ACTIVO) {
    return request(`${this.ruta}/${id}/estado`, { method: 'PATCH', body: { ACTIVO } });
  }

  /** GET /api/{codigo}/:id → datos de la tabla hija */
  especializacion(codigo, id, signal) {
    return request(`/${codigo}/${id}`, { signal });
  }
}
export const planApi = new PlanApi();
```

---

## Paso 2 · GET (lista, filtro en cliente y detalle encadenado)

```js
// src/planes/plan.page.js
import '../app.js';
import { fromEvent, map, startWith } from 'rxjs';
import { planApi } from './plan.api.js';
import { operadorApi } from '../operadores/operador.api.js';
import { PlanForm } from './plan.form.js';
import { crearListado, alEnviar } from '../utils/reactivo.js';
import { confirmar } from '../utils/dialogo.js';
import { escapar, siNo, mensaje, mostrarError } from '../utils/dom.js';

const formulario = new PlanForm(document.querySelector('#form-plan'));
const tabla = document.querySelector('#tabla');

// Reactivo: cada cambio de operador → se muestra su fieldset.
fromEvent(formulario.campos.ID_OPERADOR, 'change')
  .pipe(map(() => formulario.codigo), startWith(null))
  .subscribe((codigo) => formulario.mostrarCamposDe(codigo));
formulario.form.addEventListener('reset', () => setTimeout(() => formulario.mostrarCamposDe(null)));

async function cargarOperadores() {
  const operadores = await operadorApi.listar({ activo: 'true' });
  formulario.campos.ID_OPERADOR.innerHTML = '<option value="">— Elige —</option>' +
    operadores.map(({ ID_OPERADOR, CODIGO, NOMBRE }) =>
      `<option value="${ID_OPERADOR}" data-codigo="${escapar(CODIGO)}">${escapar(NOMBRE)}</option>`).join('');
}

const fila = ({ ID_ITEM, OPERADOR, NOMBRE, ACTIVO }) => `
  <tr>
    <td>${ID_ITEM}</td><td>${escapar(OPERADOR)}</td><td>${escapar(NOMBRE)}</td><td>${siNo(ACTIVO)}</td>
    <td>
      <button data-accion="ver" data-id="${ID_ITEM}">Ver</button>
      <button data-accion="estado" data-id="${ID_ITEM}" data-activo="${ACTIVO ? 1 : 0}">${ACTIVO ? 'Desactivar' : 'Activar'}</button>
    </td>
  </tr>`;

const listado = crearListado({
  formFiltros: document.querySelector('#filtros'),
  // El backend no filtra por operador: se separa ese filtro (rest) y se aplica en el cliente.
  cargar: async ({ operador, ...filtrosApi }, signal) => {
    const planes = await planApi.listar(filtrosApi, signal);
    return operador ? planes.filter(({ CODIGO_OPERADOR }) => CODIGO_OPERADOR === operador) : planes;
  },
  render: (planes) => {
    tabla.innerHTML = planes.map(fila).join('') || '<tr><td colspan="5">Sin resultados</td></tr>';
  },
  onError: mostrarError,
});

const acciones = {
  // Dos GET ENCADENADOS: el segundo necesita CODIGO_OPERADOR, que llega en el primero (no se puede usar Promise.all).
  async ver(id) {
    const plan = await planApi.obtener(id);
    const { CODIGO_OPERADOR, ID_ITEM, NOMBRE, ACTIVO, ...resto } = await planApi.especializacion(plan.CODIGO_OPERADOR, id);
    const datos = { Operador: plan.OPERADOR, Nombre: NOMBRE, Activo: siNo(ACTIVO), ...resto };
    document.querySelector('#detalle-datos').innerHTML = Object.entries(datos)
      .map(([clave, valor]) => `<dt>${escapar(clave)}</dt><dd>${escapar(valor)}</dd>`).join('');
    document.querySelector('#detalle').classList.remove('oculto');
  },
};

tabla.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const { accion, id } = boton.dataset;
  try { await acciones[accion](Number(id), boton); } catch (error) { mostrarError(error); }
});

cargarOperadores().catch(mostrarError);
```

✅ Deben salir 16 planes. Filtra "entel" y pulsa **Ver** en "Garantía Entel 24 meses": aparecen `MESES_GARANTIA: 24` y `COSTO_GARANTIA: 120`.

---

## Paso 3 · POST

```js
// ---------- POST /api/planes ----------
async function guardar() {
  const datos = formulario.validar(); // esquema base + especialización
  if (!datos) return;
  const creado = await planApi.crear(datos);
  mensaje(`Plan #${creado.ID_ITEM} "${creado.NOMBRE}" creado`);
  formulario.form.reset();
  listado.recargar();
}

alEnviar(formulario.form, guardar, (error) => {
  formulario.mostrarErrores(error.detalles);
  mostrarError(error);
});
```

✅ Elige **Claro**: aparecen Paquete y %. Envía con `%= 150` y Zod lo frena. Crea "Paquete Estudiante Claro" / "Estudiante" / 12.

---

## Paso 4 · "PUT": no existe → `PATCH /:id/estado`

La API **no permite editar** un plan: las ventas pasadas lo referencian, y cambiar su descuento o costo alteraría la
interpretación del historial. Para cambiar condiciones se **crea un plan nuevo** y se **desactiva** el viejo.

```js
// ---------- PATCH /api/planes/:id/estado { ACTIVO } ----------
acciones.estado = async (id, boton) => {
  const activo = boton.dataset.activo === '1';
  await planApi.cambiarEstado(id, !activo);
  mensaje(`Plan #${id} ${activo ? 'desactivado' : 'activado'}`);
  listado.recargar();
};
```

## Paso 5 · "DELETE": no existe → baja lógica

Tampoco hay DELETE. **Desactivar es la baja lógica**: el plan deja de ofrecerse en ventas nuevas
(`venta.operator.js` exige `i.ACTIVO = 1`), pero sigue en el historial. Pide confirmación antes:

```js
// Reemplaza acciones.estado del Paso 4 por esta versión con confirmación al desactivar:
acciones.estado = async (id, boton) => {
  const activo = boton.dataset.activo === '1';
  if (activo && !(await confirmar(`¿Dar de baja el plan #${id}? No podrá usarse en ventas nuevas.`))) return;
  await planApi.cambiarEstado(id, !activo);
  mensaje(`Plan #${id} ${activo ? 'dado de baja' : 'reactivado'}`);
  listado.recargar();
};
```

> 🔎 Si llamas a `request('/planes/5', { method: 'DELETE' })`, la API responde **404 "Ruta no encontrada"**.
> Siempre revisa Swagger antes de suponer que un verbo existe.

Siguiente: [06-ventas.md](06-ventas.md)
