import { Router } from 'express';
import { ServicesController } from '../controllers/ServicesController.js';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated.js';
import { ensureAdmin } from '../middlewares/ensureAdmin.js';

const servicesRoutes = Router();
const servicesController = new ServicesController();

servicesRoutes.post('/create', ensureAuthenticated, ensureAdmin, servicesController.create.bind(servicesController));
servicesRoutes.get('/list', ensureAuthenticated, servicesController.list.bind(servicesController));
servicesRoutes.put('/:id', ensureAuthenticated, ensureAdmin, servicesController.update.bind(servicesController));
servicesRoutes.delete('/:id', ensureAuthenticated, ensureAdmin, servicesController.delete.bind(servicesController));

export { servicesRoutes };