import { prisma } from '../config/prisma.js';

export class DeleteServicesService {
  async execute(id) {
    const service = await prisma.service.findUnique({
      where: { id }
    });

    if (!service) {
      throw new Error('Serviço não encontrado');
    }

    // Verifica se existem agendamentos vinculados a este serviço
    const appointments = await prisma.appointment.findMany({
      where: { service_id: id }
    });

    if (appointments.length > 0) {
      // Verifica se TODOS os agendamentos estão como CONCLUÍDOS ou CANCELADOS
      const statusesNaoPermitidos = ['PENDING', 'CONFIRMED', 'IN_PROGRESS'];
      const temAgendamentoAtivo = appointments.some(a =>
        statusesNaoPermitidos.includes(a.status.toUpperCase())
      );

      if (temAgendamentoAtivo) {
        // Conta quantos estão ativos
        const ativos = appointments.filter(a =>
          statusesNaoPermitidos.includes(a.status.toUpperCase())
        ).length;

        throw new Error(
          `Não é possível excluir este serviço.\n\n` +
          `Existem ${ativos} agendamento(s) pendente(s)/confirmado(s) vinculado(s) a este serviço.\n` +
          `Você só pode excluir o serviço quando TODOS os agendamentos estiverem como "Concluído" ou "Cancelado".`
        );
      }

      // Se chegou aqui, todos os agendamentos são CONCLUÍDOS ou CANCELADOS
      // Podemos deletar os agendamentos primeiro (cascade manual) e depois o serviço
      await prisma.$transaction(async (tx) => {
        // Deleta os agendamentos vinculados (que já estão concluídos/cancelados)
        await tx.appointment.deleteMany({
          where: { service_id: id }
        });
        // Deleta o serviço
        await tx.service.delete({
          where: { id }
        });
      });

      return { message: 'Serviço e agendamentos vinculados (concluídos/cancelados) excluídos com sucesso' };
    }

    // Se não tem agendamentos, deleta direto
    await prisma.service.delete({
      where: { id }
    });

    return { message: 'Serviço excluído com sucesso' };
  }
}