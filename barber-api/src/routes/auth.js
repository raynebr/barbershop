import { Router } from 'express';
import { AuthController } from '../controllers/AuthController.js';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated.js';

const authRoutes = Router();
const authController = new AuthController();

authRoutes.post('/register', authController.register.bind(authController));
authRoutes.post('/login', authController.login.bind(authController));
authRoutes.get('/me', ensureAuthenticated, authController.me.bind(authController));

export { authRoutes };