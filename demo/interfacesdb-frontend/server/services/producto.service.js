import { CrudService } from './CrudService.js';

export class ProductoService extends CrudService {
  constructor(http) {
    super(http, 'productos');
  }
}
