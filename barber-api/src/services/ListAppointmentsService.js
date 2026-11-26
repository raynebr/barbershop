import { prisma } from '../config/prisma.js';

export class ListAppointmentsService {
  async listClientAppointments(client_id, filters = {}) {
    const { status, startDate, endDate } = filters;

    const where = {
      client_id,
    };

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        service: true,
        barber: { select: { id: true, name: true, avatar_url: true } }
      },
      orderBy: { date: 'asc' }
    });

    return appointments;
  }

  async listBarberAppointments(barber_id, filters = {}) {
    const { status, startDate, endDate } = filters;

    const where = {
      barber_id,
    };

    if (status) {
      where.status = status;
    }

    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        service: true,
        client: { select: { id: true, name: true, phone: true, avatar_url: true } }
      },
      orderBy: { date: 'asc' }
    });

    return appointments;
  }
}