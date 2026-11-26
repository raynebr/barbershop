import { prisma } from '../config/prisma.js';

export class DeleteServicesService {
  async execute(id) {
    const service = await prisma.service.findUnique({
      where: { id }
    });

    if (!service) {
      throw new Error('Serviço não encontrado');
    }

    // Em vez de deletar fisicamente se houver agendamentos, poderíamos inativar
    // Mas vamos permitir a exclusão física se não houver vínculos ou lidar com cascade
    await prisma.service.delete({
      where: { id }
    });

    return { message: 'Serviço excluído com sucesso' };
  }
}
