import { prisma } from '../config/prisma.js';

export class EarningsService {
  async getTotalEarnings() {
    const appointments = await prisma.appointment.findMany({
      where: {
        status: 'COMPLETED',
      },
      include: {
        service: { select: { price: true } },
      },
    });

    const total = appointments.reduce((sum, app) => sum + Number(app.service?.price || 0), 0);

    return {
      total,
      count: appointments.length,
    };
  }

  async getBarberMonthlyEarnings(barberId, month, year) {
    const startDate = new Date(`${year}-${month}-01`);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);

    const appointments = await prisma.appointment.findMany({
      where: {
        barber_id: barberId,
        status: 'COMPLETED',
        date: {
          gte: startDate,
          lt: endDate,
        },
      },
      include: {
        service: { select: { price: true } },
      },
    });

    const total = appointments.reduce((sum, app) => sum + Number(app.service?.price || 0), 0);

    return {
      barberId,
      month: `${year}-${month}`,
      total,
      count: appointments.length,
    };
  }

  async getBarberWeeklyEarnings(barberId, weekStart, weekEnd) {
    const start = new Date(weekStart);
    const end = new Date(weekEnd);

    const appointments = await prisma.appointment.findMany({
      where: {
        barber_id: barberId,
        status: 'COMPLETED',
        date: {
          gte: start,
          lt: end,
        },
      },
      include: {
        service: { select: { price: true } },
      },
    });

    const total = appointments.reduce((sum, app) => sum + Number(app.service?.price || 0), 0);

    return {
      barberId,
      weekStart,
      weekEnd,
      total,
      count: appointments.length,
    };
  }

  async getEarningsByMonth(barberId, month, year) {
    const startDate = new Date(`${year}-${month}-01`);
    const endDate = new Date(startDate);
    endDate.setMonth(endDate.getMonth() + 1);

    const where = {
      status: 'COMPLETED',
      date: {
        gte: startDate,
        lt: endDate,
      },
    };

    if (barberId) {
      where.barber_id = barberId;
    }

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        client: { select: { name: true } },
        barber: { select: { name: true } },
        service: { select: { name: true, price: true } },
      },
      orderBy: { date: 'desc' },
    });

    const total = appointments.reduce((sum, appointment) => sum + (appointment.service?.price || 0), 0);

    return {
      month: `${year}-${month}`,
      total,
      appointmentsCount: appointments.length,
      earnings: appointments.map(app => ({
        date: app.date,
        serviceName: app.service?.name || 'Serviço',
        price: app.service?.price || 0,
        barberName: app.barber?.name || 'Barbeiro',
        clientName: app.client?.name || 'Cliente',
      })),
    };
  }

  async getAdminWeeklyEarnings(weekStart, weekEnd) {
    const start = new Date(weekStart);
    const end = new Date(weekEnd);

    const appointments = await prisma.appointment.findMany({
      where: {
        status: 'COMPLETED',
        date: {
          gte: start,
          lt: end,
        },
      },
      include: {
        client: { select: { name: true } },
        barber: { select: { name: true } },
        service: { select: { name: true, price: true } },
      },
      orderBy: { date: 'desc' },
    });

    const total = appointments.reduce((sum, app) => sum + (Number(app.service?.price || 0)), 0);

    const barberStats = {};
    appointments.forEach(app => {
      const barberId = app.barber_id;
      if (!barberStats[barberId]) {
        barberStats[barberId] = {
          barberName: app.barber?.name || 'Barbeiro',
          total: 0,
          count: 0,
        };
      }
      barberStats[barberId].total += Number(app.service?.price || 0);
      barberStats[barberId].count += 1;
    });

    return {
      weekStart,
      weekEnd,
      total,
      count: appointments.length,
      barbers: Object.values(barberStats),
      earnings: appointments.map(app => ({
        date: app.date,
        serviceName: app.service?.name || 'Serviço',
        price: app.service?.price || 0,
        barberName: app.barber?.name || 'Barbeiro',
        clientName: app.client?.name || 'Cliente',
      })),
    };
  }
}