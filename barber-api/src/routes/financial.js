import { Router } from 'express';
import { FinancialController } from '../controllers/FinancialController.js';

const financialRoutes = Router();
const financialController = new FinancialController();

/**
 * ROTAS DE ACESSO RESTRICTO POR ROLE:
 *
 * GET /financial/total - Apenas ADMIN: lucros totais da barbearia
 * GET /financial/barber/:barberId/monthly - Barbeiro (seu próprio) ou Admin: ganhos mensais do barbeiro
 * GET /financial/barber/:barberId/weekly - Barbeiro (seu próprio) ou Admin: ganhos semanais do barbeiro
 * GET /financial/monthly - Admin: todos os ganhos do mês | Barbeiro: apenas seus ganhos do mês
 */

financialRoutes.get('/total', ensureAuthenticated, ensureAdmin, financialController.getTotalEarnings);
financialRoutes.get('/barber/:barberId/monthly', ensureAuthenticated, financialController.getBarberMonthlyEarnings);
financialRoutes.get('/barber/:barberId/weekly', ensureAuthenticated, financialController.getBarberWeeklyEarnings);
financialRoutes.get('/monthly', ensureAuthenticated, financialController.getEarningsByMonth);

export { financialRoutes };