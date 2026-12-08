import { Router } from 'express';

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function registerVentaRoutes(app, controller) {
  const router = Router();
  router.get('/', asyncRoute(controller.listarWeb));
  router.get('/:id', asyncRoute(controller.obtenerWeb));
  router.post('/', asyncRoute(controller.crearWeb));
  router.patch('/:id/anular', asyncRoute(controller.anularWeb));
  app.use('/ventas', router);
}
