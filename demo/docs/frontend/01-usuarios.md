# 01 · Usuarios: CRUD completo

| Método | Endpoint | Body | Respuesta |
|--------|----------|------|-----------|
| GET | `/api/usuarios?nombre=&apellido=&correo=&activo=&pagina=&limite=` | — | `200` array |
| GET | `/api/usuarios/:id` | — | `200` objeto · `404` |
| POST | `/api/usuarios` | `NOM, APE, CORREO, FECHA_NACIMIENTO?, ACTIVO?` | `201` objeto · `400` · `409` correo repetido |
| PUT | `/api/usuarios/:id` | igual que POST (obligatorios: `NOM, APE, CORREO`) | `200` |
| PATCH | `/api/usuarios/:id` | cualquier subconjunto | `200` |
| DELETE | `/api/usuarios/:id` | — | `204` · `409` si tiene ventas |

**Reglas del backend que el frontend debe respetar** (`usuario.service.js`):

- El esquema es `.strict()`: **no envíes** `PK_COD_USU`, `FECHA_REGISTRO` ni `DNI`, o responderá 400.
- `FECHA_NACIMIENTO` va como `'AAAA-MM-DD'` o `null`. `ACTIVO` va como `true/false` (llega como `1/0`).

Archivos: `usuarios.html`, `src/usuarios/usuario.api.js`, `usuario.form.js`, `usuario.page.js`.

---

## Paso 1 · Formulario (diseño + validación)

### 1.1 `usuarios.html`

```html
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Usuarios · InterfacesDB</title>
</head>
<body>
  <nav>
    <a href="/usuarios.html">Usuarios</a> <a href="/categorias.html">Categorías</a>
    <a href="/productos.html">Productos</a> <a href="/operadores.html">Operadores</a>
    <a href="/planes.html">Planes</a> <a href="/ventas.html">Ventas</a>
  </nav>

  <main>
    <h1>Usuarios</h1>
    <p id="mensaje" class="mensaje" role="status" aria-live="polite"></p>

    <!-- novalidate: la validación la hace Zod (mensajes propios y las mismas reglas que el backend).
         Los atributos HTML5 se mantienen por semántica, accesibilidad y teclado móvil. -->
    <form id="form-usuario" data-titulo="Nuevo usuario" novalidate>
      <fieldset>
        <legend>Nuevo usuario</legend>
        <input type="hidden" name="id">

        <label>Nombre *
          <input name="NOM" required minlength="2" maxlength="100" autocomplete="given-name">
          <small data-error="NOM"></small>
        </label>
        <label>Apellidos *
          <input name="APE" required minlength="2" maxlength="100" autocomplete="family-name">
          <small data-error="APE"></small>
        </label>
        <label>Correo *
          <input name="CORREO" type="email" required maxlength="150" autocomplete="email">
          <small data-error="CORREO"></small>
        </label>
        <label>Fecha de nacimiento
          <input name="FECHA_NACIMIENTO" type="date">
          <small data-error="FECHA_NACIMIENTO"></small>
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
        <label>Apellido <input name="apellido"></label>
        <label>Correo <input name="correo"></label>
        <label>Estado
          <select name="activo">
            <option value="">Todos</option>
            <option value="true">Activos</option>
            <option value="false">Inactivos</option>
          </select>
        </label>
        <label>Página <input name="pagina" type="number" min="1" step="1" value="1"><small data-error="pagina"></small></label>
        <label>Por página <input name="limite" type="number" min="1" max="100" step="1" value="20"><small data-error="limite"></small></label>
        <div><button type="reset">Limpiar</button></div>
      </fieldset>
    </form>

    <table>
      <thead>
        <tr><th>ID</th><th>Nombre</th><th>Correo</th><th>Nacimiento</th><th>Activo</th><th>Acciones</th></tr>
      </thead>
      <tbody id="tabla"></tbody>
    </table>
  </main>

  <dialog id="confirmacion">
    <form method="dialog">
      <p></p>
      <menu><button value="no">Cancelar</button><button value="si" class="peligro">Confirmar</button></menu>
    </form>
  </dialog>

  <script type="module" src="/src/usuarios/usuario.page.js"></script>
</body>
</html>
```

### 1.2 `src/usuarios/usuario.form.js`: esquema Zod + lectura/escritura

El esquema es **el mismo** que el del backend, pero con mensajes en español.

```js
// src/usuarios/usuario.form.js
import { z } from 'zod';
import { FormBase } from '../utils/FormBase.js';
import { texto, fechaISO } from '../utils/dom.js';

export const esquemaUsuario = z.object({
  NOM: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
  APE: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
  CORREO: z.string().email('Correo no válido').max(150, 'Máximo 150 caracteres'),
  FECHA_NACIMIENTO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato AAAA-MM-DD').nullable().optional(),
  ACTIVO: z.boolean().optional(),
}).strict();

// Filtros del listado: también se validan ANTES de llamar a GET /api/usuarios.
const entero = (min, max, mensajeError) =>
  z.string().regex(/^\d+$/, mensajeError).refine((v) => Number(v) >= min && Number(v) <= max, mensajeError);

export const esquemaFiltrosUsuario = z.object({
  nombre: z.string().max(100, 'Máximo 100 caracteres'),
  apellido: z.string().max(100, 'Máximo 100 caracteres'),
  correo: z.string().max(150, 'Máximo 150 caracteres'),
  activo: z.enum(['', 'true', 'false']),
  pagina: entero(1, 100000, 'Página: entero mayor o igual a 1'),
  limite: entero(1, 100, 'Por página: entero entre 1 y 100'),
}).strict();

export class UsuarioForm extends FormBase {
  constructor(form) {
    super(form, esquemaUsuario);
  }

  /** inputs → JSON con los tipos que espera la API */
  leer() {
    const { NOM, APE, CORREO, FECHA_NACIMIENTO, ACTIVO } = this.campos; // desestructuración de form.elements
    return {
      NOM: NOM.value.trim(),
      APE: APE.value.trim(),
      CORREO: CORREO.value.trim(),
      FECHA_NACIMIENTO: texto(FECHA_NACIMIENTO.value), // '' → null
      ACTIVO: ACTIVO.checked,                          // checkbox → boolean
    };
  }

  /** registro de la API → inputs */
  escribir({ PK_COD_USU, NOM, APE, CORREO, FECHA_NACIMIENTO, ACTIVO }) { // desestructuración en el parámetro
    this.campos.namedItem('id').value = PK_COD_USU;
    this.campos.NOM.value = NOM;
    this.campos.APE.value = APE;
    this.campos.CORREO.value = CORREO;
    this.campos.FECHA_NACIMIENTO.value = fechaISO(FECHA_NACIMIENTO); // ISO → AAAA-MM-DD
    this.campos.ACTIVO.checked = Boolean(ACTIVO);                     // 1/0 → boolean
  }
}
```

### 1.3 `src/usuarios/usuario.api.js`

```js
// src/usuarios/usuario.api.js
import { CrudApi } from '../api/CrudApi.js';

export class UsuarioApi extends CrudApi {
  constructor() { super('usuarios'); }
}

export const usuarioApi = new UsuarioApi();
```

✅ **Prueba:** `npm run dev` → `http://localhost:5173/usuarios.html`. Debe verse el formulario (todavía sin datos).

---

## Paso 2 · GET (listar, filtrar, obtener por id)

Crea `src/usuarios/usuario.page.js`. Los pasos siguientes **agregan código al final** de este archivo.

```js
// src/usuarios/usuario.page.js
import '../app.js';
import { usuarioApi } from './usuario.api.js';
import { UsuarioForm, esquemaFiltrosUsuario } from './usuario.form.js';
import { crearListado, alEnviar } from '../utils/reactivo.js';
import { confirmar } from '../utils/dialogo.js';
import { escapar, fechaISO, siNo, mensaje, mostrarError } from '../utils/dom.js';

const formulario = new UsuarioForm(document.querySelector('#form-usuario'));
const tabla = document.querySelector('#tabla');

// ---------- GET /api/usuarios (listado reactivo) ----------
const fila = ({ PK_COD_USU, NOM, APE, CORREO, FECHA_NACIMIENTO, ACTIVO }) => `
  <tr>
    <td>${PK_COD_USU}</td>
    <td>${escapar(NOM)} ${escapar(APE)}</td>
    <td>${escapar(CORREO)}</td>
    <td>${fechaISO(FECHA_NACIMIENTO)}</td>
    <td>${siNo(ACTIVO)}</td>
    <td>
      <button data-accion="editar" data-id="${PK_COD_USU}">Editar</button>
      <button data-accion="estado" data-id="${PK_COD_USU}" data-activo="${ACTIVO ? 1 : 0}">
        ${ACTIVO ? 'Desactivar' : 'Activar'}
      </button>
      <button data-accion="eliminar" data-id="${PK_COD_USU}" class="peligro">Eliminar</button>
    </td>
  </tr>`;

/** Valida los filtros con Zod; si hay errores los pinta y devuelve null (no se llama a la API). */
function validarFiltros(filtros) {
  const formFiltros = document.querySelector('#filtros');
  formFiltros.querySelectorAll('[data-error]').forEach((salida) => { salida.textContent = ''; });
  formFiltros.querySelectorAll('[aria-invalid]').forEach((campo) => campo.removeAttribute('aria-invalid'));
  const resultado = esquemaFiltrosUsuario.safeParse(filtros);
  if (resultado.success) return resultado.data;
  for (const { path: [campo], message } of resultado.error.issues) {
    const salida = formFiltros.querySelector(`[data-error="${campo}"]`);
    if (salida) salida.textContent = message;
    formFiltros.elements.namedItem(campo)?.setAttribute('aria-invalid', 'true');
  }
  return null;
}

const listado = crearListado({
  formFiltros: document.querySelector('#filtros'),
  cargar: async (filtros, signal) => {
    const validos = validarFiltros(filtros);
    if (!validos) return null; // filtros inválidos → NO se hace la petición
    return usuarioApi.listar(validos, signal);
  },
  render: (usuarios) => {
    if (usuarios === null) return; // se mantiene la tabla anterior mientras se corrige el filtro
    tabla.innerHTML = usuarios.length
      ? usuarios.map(fila).join('')
      : '<tr><td colspan="6">Sin resultados</td></tr>';
  },
  onError: mostrarError,
});

// ---------- GET /api/usuarios/:id ----------
// Objeto de acciones + delegación de eventos: UN solo listener (callback) para todos los botones de la tabla.
const acciones = {
  async editar(id) {
    const usuario = await usuarioApi.obtener(id); // datos frescos del servidor, no de la fila
    formulario.llenar(usuario);                   // guarda el snapshot para el control optimista (Paso 4)
    formulario.form.scrollIntoView({ behavior: 'smooth' });
  },
};

tabla.addEventListener('click', async (evento) => {
  const boton = evento.target.closest('button[data-accion]');
  if (!boton) return;
  const { accion, id } = boton.dataset; // desestructuración de data-*
  try {
    await acciones[accion](Number(id), boton);
  } catch (error) {
    mostrarError(error);
  }
});
```

🧠 **Qué está pasando**
- Al escribir en los filtros, `debounceTime(300)` espera a que dejes de teclear. Si llega un filtro nuevo, `switchMap` **cancela** la petición anterior (`AbortController`), así que nunca se pinta una respuesta vieja encima de una nueva.
- Si escribes `abc` en "Página", el backend responde 400 (`Filtro numérico inválido`). El error se muestra y el listado sigue funcionando gracias a `catchError` dentro de `switchMap`.

✅ **Prueba:** deben aparecer los 10 usuarios. Escribe `Ana` en Nombre (solo 1 petición en la consola). Pulsa **Editar** en una fila y el formulario se llena.

---

## Paso 3 · POST (crear)

Agrega al final de `usuario.page.js`:

```js
// ---------- POST /api/usuarios  (y PUT, que se completa en el Paso 4) ----------
async function guardar() {
  const datos = formulario.validar(); // 1) validación en el cliente (Zod)
  if (!datos) return;

  if (formulario.editando) return actualizarExistente(datos); // Paso 4

  const creado = await usuarioApi.crear(datos); // 2) el servidor vuelve a validar (fuente de verdad)
  mensaje(`Usuario #${creado.PK_COD_USU} creado`);
  formulario.limpiar();
  listado.recargar();
}

// exhaustMap: se ignoran los submits repetidos mientras hay uno en curso.
alEnviar(formulario.form, guardar, (error) => {
  formulario.mostrarErrores(error.detalles); // errores 400 de Zod del backend, en el mismo campo
  if (error.status === 409 && !error.concurrencia) return mensaje('Ya existe un usuario con ese correo', 'error');
  mostrarError(error);
});

document.querySelector('#cancelar').addEventListener('click', () => formulario.limpiar());
```

> `actualizarExistente` se define en el Paso 4. Como es una *function declaration*, JavaScript la "eleva" (hoisting) y se puede usar antes de su línea.

✅ **Prueba:**
1. Envía el formulario vacío: errores en rojo por campo y **ninguna** petición en la consola.
2. Crea un usuario válido: `[api] POST /api/usuarios → 201`.
3. Créalo otra vez con el mismo correo: 409 y el mensaje "Ya existe…".
4. Haz doble clic rápido en Guardar: solo sale **un** POST.

---

## Paso 4 · PUT (reemplazar) y PATCH (activar/desactivar)

Agrega al final:

```js
// ---------- PUT /api/usuarios/:id con control de concurrencia optimista ----------
async function actualizarExistente(datos) {
  const id = Number(formulario.id);
  try {
    await usuarioApi.reemplazarSiNoCambio(id, formulario.original, datos);
  } catch (error) {
    if (error.concurrencia) {
      // Alguien lo cambió mientras editabas: se recargan los datos actuales y se avisa.
      formulario.llenar(await usuarioApi.obtener(id));
    }
    throw error;
  }
  mensaje(`Usuario #${id} actualizado`);
  formulario.limpiar();
  listado.recargar();
}

// ---------- PATCH /api/usuarios/:id  { ACTIVO } ----------
acciones.estado = async (id, boton) => {
  const activo = boton.dataset.activo === '1';
  await usuarioApi.actualizar(id, { ACTIVO: !activo }); // PATCH: solo el campo que cambia
  mensaje(`Usuario #${id} ${activo ? 'desactivado' : 'activado'}`);
  listado.recargar();
};
```

| | PUT | PATCH |
|---|---|---|
| Qué envías | Todos los campos editables obligatorios | Solo los campos que cambian |
| Backend | `esquema.parse` (completo) | `esquema.partial().parse` |
| Uso aquí | Guardar el formulario | Botón Activar/Desactivar |

✅ **Prueba de concurrencia:** abre la página en **dos pestañas**. En la A pulsa Editar sobre el usuario 3. En la B edítalo y guarda.
Vuelve a la A y guarda: aparece "Otro usuario modificó este registro…" y el formulario muestra los datos nuevos.

---

## Paso 5 · DELETE (eliminar)

Agrega al final:

```js
// ---------- DELETE /api/usuarios/:id ----------
acciones.eliminar = async (id) => {
  const ok = await confirmar(`¿Eliminar el usuario #${id}? Esta acción no se puede deshacer.`); // promesa
  if (!ok) return;
  try {
    await usuarioApi.eliminar(id); // 204: request() devuelve null sin leer JSON
  } catch (error) {
    if (error.status === 409) {
      return mensaje('No se puede eliminar: tiene ventas registradas. Desactívalo en su lugar.', 'error');
    }
    throw error;
  }
  mensaje(`Usuario #${id} eliminado`);
  if (Number(formulario.id) === id) formulario.limpiar();
  listado.recargar();
};
```

✅ **Prueba:**
- Elimina el usuario 1: **409**, porque tiene ventas (FK `RESTRICT`).
- Elimina el usuario que creaste en el Paso 3: **204**, y desaparece de la tabla.

---

### Conceptos aplicados en esta guía

| Concepto | Línea |
|----------|-------|
| Desestructuración | `escribir({ PK_COD_USU, … })`, `const { accion, id } = boton.dataset`, `const { NOM, … } = this.campos` |
| Callbacks | `tabla.addEventListener('click', …)`, `usuarios.map(fila)` |
| Promesas / async-await | `await usuarioApi.obtener(id)`, `await confirmar(…)` |
| Reactiva | `crearListado` (debounce + switchMap), `alEnviar` (exhaustMap) |
| Middleware | Cada llamada pasa por carga → logger → errores → reintento → cabeceras → timeout |
| Formularios y validación | Zod en el cliente + `error.detalles` del servidor en el mismo `data-error` |
| Concurrencia | `reemplazarSiNoCambio`, `exhaustMap`, cancelación de GET |

Siguiente: [02-categorias.md](02-categorias.md)
