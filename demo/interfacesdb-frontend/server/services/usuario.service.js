import { CrudService } from './CrudService.js';

export class UsuarioService extends CrudService {
  constructor(http) {
    super(http, 'usuarios');
  }
}
