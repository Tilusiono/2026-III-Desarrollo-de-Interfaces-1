// src/usuarios/usuario.api.js
import { CrudApi } from '../api/CrudApi.js';

export class UsuarioApi extends CrudApi {
  constructor() { super('usuarios'); }
}

export const usuarioApi = new UsuarioApi();
