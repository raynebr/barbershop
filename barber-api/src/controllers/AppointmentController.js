import { CreateAppointmentService } from '../services/CreateAppointmentService.js';
import { ListAppointmentsService } from '../services/ListAppointmentsService.js';
import { ListAvailableTimesService } from '../services/ListAvailableTimesService.js';
import { CancelAppointmentService } from '../services/CancelAppointmentService.js';
import { prisma } from '../config/prisma.js';

export class AppointmentController {
  async create(request, response) {
    try {
      const { barber_id, service_id, date } = request.body;
      const client_id = request.user.id;

      const appointment = await new CreateAppointmentService().execute({
        date: new Date(date),
        client_id,
        barber_id,
        service_id
      });

      return response.status(201).json(appointment);
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      const status = error.message.includes('disponível') ? 409 : 400;
      return response.status(status).json({ error: error.message });
    }
  }

  async listAvailableTimes(request, response) {
    try {
      const { barber_id, date } = request.query;

      if (!barber_id || !date) {
        return response.status(400).json({ error: 'barber_id e date são obrigatórios' });
      }

      const availableTimes = await new ListAvailableTimesService().listAvailableTimes(barber_id, date);
      return response.json(availableTimes);
    } catch (error) {
      console.error('Erro ao listar horários:', error);
      return response.status(500).json({ error: 'Erro ao buscar horários disponíveis' });
    }
  }

  async listClientAppointments(request, response) {
    try {
      const client_id = request.user.id;
      const filters = {
        status: request.query.status,
        startDate: request.query.startDate,
        endDate: request.query.endDate,
      };
      const appointments = await new ListAppointmentsService().listClientAppointments(client_id, filters);
      return response.json(appointments);
    } catch (error) {
      console.error('Erro ao listar agendamentos:', error);
      return response.status(500).json({ error: 'Erro ao buscar agendamentos' });
    }
  }

  async listBarberAppointments(request, response) {
    try {
      const barber_id = request.user.id;
      const filters = {
        status: request.query.status,
        startDate: request.query.startDate,
        endDate: request.query.endDate,
      };
      const appointments = await new ListAppointmentsService().listBarberAppointments(barber_id, filters);
      return response.json(appointments);
    } catch (error) {
      console.error('Erro ao listar agendamentos:', error);
      return response.status(500).json({ error: 'Erro ao buscar agendamentos' });
    }
  }

  async cancelAppointment(request, response) {
    try {
      const { id } = request.params;
      const userId = request.user.id;

      const appointment = await new CancelAppointmentService().execute(id, userId);
      return response.json(appointment);
    } catch (error) {
      console.error('Erro ao cancelar agendamento:', error);
      const status = error.message.includes('não encontrado') ? 404 :
                     error.message.includes('autorizado') ? 403 : 400;
      return response.status(status).json({ error: error.message });
    }
  }

  async confirmAppointment(request, response) {
    try {
      const { id } = request.params;
      const userId = request.user.id;

      const appointment = await prisma.appointment.updateMany({
        where: { id, barber_id: userId, status: 'PENDING' },
        data: { status: 'CONFIRMED' }
      });

      if (appointment.count === 0) {
        return response.status(403).json({ error: 'Agendamento não encontrado ou não pode ser confirmado' });
      }

      const updated = await prisma.appointment.findUnique({
        where: { id },
        include: {
          service: true,
          client: { select: { name: true, email: true } },
          barber: { select: { name: true } }
        }
      });

      return response.json(updated);
    } catch (error) {
      console.error('Erro ao confirmar agendamento:', error);
      return response.status(500).json({ error: 'Erro interno do servidor' });
    }
  }

  async completeAppointment(request, response) {
    try {
      const { id } = request.params;
      const userId = request.user.id;
      const userRole = request.user.role;

      if (userRole === 'BARBER') {
        const appointment = await prisma.appointment.updateMany({
          where: { id, barber_id: userId, status: 'CONFIRMED' },
          data: { status: 'COMPLETED' }
        });

        if (appointment.count === 0) {
          return response.status(403).json({ error: 'Agendamento não encontrado ou não pode ser concluído' });
        }

        const updated = await prisma.appointment.findUnique({
          where: { id },
          include: { service: true, client: { select: { name: true, email: true } } }
        });

        return response.json(updated);
      }

      return response.status(403).json({ error: 'Apenas administradores podem concluir agendamentos' });
    } catch (error) {
      console.error('Erro ao concluir agendamento:', error);
      return response.status(500).json({ error: 'Erro interno do servidor' });
    }
  }
}