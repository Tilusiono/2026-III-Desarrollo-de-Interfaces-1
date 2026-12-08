import { Router } from 'express';

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function registerEntelRoutes(app, controller) {
  const router = Router();
  router.get('/', asyncRoute(controller.listarWeb));
  app.use('/entel', router);
}
