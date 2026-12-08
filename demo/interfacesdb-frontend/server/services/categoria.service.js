import { CrudService } from './CrudService.js';

export class CategoriaService extends CrudService {
  constructor(http) {
    super(http, 'categorias');
  }
}
