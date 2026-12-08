import { Router } from 'express';

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function registerClaroRoutes(app, controller) {
  const router = Router();
  router.get('/', asyncRoute(controller.listarWeb));
  app.use('/claro', router);
}
