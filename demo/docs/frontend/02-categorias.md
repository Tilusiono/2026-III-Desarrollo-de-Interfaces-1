# 02 · Categorías: CRUD con clave manual

| Método | Endpoint | Body | Notas |
|--------|----------|------|-------|
| GET | `/api/categorias?descripcion=&activo=&pagina=&limite=` | — | |
| GET | `/api/categorias/:cat` | — | `404` si no existe |
| POST | `/api/categorias` | `CAT, DESCRIPCION, ACTIVO?` | **`CAT` lo escribe el usuario** (no es AUTO_INCREMENT) · `409` si se repite |
| PUT | `/api/categorias/:cat` | `DESCRIPCION, ACTIVO?` | **sin `CAT`**: el backend usa `esquema.omit({ CAT: true }).strict()` |
| PATCH | `/api/categorias/:cat` | subconjunto | `CAT` se acepta pero se ignora: mejor no enviarlo |
| DELETE | `/api/categorias/:cat` | — | `409` si tiene productos |

> Lo nuevo frente a usuarios: **el mismo formulario usa dos esquemas** (crear y editar) y el campo clave se bloquea al editar.

---

## Paso 1 · Formulario

### 1.1 `categorias.html`

Copia el `<nav>`, el `#mensaje`, el `<dialog id="confirmacion">` y la estructura de `usuarios.html`. Cambia `<main>` y el script:

```html
<main>
  <h1>Categorías</h1>
  <p id="mensaje" class="mensaje" role="status" aria-live="polite"></p>

  <form id="form-categoria" data-titulo="Nueva categoría" novalidate>
    <fieldset>
      <legend>Nueva categoría</legend>
      <input type="hidden" name="id">
      <label>Código (CAT) *
        <input name="CAT" type="number" min="1" step="1" required>
        <small data-error="CAT"></small>
      </label>
      <label>Descripción *
        <input name="DESCRIPCION" required minlength="2" maxlength="100">
        <small data-error="DESCRIPCION"></small>
      </label>
      <label><span><input name="ACTIVO" type="checkbox" checked> Activa</span></label>
      <div>
        <button type="submit">Guardar</button>
        <button type="button" id="cancelar">Cancelar</button>
      </div>
    </fieldset>
  </form>

  <form id="filtros" role="search">
    <fieldset>
      <legend>Buscar</legend>
      <label>Descripción <input name="descripcion"></label>
      <label>Estado
        <select name="activo">
          <option value="">Todas</option><option value="true">Activas</option><option value="false">Inactivas</option>
        </select>
      </label>
      <div><button type="reset">Limpiar</button></div>
    </fieldset>
  </form>

  <table>
    <thead><tr><th>CAT</th><th>Descripción</th><th>Activa</th><th>Acciones</th></tr></thead>
    <tbody id="tabla"></tbody>
  </table>
</main>
<!-- … dialog … -->
<script type="module" src="/src/categorias/categoria.page.js"></script>
```

### 1.2 `src/categorias/categoria.form.js`

```js
// src/categorias/categoria.form.js
import { z } from 'zod';
import { FormBase } from '../utils/FormBase.js';
import { numero } from '../utils/dom.js';

export const esquemaCategoria = z.object({
  CAT: z.number({ invalid_type_error: 'Escribe un código numérico' }).int('Debe ser entero').positive('Debe ser mayor que 0'),
  DESCRIPCION: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
  ACTIVO: z.boolean().optional(),
}).strict();

// Para PUT: mismo esquema SIN la clave (igual que en categoria.service.js).
export const esquemaCategoriaEdicion = esquemaCategoria.omit({ CAT: true });

export class CategoriaForm extends FormBase {
  constructor(form) { super(form, esquemaCategoria); }

  /** Elige el esquema según el modo. */
  validar() {
    return super.validar(this.editando ? esquemaCategoriaEdicion : esquemaCategoria);
  }

  leer() {
    const { CAT, DESCRIPCION, ACTIVO } = this.campos;
    const datos = { DESCRIPCION: DESCRIPCION.value.trim(), ACTIVO: ACTIVO.checked };
    if (!this.editando) datos.CAT = numero(CAT.value); // al editar NO se envía (strict → 400)
    return datos;
  }

  escribir({ CAT, DESCRIPCION, ACTIVO }) {
    this.campos.namedItem('id').value = CAT;
    this.campos.CAT.value = CAT;
    this.campos.CAT.disabled = true; // la clave primaria no se edita
    this.campos.DESCRIPCION.value = DESCRIPCION;
    this.campos.ACTIVO.checked = Boolean(ACTIVO);
  }

  limpiar() {
    super.limpiar();
    this.campos.CAT.disabled = false;
  }
}
```

### 1.3 `src/categorias/categoria.api.js`

```js
import { CrudApi } from '../api/CrudApi.js';

export class CategoriaApi extends CrudApi {
  constructor() { super('categorias'); }
}
export const categoriaApi = new CategoriaApi();
```

---

## Paso 2 · GET

`src/categorias/categoria.page.js`:

```js
// src/categorias/categoria.page.js
import '../app.js';
import { categoriaApi } from './categoria.api.js';
import { CategoriaForm } from './categoria.form.js';
import { crearListado, alEnviar } from '../utils/reactivo.js';
import { confirmar } from '../utils/dialogo.js';
import { escapar, siNo, mensaje, mostrarError } from '../utils/dom.js';

const formulario = new CategoriaForm(document.querySelector('#form-categoria'));
const tabla = document.querySelector('#tabla');

const fila = ({ CAT, DESCRIPCION, ACTIVO }) => `
  <tr>
    <td>${CAT}</td><td>${escapar(DESCRIPCION)}</td><td>${siNo(ACTIVO)}</td>
    <td>
      <button data-accion="editar" data-id="${CAT}">Editar</button>
      <button data-accion="estado" data-id="${CAT}" data-activo="${ACTIVO ? 1 : 0}">${ACTIVO ? 'Desactivar' : 'Activar'}</button>
      <button data-accion="eliminar" data-id="${CAT}" class="peligro">Eliminar</button>
    </td>
  </tr>`;

const listado = crearListado({
  formFiltros: document.querySelector('#filtros'),
  cargar: (filtros, signal) => categoriaApi.listar(filtros, signal),
  render: (categorias) => {
    tabla.innerHTML = categorias.map(fila).join('') || '<tr><td colspan="4">Sin resultados</td></tr>';
  },
  onError: mostrarError,
});

const acciones = {
  async editar(id) {
    formulario.llenar(await categoriaApi.obtener(id)); // GET /api/categorias/:cat
  },
};

tabla.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const { accion, id } = boton.dataset;
  try { await acciones[accion](Number(id), boton); } catch (error) { mostrarError(error); }
});
```

✅ Deben salir las 10 categorías. Al pulsar **Editar**, el campo CAT queda bloqueado.

---

## Paso 3 · POST

```js
// ---------- POST /api/categorias ----------
async function guardar() {
  const datos = formulario.validar();
  if (!datos) return;
  if (formulario.editando) return actualizarExistente(datos);

  const creada = await categoriaApi.crear(datos);
  mensaje(`Categoría ${creada.CAT} creada`);
  formulario.limpiar();
  listado.recargar();
}

alEnviar(formulario.form, guardar, (error) => {
  formulario.mostrarErrores(error.detalles);
  if (error.status === 409 && !error.concurrencia) {
    formulario.mostrarErrores([{ path: ['CAT'], message: 'Ese código ya existe' }]); // error 409 → campo concreto
    return mensaje('El código de categoría ya existe', 'error');
  }
  mostrarError(error);
});

document.querySelector('#cancelar').addEventListener('click', () => formulario.limpiar());
```

✅ Crea `CAT = 11`, "Gaming". Repite con `CAT = 11`: el error aparece **debajo del campo CAT**.

---

## Paso 4 · PUT y PATCH

```js
// ---------- PUT /api/categorias/:cat (body sin CAT) ----------
async function actualizarExistente(datos) {
  const id = Number(formulario.id);
  try {
    await categoriaApi.reemplazarSiNoCambio(id, formulario.original, datos);
  } catch (error) {
    if (error.concurrencia) formulario.llenar(await categoriaApi.obtener(id));
    throw error;
  }
  mensaje(`Categoría ${id} actualizada`);
  formulario.limpiar();
  listado.recargar();
}

// ---------- PATCH /api/categorias/:cat { ACTIVO } ----------
acciones.estado = async (id, boton) => {
  const activo = boton.dataset.activo === '1';
  await categoriaApi.actualizar(id, { ACTIVO: !activo });
  mensaje(`Categoría ${id} ${activo ? 'desactivada' : 'activada'}`);
  listado.recargar();
};
```

> 🔎 **Experimento:** en `leer()` quita el `if (!this.editando)` para que siempre se envíe `CAT`. Al guardar una edición, el backend
> responde **400 "Datos inválidos"** con `detalles[0].code = 'unrecognized_keys'`. Esto pasa por el `.strict()`.
> Deja el código como estaba.

---

## Paso 5 · DELETE

```js
// ---------- DELETE /api/categorias/:cat ----------
acciones.eliminar = async (id) => {
  if (!(await confirmar(`¿Eliminar la categoría ${id}?`))) return;
  try {
    await categoriaApi.eliminar(id);
  } catch (error) {
    if (error.status === 409) return mensaje('No se puede eliminar: tiene productos asociados. Desactívala.', 'error');
    throw error;
  }
  mensaje(`Categoría ${id} eliminada`);
  if (Number(formulario.id) === id) formulario.limpiar();
  listado.recargar();
};
```

✅ La categoría 1 → 409 (tiene productos). La categoría 11 que creaste → 204.

Siguiente: [03-productos.md](03-productos.md)
