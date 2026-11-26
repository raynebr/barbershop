import { prisma } from '../config/prisma.js';

export class UpdateServicesService {
  async execute({ id, name, description, price, duration_minutes }) {
    const service = await prisma.service.findUnique({
      where: { id }
    });

    if (!service) {
      throw new Error('Serviço não encontrado');
    }

    const updatedService = await prisma.service.update({
      where: { id },
      data: {
        name,
        description,
        price,
        duration_minutes
      }
    });

    return updatedService;
  }
}
