import { Router } from 'express';

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function registerCategoriaRoutes(app, controller) {
  const router = Router();

  router.get('/', asyncRoute(controller.listarWeb));
  router.post('/', asyncRoute(controller.crearWeb));
  router.put('/:id', asyncRoute(controller.reemplazarWeb));
  router.patch('/:id/estado', asyncRoute(controller.cambiarEstadoWeb));
  router.delete('/:id', asyncRoute(controller.eliminarWeb));

  app.use('/categorias', router);
}
