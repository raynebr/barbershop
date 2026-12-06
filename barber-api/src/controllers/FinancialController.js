import { EarningsService } from '../services/EarningsService.js';
import { ensureAuthenticated } from '../middlewares/ensureAuthenticated.js';
import { ensureAdmin } from '../middlewares/ensureAdmin.js';

export class FinancialController {
  constructor() {
    this.earningsService = new EarningsService();
  }

  async getTotalEarnings(request, response) {
    try {
      const earnings = await this.earningsService.getTotalEarnings();
      return response.json(earnings);
    } catch (error) {
      console.error('Erro ao buscar lucros totais:', error);
      return response.status(500).json({ message: 'Erro interno do servidor' });
    }
  }

  async getBarberMonthlyEarnings(request, response) {
    try {
      const { barberId } = request.params;
      const { month, year } = request.query;

      if (!month || !year) {
        return response.status(400).json({ message: 'Parâmetros month e year são obrigatórios' });
      }

      const earnings = await this.earningsService.getBarberMonthlyEarnings(barberId, month, year);
      return response.json(earnings);
    } catch (error) {
      console.error('Erro ao buscar ganhos mensais do barbeiro:', error);
      return response.status(500).json({ message: 'Erro interno do servidor' });
    }
  }

  async getBarberWeeklyEarnings(request, response) {
    try {
      const { barberId } = request.params;
      const { weekStart, weekEnd } = request.query;

      if (!weekStart || !weekEnd) {
        return response.status(400).json({ message: 'Parâmetros weekStart e weekEnd são obrigatórios' });
      }

      const earnings = await this.earningsService.getBarberWeeklyEarnings(barberId, weekStart, weekEnd);
      return response.json(earnings);
    } catch (error) {
      console.error('Erro ao buscar ganhos semanais do barbeiro:', error);
      return response.status(500).json({ message: 'Erro interno do servidor' });
    }
  }

  async getEarningsByMonth(request, response) {
    try {
      const userId = request.user.id;
      const userRole = request.user.role;
      const { month, year } = request.query;

      if (!month || !year) {
        return response.status(400).json({ message: 'Parâmetros month e year são obrigatórios' });
      }

      const barberId = userRole === 'ADMIN' ? null : userId;
      const earnings = await this.earningsService.getEarningsByMonth(barberId, month, year);
      return response.json(earnings);
    } catch (error) {
      console.error('Erro ao buscar ganhos por mês:', error);
      return response.status(500).json({ message: 'Erro interno do servidor' });
    }
  }

  async getAdminWeeklyEarnings(request, response) {
    try {
      const { weekStart, weekEnd } = request.query;

      if (!weekStart || !weekEnd) {
        return response.status(400).json({ message: 'Parâmetros weekStart e weekEnd são obrigatórios' });
      }

      const earnings = await this.earningsService.getAdminWeeklyEarnings(weekStart, weekEnd);
      return response.json(earnings);
    } catch (error) {
      console.error('Erro ao buscar ganhos semanais do admin:', error);
      return response.status(500).json({ message: 'Erro interno do servidor' });
    }
  }
}