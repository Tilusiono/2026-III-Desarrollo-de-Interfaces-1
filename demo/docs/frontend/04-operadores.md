# 04 · Operadores: CRUD con campo inmutable

| Método | Endpoint | Body | Notas |
|--------|----------|------|-------|
| GET | `/api/operadores?nombre=&codigo=&activo=` | — | |
| GET | `/api/operadores/:id` | — | |
| POST | `/api/operadores` | `CODIGO* ('movistar'\|'claro'\|'entel'\|'bitel'), NOMBRE*, ACTIVO?` | `CODIGO` es UNIQUE → `409` |
| PUT | `/api/operadores/:id` | `NOMBRE*, ACTIVO?` | **sin `CODIGO`**: no se puede cambiar |
| PATCH | `/api/operadores/:id` | `NOMBRE?, ACTIVO?` | **sin `CODIGO`** |
| DELETE | `/api/operadores/:id` | — | `409` si tiene planes o ventas |

> ⚠️ Con los datos de ejemplo, los **4 códigos ya existen**, así que un POST siempre dará **409**. Es un buen caso para practicar el
> manejo de errores. Para probar un POST correcto, el código tendría que quedar libre (no se puede borrar un operador con planes).
>
> **Desactivar un operador** (`ACTIVO=false`) impide crear planes y ventas con él (`plan.service.js` y `venta.operator.js` lo comprueban).

---

## Paso 1 · Formulario

### 1.1 `operadores.html` (contenido de `<main>`)

```html
<main>
  <h1>Operadores</h1>
  <p id="mensaje" class="mensaje" role="status" aria-live="polite"></p>

  <form id="form-operador" data-titulo="Nuevo operador" novalidate>
    <fieldset>
      <legend>Nuevo operador</legend>
      <input type="hidden" name="id">
      <label>Código *
        <select name="CODIGO" required>
          <option value="">— Elige —</option>
          <option value="movistar">movistar</option>
          <option value="claro">claro</option>
          <option value="entel">entel</option>
          <option value="bitel">bitel</option>
        </select>
        <small data-error="CODIGO"></small>
      </label>
      <label>Nombre *
        <input name="NOMBRE" required minlength="2" maxlength="60">
        <small data-error="NOMBRE"></small>
      </label>
      <label><span><input name="ACTIVO" type="checkbox" checked> Activo</span></label>
      <div>
        <button type="submit">Guardar</button>
        <button type="button" id="cancelar">Cancelar</button>
      </div>
    </fieldset>
  </form>

  <form id="filtros" role="search">
    <fieldset>
      <legend>Buscar</legend>
      <label>Nombre <input name="nombre"></label>
      <label>Código
        <select name="codigo">
          <option value="">Todos</option><option>movistar</option><option>claro</option><option>entel</option><option>bitel</option>
        </select>
      </label>
      <label>Estado
        <select name="activo"><option value="">Todos</option><option value="true">Activos</option><option value="false">Inactivos</option></select>
      </label>
      <div><button type="reset">Limpiar</button></div>
    </fieldset>
  </form>

  <table>
    <thead><tr><th>ID</th><th>Código</th><th>Nombre</th><th>Activo</th><th>Acciones</th></tr></thead>
    <tbody id="tabla"></tbody>
  </table>
</main>
<!-- … dialog … -->
<script type="module" src="/src/operadores/operador.page.js"></script>
```

### 1.2 `src/operadores/operador.form.js`

```js
// src/operadores/operador.form.js
import { z } from 'zod';
import { FormBase } from '../utils/FormBase.js';

export const CODIGOS = ['movistar', 'claro', 'entel', 'bitel'];

export const esquemaOperador = z.object({
  CODIGO: z.enum(CODIGOS, { errorMap: () => ({ message: 'Elige un código válido' }) }),
  NOMBRE: z.string().trim().min(2, 'Mínimo 2 caracteres').max(60, 'Máximo 60 caracteres'),
  ACTIVO: z.boolean().optional(),
}).strict();

export const esquemaOperadorEdicion = esquemaOperador.omit({ CODIGO: true });

export class OperadorForm extends FormBase {
  constructor(form) { super(form, esquemaOperador); }

  validar() {
    return super.validar(this.editando ? esquemaOperadorEdicion : esquemaOperador);
  }

  leer() {
    const { CODIGO, NOMBRE, ACTIVO } = this.campos;
    const datos = { NOMBRE: NOMBRE.value.trim(), ACTIVO: ACTIVO.checked };
    if (!this.editando) datos.CODIGO = CODIGO.value;
    return datos;
  }

  escribir({ ID_OPERADOR, CODIGO, NOMBRE, ACTIVO }) {
    this.campos.namedItem('id').value = ID_OPERADOR;
    this.campos.CODIGO.value = CODIGO;
    this.campos.CODIGO.disabled = true; // inmutable: otros registros (planes) dependen de él
    this.campos.NOMBRE.value = NOMBRE;
    this.campos.ACTIVO.checked = Boolean(ACTIVO);
  }

  limpiar() {
    super.limpiar();
    this.campos.CODIGO.disabled = false;
  }
}
```

### 1.3 `src/operadores/operador.api.js`

```js
import { CrudApi } from '../api/CrudApi.js';

export class OperadorApi extends CrudApi {
  constructor() { super('operadores'); }
}
export const operadorApi = new OperadorApi();
```

---

## Paso 2 · GET

```js
// src/operadores/operador.page.js
import '../app.js';
import { operadorApi } from './operador.api.js';
import { OperadorForm } from './operador.form.js';
import { crearListado, alEnviar } from '../utils/reactivo.js';
import { confirmar } from '../utils/dialogo.js';
import { escapar, siNo, mensaje, mostrarError } from '../utils/dom.js';

const formulario = new OperadorForm(document.querySelector('#form-operador'));
const tabla = document.querySelector('#tabla');

const fila = ({ ID_OPERADOR, CODIGO, NOMBRE, ACTIVO }) => `
  <tr>
    <td>${ID_OPERADOR}</td><td><code>${escapar(CODIGO)}</code></td><td>${escapar(NOMBRE)}</td><td>${siNo(ACTIVO)}</td>
    <td>
      <button data-accion="editar" data-id="${ID_OPERADOR}">Editar</button>
      <button data-accion="estado" data-id="${ID_OPERADOR}" data-activo="${ACTIVO ? 1 : 0}">${ACTIVO ? 'Desactivar' : 'Activar'}</button>
      <button data-accion="eliminar" data-id="${ID_OPERADOR}" class="peligro">Eliminar</button>
    </td>
  </tr>`;

const listado = crearListado({
  formFiltros: document.querySelector('#filtros'),
  cargar: (filtros, signal) => operadorApi.listar(filtros, signal),
  render: (operadores) => {
    tabla.innerHTML = operadores.map(fila).join('') || '<tr><td colspan="5">Sin resultados</td></tr>';
  },
  onError: mostrarError,
});

const acciones = {
  async editar(id) { formulario.llenar(await operadorApi.obtener(id)); },
};

tabla.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const { accion, id } = boton.dataset;
  try { await acciones[accion](Number(id), boton); } catch (error) { mostrarError(error); }
});
```

---

## Paso 3 · POST

```js
// ---------- POST /api/operadores ----------
async function guardar() {
  const datos = formulario.validar();
  if (!datos) return;
  if (formulario.editando) return actualizarExistente(datos);

  const creado = await operadorApi.crear(datos);
  mensaje(`Operador #${creado.ID_OPERADOR} creado`);
  formulario.limpiar();
  listado.recargar();
}

alEnviar(formulario.form, guardar, (error) => {
  formulario.mostrarErrores(error.detalles);
  if (error.status === 409 && !error.concurrencia) {
    formulario.mostrarErrores([{ path: ['CODIGO'], message: 'Ya existe un operador con este código' }]);
    return mensaje('Código duplicado', 'error');
  }
  mostrarError(error);
});

document.querySelector('#cancelar').addEventListener('click', () => formulario.limpiar());
```

✅ Intenta crear `claro / Claro 2`: verás el 409 debajo del campo Código.

---

## Paso 4 · PUT y PATCH

```js
// ---------- PUT /api/operadores/:id  { NOMBRE, ACTIVO } ----------
async function actualizarExistente(datos) {
  const id = Number(formulario.id);
  try {
    await operadorApi.reemplazarSiNoCambio(id, formulario.original, datos);
  } catch (error) {
    if (error.concurrencia) formulario.llenar(await operadorApi.obtener(id));
    throw error;
  }
  mensaje(`Operador #${id} actualizado`);
  formulario.limpiar();
  listado.recargar();
}

// ---------- PATCH /api/operadores/:id  { ACTIVO } ----------
acciones.estado = async (id, boton) => {
  const activo = boton.dataset.activo === '1';
  if (activo && !(await confirmar('Al desactivarlo no se podrán crear planes ni ventas con este operador. ¿Continuar?'))) return;
  await operadorApi.actualizar(id, { ACTIVO: !activo });
  mensaje(`Operador #${id} ${activo ? 'desactivado' : 'activado'}`);
  listado.recargar();
};
```

✅ Renombra "Bitel" a "Bitel Perú" (PUT). Desactiva Entel (PATCH) y, en la guía de ventas, comprueba que ya no se puede vender con Entel.

---

## Paso 5 · DELETE

```js
// ---------- DELETE /api/operadores/:id ----------
acciones.eliminar = async (id) => {
  if (!(await confirmar(`¿Eliminar el operador #${id}?`))) return;
  try {
    await operadorApi.eliminar(id);
  } catch (error) {
    if (error.status === 409) return mensaje('Tiene planes o ventas asociados: desactívalo en su lugar.', 'error');
    throw error;
  }
  mensaje(`Operador #${id} eliminado`);
  if (Number(formulario.id) === id) formulario.limpiar();
  listado.recargar();
};
```

✅ Con los datos de ejemplo todos dan 409. El historial (ventas y planes) protege la integridad referencial.

Siguiente: [05-planes.md](05-planes.md)
