// src/usuarios/usuario.page.js
import '../app.js';
import { usuarioApi } from './usuario.api.js';
import { UsuarioForm, esquemaFiltrosUsuario } from './usuario.form.js';
import { crearListado, alEnviar } from '../utils/reactivo.js';
import { confirmar } from '../utils/dialogo.js';
import { escapar, fechaISO, mensaje, mostrarError } from '../utils/dom.js';

const formulario = new UsuarioForm(document.querySelector('#form-usuario'));
const formFiltros = document.querySelector('#filtros');
const tabla = document.querySelector('#tabla');

// =====================================================================
// Paso 2 · GET /api/usuarios (listado reactivo con filtros VALIDADOS)
// =====================================================================
const fila = ({ PK_COD_USU, NOM, APE, CORREO, FECHA_NACIMIENTO, ACTIVO }) => `
  <tr>
    <td>${PK_COD_USU}</td>
    <td>${escapar(NOM)} ${escapar(APE)}</td>
    <td>${escapar(CORREO)}</td>
    <td>${fechaISO(FECHA_NACIMIENTO)}</td>
    <td><span class="badge ${ACTIVO ? 'si' : 'no'}">${ACTIVO ? 'Activo' : 'Inactivo'}</span></td>
    <td>
      <button type="button" data-accion="editar" data-id="${PK_COD_USU}">Editar</button>
      <button type="button" data-accion="estado" data-id="${PK_COD_USU}" data-activo="${ACTIVO ? 1 : 0}">
        ${ACTIVO ? 'Desactivar' : 'Activar'}
      </button>
      <button type="button" data-accion="eliminar" data-id="${PK_COD_USU}" class="peligro">Eliminar</button>
    </td>
  </tr>`;

/** Valida los filtros con Zod; si hay errores los pinta y devuelve null (no se llama a la API). */
function validarFiltros(filtros) {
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
  formFiltros,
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

// =====================================================================
// Paso 3 · POST /api/usuarios (y PUT del Paso 4)
// Flujo: formulario → validación Zod (frontend) → API → validación Zod (backend)
// =====================================================================
async function guardar() {
  const datos = formulario.validar(); // 1) validación en el cliente (Zod)
  if (!datos) {
    mensaje('Revisa los campos marcados en rojo', 'error');
    return;                           //    inválido → NO se llama a la API
  }

  if (formulario.editando) return actualizarExistente(datos); // Paso 4

  const creado = await usuarioApi.crear(datos); // 2) el servidor vuelve a validar (fuente de verdad)
  mensaje(`Usuario #${creado.PK_COD_USU} creado`);
  formulario.limpiar();
  listado.recargar();
}

// exhaustMap: se ignoran los submits repetidos mientras hay uno en curso.
alEnviar(formulario.form, guardar, (error) => {
  formulario.mostrarErrores(error.detalles); // errores 400 de Zod del backend, en el mismo campo
  if (error.status === 409 && !error.concurrencia) {
    formulario.mostrarErrores([{ path: ['CORREO'], message: 'Este correo ya está registrado' }]);
    return mensaje('Ya existe un usuario con ese correo', 'error');
  }
  mostrarError(error);
});

document.querySelector('#cancelar').addEventListener('click', () => {
  formulario.limpiar();
  mensaje('');
});

// =====================================================================
// Paso 4 · PUT /api/usuarios/:id (concurrencia optimista) y PATCH { ACTIVO }
// =====================================================================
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

acciones.estado = async (id, boton) => {
  const activo = boton.dataset.activo === '1';
  await usuarioApi.actualizar(id, { ACTIVO: !activo }); // PATCH: solo el campo que cambia
  mensaje(`Usuario #${id} ${activo ? 'desactivado' : 'activado'}`);
  listado.recargar();
};

// =====================================================================
// Paso 5 · DELETE /api/usuarios/:id
// =====================================================================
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
