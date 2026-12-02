const swaggerUi = require('swagger-ui-express');
const specification = require('../docs/comun.json');

// Cada entidad mantiene su documentación OpenAPI en su propio archivo.
for (const entidad of [
  'usuarios', 'categorias', 'productos', 'operadores', 'planes',
  'ventas', 'detalles', 'movistar', 'claro', 'entel', 'bitel'
]) {
  Object.assign(specification.paths, require(`../docs/${entidad}.json`).paths);
}
module.exports = { swaggerUi, specification };
