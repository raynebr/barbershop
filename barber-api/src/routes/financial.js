import { Router } from 'express';
import { FinancialController } from '../controllers/FinancialController.js';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated.js';
import { ensureAdmin } from '../middlewares/ensureAdmin.js';

const financialRoutes = Router();
const financialController = new FinancialController();

financialRoutes.get('/total', ensureAuthenticated, ensureAdmin, financialController.getTotalEarnings.bind(financialController));
financialRoutes.get('/barber/:barberId/monthly', ensureAuthenticated, financialController.getBarberMonthlyEarnings.bind(financialController));
financialRoutes.get('/barber/:barberId/weekly', ensureAuthenticated, financialController.getBarberWeeklyEarnings.bind(financialController));
financialRoutes.get('/monthly', ensureAuthenticated, financialController.getEarningsByMonth.bind(financialController));
financialRoutes.get('/weekly-all', ensureAuthenticated, ensureAdmin, financialController.getAdminWeeklyEarnings.bind(financialController));

export { financialRoutes };