import { Router } from 'express';
import { WebController } from '../controllers/web.controller.js';
const router = Router();
const controller = new WebController();
router.get('/', controller.dashboard);
export default router;
