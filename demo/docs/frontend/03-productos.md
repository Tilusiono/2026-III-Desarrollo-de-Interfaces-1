# 03 · Productos: CRUD con relación y paginación

| Método | Endpoint | Body / filtros |
|--------|----------|----------------|
| GET | `/api/productos` | `nombre, categoria, precioMin, precioMax, stockMin, stockMax, activo, pagina, limite (máx. 100)` |
| GET | `/api/productos/:id` | — |
| POST | `/api/productos` | `FK_CAT*, NOM*, PREC*, DESCRIPCION?, STOCK?, PESO_KG?, CALIFICACION? (0–5), ACTIVO?, FOTO_URL?` |
| PUT | `/api/productos/:id` | igual que POST |
| PATCH | `/api/productos/:id` | subconjunto |
| DELETE | `/api/productos/:id` | `409` si aparece en ventas |

> Lo nuevo: un **select alimentado por otra entidad** (categorías), **carga en paralelo con `Promise.all`**, campos numéricos
> opcionales (`null` frente a "no enviar") y **paginación**.
> El backend usa `decimalNumbers: true`, así que `PREC` llega como número.

---

## Paso 1 · Formulario

### 1.1 `productos.html` (contenido de `<main>`)

```html
<main>
  <h1>Productos</h1>
  <p id="mensaje" class="mensaje" role="status" aria-live="polite"></p>

  <form id="form-producto" data-titulo="Nuevo producto" novalidate>
    <fieldset>
      <legend>Nuevo producto</legend>
      <input type="hidden" name="id">
      <label>Categoría *
        <select name="FK_CAT" required><option value="">— Elige —</option></select>
        <small data-error="FK_CAT"></small>
      </label>
      <label>Nombre *
        <input name="NOM" required minlength="2" maxlength="100">
        <small data-error="NOM"></small>
      </label>
      <label>Precio (S/) *
        <input name="PREC" type="number" min="0" step="0.01" required>
        <small data-error="PREC"></small>
      </label>
      <label>Stock
        <input name="STOCK" type="number" min="0" step="1" placeholder="0">
        <small data-error="STOCK"></small>
      </label>
      <label>Peso (kg)
        <input name="PESO_KG" type="number" min="0" step="0.01">
        <small data-error="PESO_KG"></small>
      </label>
      <label>Calificación (0–5)
        <input name="CALIFICACION" type="number" min="0" max="5" step="0.1">
        <small data-error="CALIFICACION"></small>
      </label>
      <label>URL de foto
        <input name="FOTO_URL" maxlength="500" placeholder="/img/productos/…">
        <small data-error="FOTO_URL"></small>
      </label>
      <label style="grid-column: 1 / -1">Descripción
        <textarea name="DESCRIPCION" maxlength="500" rows="2"></textarea>
        <small data-error="DESCRIPCION"></small>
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
      <label>Categoría <select name="categoria"><option value="">Todas</option></select></label>
      <label>Precio mín. <input name="precioMin" type="number" min="0"></label>
      <label>Precio máx. <input name="precioMax" type="number" min="0"></label>
      <label>Stock mín. <input name="stockMin" type="number" min="0"></label>
      <label>Estado
        <select name="activo"><option value="">Todos</option><option value="true">Activos</option><option value="false">Inactivos</option></select>
      </label>
      <label>Por página <input name="limite" type="number" min="1" max="100" value="10"></label>
      <input type="hidden" name="pagina" value="1">
      <div><button type="reset">Limpiar</button></div>
    </fieldset>
  </form>

  <table>
    <thead><tr><th>ID</th><th>Producto</th><th>Categoría</th><th>Precio</th><th>Stock</th><th>Activo</th><th>Acciones</th></tr></thead>
    <tbody id="tabla"></tbody>
  </table>
  <p>
    <button type="button" id="anterior">« Anterior</button>
    Página <strong id="pagina-actual">1</strong>
    <button type="button" id="siguiente">Siguiente »</button>
  </p>
</main>
<!-- … dialog … -->
<script type="module" src="/src/productos/producto.page.js"></script>
```

### 1.2 `src/productos/producto.form.js`

```js
// src/productos/producto.form.js
import { z } from 'zod';
import { FormBase } from '../utils/FormBase.js';
import { texto, numero, escapar } from '../utils/dom.js';

export const esquemaProducto = z.object({
  FK_CAT: z.number({ invalid_type_error: 'Elige una categoría' }).int().positive(),
  NOM: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100),
  PREC: z.number({ invalid_type_error: 'Precio requerido' }).nonnegative('No puede ser negativo'),
  DESCRIPCION: z.string().max(500).nullable().optional(),
  STOCK: z.number().int('Debe ser entero').nonnegative('No puede ser negativo').optional(), // optional, NO nullable
  PESO_KG: z.number().nonnegative().nullable().optional(),
  CALIFICACION: z.number().min(0, 'Entre 0 y 5').max(5, 'Entre 0 y 5').nullable().optional(),
  ACTIVO: z.boolean().optional(),
  FOTO_URL: z.string().max(500).nullable().optional(),
}).strict();

export class ProductoForm extends FormBase {
  constructor(form) { super(form, esquemaProducto); }

  leer() {
    const { FK_CAT, NOM, PREC, DESCRIPCION, STOCK, PESO_KG, CALIFICACION, ACTIVO, FOTO_URL } = this.campos;
    return {
      FK_CAT: numero(FK_CAT.value),
      NOM: NOM.value.trim(),
      PREC: numero(PREC.value),
      DESCRIPCION: texto(DESCRIPCION.value),
      // STOCK no admite null: si está vacío NO se envía (undefined desaparece en JSON.stringify)
      STOCK: numero(STOCK.value) ?? undefined,
      PESO_KG: numero(PESO_KG.value),
      CALIFICACION: numero(CALIFICACION.value),
      ACTIVO: ACTIVO.checked,
      FOTO_URL: texto(FOTO_URL.value),
    };
  }

  escribir(producto) {
    const { PK_PRO, ACTIVO, ...resto } = producto; // desestructuración con REST: separa la clave y el booleano
    this.campos.namedItem('id').value = PK_PRO;
    for (const [campo, valor] of Object.entries(resto)) {
      const input = this.campos.namedItem(campo);
      if (input) input.value = valor ?? '';
    }
    this.campos.ACTIVO.checked = Boolean(ACTIVO);
  }

  /** Llena un <select> con categorías (callback de map para construir las opciones). */
  static opcionesCategorias(select, categorias, primera) {
    select.innerHTML = `<option value="">${primera}</option>` +
      categorias.map(({ CAT, DESCRIPCION }) => `<option value="${CAT}">${escapar(DESCRIPCION)}</option>`).join('');
  }
}
```

> `null` frente a `undefined`: `PESO_KG: null` **borra** el valor en la BD. `STOCK: undefined` **no se envía**, y en un PUT el backend
> conserva el valor actual ("Los campos opcionales no enviados mantienen su valor actual", README del backend).

### 1.3 `src/productos/producto.api.js`

```js
import { CrudApi } from '../api/CrudApi.js';

export class ProductoApi extends CrudApi {
  constructor() { super('productos'); }
}
export const productoApi = new ProductoApi();
```

---

## Paso 2 · GET (con catálogos en paralelo y paginación)

```js
// src/productos/producto.page.js
import '../app.js';
import { productoApi } from './producto.api.js';
import { categoriaApi } from '../categorias/categoria.api.js';
import { ProductoForm } from './producto.form.js';
import { crearListado, alEnviar } from '../utils/reactivo.js';
import { confirmar } from '../utils/dialogo.js';
import { escapar, siNo, moneda, mensaje, mostrarError } from '../utils/dom.js';

const formulario = new ProductoForm(document.querySelector('#form-producto'));
const formFiltros = document.querySelector('#filtros');
const tabla = document.querySelector('#tabla');
let nombreCategoria = new Map();
let listado;

const fila = ({ PK_PRO, NOM, FK_CAT, PREC, STOCK, ACTIVO }) => `
  <tr>
    <td>${PK_PRO}</td>
    <td>${escapar(NOM)}</td>
    <td>${escapar(nombreCategoria.get(FK_CAT) ?? FK_CAT)}</td>
    <td>${moneda(PREC)}</td>
    <td>${STOCK}</td>
    <td>${siNo(ACTIVO)}</td>
    <td>
      <button data-accion="editar" data-id="${PK_PRO}">Editar</button>
      <button data-accion="eliminar" data-id="${PK_PRO}" class="peligro">Eliminar</button>
    </td>
  </tr>`;

async function iniciar() {
  // Promise.all: las dos peticiones salen A LA VEZ; se espera a que terminen ambas.
  const [activas, todas] = await Promise.all([
    categoriaApi.listar({ activo: 'true', limite: 100 }), // para el formulario
    categoriaApi.listar({ limite: 100 }),                  // para filtros y nombres en la tabla
  ]);
  ProductoForm.opcionesCategorias(formulario.campos.FK_CAT, activas, '— Elige —');
  ProductoForm.opcionesCategorias(formFiltros.elements.categoria, todas, 'Todas');
  nombreCategoria = new Map(todas.map(({ CAT, DESCRIPCION }) => [CAT, DESCRIPCION]));

  listado = crearListado({
    formFiltros,
    cargar: (filtros, signal) => productoApi.listar(filtros, signal),
    render: (productos) => {
      tabla.innerHTML = productos.map(fila).join('') || '<tr><td colspan="7">Sin resultados</td></tr>';
      document.querySelector('#pagina-actual').textContent = formFiltros.elements.pagina.value;
      // La API no devuelve el total: si llegan menos filas que el límite, no hay página siguiente.
      document.querySelector('#siguiente').disabled = productos.length < Number(formFiltros.elements.limite.value);
      document.querySelector('#anterior').disabled = Number(formFiltros.elements.pagina.value) <= 1;
    },
    onError: mostrarError,
  });
}

// Paginación: se cambia el input oculto y se lanza un evento 'input' → el flujo reactivo vuelve a pedir.
function irAPagina(delta) {
  const pagina = formFiltros.elements.pagina;
  pagina.value = Math.max(1, Number(pagina.value) + delta);
  formFiltros.dispatchEvent(new Event('input'));
}
document.querySelector('#anterior').addEventListener('click', () => irAPagina(-1));
document.querySelector('#siguiente').addEventListener('click', () => irAPagina(+1));
// Al cambiar un filtro se vuelve a la página 1.
formFiltros.addEventListener('change', (evento) => {
  if (evento.target.name !== 'pagina') formFiltros.elements.pagina.value = 1;
});

const acciones = {
  async editar(id) {
    formulario.llenar(await productoApi.obtener(id));
    formulario.form.scrollIntoView({ behavior: 'smooth' });
  },
};

tabla.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const { accion, id } = boton.dataset;
  try { await acciones[accion](Number(id), boton); } catch (error) { mostrarError(error); }
});

iniciar().catch(mostrarError); // promesa de nivel superior: se maneja su error
```

> ⚠️ El botón Reset no restablece `pagina` porque es `hidden`. Si quieres, añade `formFiltros.addEventListener('reset', () => { formFiltros.elements.pagina.value = 1; })`.

✅ Con "Por página" = 10 hay 3 páginas (21 productos). Filtra `Categoría = Monitores` y `Precio mín. = 600`.

---

## Paso 3 · POST

```js
// ---------- POST /api/productos ----------
async function guardar() {
  const datos = formulario.validar();
  if (!datos) return;
  if (formulario.editando) return actualizarExistente(datos);

  const creado = await productoApi.crear(datos);
  mensaje(`Producto #${creado.PK_PRO} creado`);
  formulario.limpiar();
  listado.recargar();
}

alEnviar(formulario.form, guardar, (error) => {
  formulario.mostrarErrores(error.detalles);
  if (error.status === 400 && error.message === 'Referencia inexistente') {
    formulario.mostrarErrores([{ path: ['FK_CAT'], message: 'La categoría ya no existe' }]); // FK violada
  }
  mostrarError(error);
});

document.querySelector('#cancelar').addEventListener('click', () => formulario.limpiar());
```

✅ Prueba con `Calificación = 7`: Zod lo frena en el cliente. Crea "Router WiFi 6", categoría Redes, S/ 250, stock 5.

---

## Paso 4 · PUT

```js
// ---------- PUT /api/productos/:id ----------
async function actualizarExistente(datos) {
  const id = Number(formulario.id);
  try {
    await productoApi.reemplazarSiNoCambio(id, formulario.original, datos);
  } catch (error) {
    if (error.concurrencia) formulario.llenar(await productoApi.obtener(id));
    throw error;
  }
  mensaje(`Producto #${id} actualizado`);
  formulario.limpiar();
  listado.recargar();
}
```

> 🧠 **Concurrencia real con ventas:** si editas el producto 5 y, mientras tanto, alguien registra una venta con ese producto, su
> `STOCK` baja. El control optimista lo detecta (el registro cambió) y evita que tu PUT **devuelva el stock al valor viejo**.
> Este es el clásico problema de la *actualización perdida* (lost update).

---

## Paso 5 · DELETE

```js
// ---------- DELETE /api/productos/:id ----------
acciones.eliminar = async (id) => {
  if (!(await confirmar(`¿Eliminar el producto #${id}?`))) return;
  try {
    await productoApi.eliminar(id);
  } catch (error) {
    if (error.status === 409) return mensaje('Tiene ventas registradas: desactívalo en lugar de eliminarlo.', 'error');
    throw error;
  }
  mensaje(`Producto #${id} eliminado`);
  if (Number(formulario.id) === id) formulario.limpiar();
  listado.recargar();
};
```

Siguiente: [04-operadores.md](04-operadores.md)
