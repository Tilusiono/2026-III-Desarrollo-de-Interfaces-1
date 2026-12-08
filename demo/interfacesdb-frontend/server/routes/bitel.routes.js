import { Router } from 'express';

const asyncRoute = handler => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

export function registerBitelRoutes(app, controller) {
  const router = Router();
  router.get('/', asyncRoute(controller.listarWeb));
  app.use('/bitel', router);
}
