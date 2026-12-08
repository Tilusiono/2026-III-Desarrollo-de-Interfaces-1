import { CrudService } from './CrudService.js';

export class OperadorService extends CrudService {
  constructor(http) {
    super(http, 'operadores');
  }
}
