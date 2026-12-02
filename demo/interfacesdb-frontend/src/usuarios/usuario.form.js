// src/usuarios/usuario.form.js
import { z } from 'zod';
import { FormBase } from '../utils/FormBase.js';
import { texto, fechaISO } from '../utils/dom.js';

// Mismo esquema que usuario.service.js del backend, con mensajes en español.
export const esquemaUsuario = z.object({
  NOM: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
  APE: z.string().trim().min(2, 'Mínimo 2 caracteres').max(100, 'Máximo 100 caracteres'),
  CORREO: z.string().email('Correo no válido').max(150, 'Máximo 150 caracteres'),
  FECHA_NACIMIENTO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato AAAA-MM-DD')
    .refine((valor) => new Date(valor) <= new Date(), 'La fecha no puede ser futura')
    .nullable().optional(),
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
