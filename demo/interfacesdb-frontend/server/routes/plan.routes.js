import { Router } from 'express';

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function registerPlanRoutes(app, controller) {
  const router = Router();
  router.get('/', asyncRoute(controller.listarWeb));
  router.post('/', asyncRoute(controller.crearWeb));
  router.patch('/:id/estado', asyncRoute(controller.cambiarEstadoWeb));
  app.use('/planes', router);
}
