import { Router } from 'express';

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function registerDetalleRoutes(app, controller) {
  const router = Router();
  router.get('/:ventaId', asyncRoute(controller.listarWeb));
  app.use('/ventas/detalles', router);
}
