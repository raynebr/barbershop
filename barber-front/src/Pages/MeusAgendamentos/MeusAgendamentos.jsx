import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import {
  Scissors, ArrowLeft, Calendar, Clock, User,
  CheckCircle2, XCircle, RefreshCw, AlertCircle
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function MeusAgendamentos() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [appointments, setAppointments] = useState([]);
  const [userRole, setUserRole] = useState('CLIENT');
  const [isBarber, setIsBarber] = useState(false);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('');
  const [loadingAction, setLoadingAction] = useState(null);

  useEffect(() => {
    async function loadAppointments() {
      try {
        const userResponse = await api.get('/auth/me');
        const role = userResponse.data?.role || 'CLIENT';
        setUserRole(role);
        setIsBarber(role === 'BARBER');

        const endpoint = role === 'BARBER' ? '/appointments/barber' : '/appointments/client';
        const params = new URLSearchParams();
        if (activeFilter !== 'ALL') params.append('status', activeFilter);
        if (!isBarber && dateFilter) {
          const filterDate = new Date(dateFilter);
          params.append('startDate', filterDate.toISOString().split('T')[0]);
          params.append('endDate', filterDate.toISOString().split('T')[0]);
        }
        const response = await api.get(`${endpoint}?${params.toString()}`);
        setAppointments(response.data);
      } catch (err) {
        console.error("Erro ao carregar agendamentos:", err);
      } finally {
        setLoading(false);
      }
    }
    loadAppointments();
  }, [activeFilter, dateFilter, isBarber]);

  const handleConfirmAppointment = async (appointmentId) => {
    if (!window.confirm('Confirmar este agendamento?')) return;

    setLoadingAction(appointmentId);
    try {
      await api.patch(`/appointments/${appointmentId}/confirm`);
      setAppointments(prev => prev.map(a =>
        a.id === appointmentId ? { ...a, status: 'CONFIRMED' } : a
      ));
    } catch (error) {
      console.error('Erro ao confirmar:', error);
      alert('Erro ao confirmar agendamento.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCompleteAppointment = async (appointmentId) => {
    if (!window.confirm('Marcar este agendamento como concluído? Esta ação não pode ser desfeita.')) return;

    setLoadingAction(appointmentId);
    try {
      await api.patch(`/appointments/${appointmentId}/complete`);
      setAppointments(prev => prev.map(a =>
        a.id === appointmentId ? { ...a, status: 'COMPLETED' } : a
      ));
    } catch (error) {
      console.error('Erro ao marcar como concluído:', error);
      alert('Erro ao atualizar o status. Tente novamente.');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    if (!window.confirm('Tem certeza que deseja cancelar este agendamento?')) return;

    setLoadingAction(appointmentId);
    try {
      await api.patch(`/appointments/${appointmentId}/cancel`);
      setAppointments(prev => prev.filter(a => a.id !== appointmentId));
      alert('✅ Agendamento cancelado com sucesso!');
    } catch (error) {
      console.error('Erro ao cancelar:', error);
      const message = error.response?.data?.error || 'Erro ao cancelar. Tente novamente.';
      alert('❌ ' + message);
    } finally {
      setLoadingAction(null);
    }
  };

  const refreshAppointments = () => {
    setLoading(true);
    setActiveFilter('ALL');
    setDateFilter('');
  };

  const formatDate = (dateString) => {
    const date = parseISO(dateString);
    return format(date, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR });
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'PENDING': return 'bg-amber-500/20 text-amber-400 border-amber-500/50';
      case 'CONFIRMED': return 'bg-green-500/20 text-green-400 border-green-500/50';
      case 'COMPLETED': return 'bg-blue-500/20 text-blue-400 border-blue-500/50';
      case 'CANCELLED': return 'bg-red-500/20 text-red-500/50';
      default: return 'bg-zinc-500/20 text-zinc-400 border-zinc-500/50';
    }
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case 'PENDING': return 'Pendente';
      case 'CONFIRMED': return 'Confirmado';
      case 'COMPLETED': return 'Concluído';
      case 'CANCELLED': return 'Cancelado';
      default: return status;
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'PENDING': return <Clock size={16} />;
      case 'CONFIRMED': return <CheckCircle2 size={16} />;
      case 'COMPLETED': return <CheckCircle2 size={16} />;
      case 'CANCELLED': return <XCircle size={16} />;
      default: return null;
    }
  };

  const filterButtons = [
    { id: 'ALL', label: 'Todos' },
    { id: 'PENDING', label: 'Pendente' },
    { id: 'CONFIRMED', label: 'Confirmado' },
    { id: 'COMPLETED', label: 'Concluído' },
    { id: 'CANCELLED', label: 'Cancelado' }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="border-b border-white/10 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/home')}
              className="w-10 h-10 flex items-center justify-center bg-zinc-800/50 rounded-lg hover:bg-zinc-700 transition-colors"
              aria-label="Voltar"
            >
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-2xl font-black tracking-tighter uppercase italic">
              Barber<span className="text-amber-500">Flow</span>
            </h1>
          </div>
          <button
            onClick={refreshAppointments}
            className="flex items-center gap-2 px-3 py-2 bg-zinc-800/50 rounded-lg hover:bg-zinc-700 transition-colors"
            aria-label="Atualizar"
          >
            <RefreshCw size={18} className={loading ? 'animate-spin': ''} />
          </button>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-12">
        <header className="mb-8 text-center">
          <h1 className="text-3xl font-bold mb-2">
            {isBarber ? 'Agenda do Barbeiro' : 'Meus Agendamentos'}
          </h1>
          <p className="text-zinc-400">
            {isBarber
              ? 'Horários agendados com você - gerencie e conclua serviços'
              : 'Acompanhe seus horários agendados e gerencie cancelamentos'}
          </p>
        </header>

        {/* Filtros */}
        <div className="mb-6">
          <div className="flex flex-wrap gap-2 justify-center mb-4">
            {filterButtons.map(({ id, label }) => (
              <button
                key={id}
                onClick={() => setActiveFilter(id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  activeFilter === id
                    ? 'bg-amber-500 text-white'
                    : 'bg-zinc-800/50 text-zinc-300 hover:bg-zinc-700'
                }`}
                aria-pressed={activeFilter === id}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Filtros de data para cliente */}
        {!isBarber && (
          <div className="mb-6 flex justify-center">
            <div className="relative">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="bg-zinc-800/50 border border-white/10 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                aria-label="Filtrar agendamentos por data"
              />
              <Calendar size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            </div>
          </div>
        )}

        {appointments.length === 0 ? (
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-[2rem] p-12 text-center">
            <Calendar size={48} className="mx-auto text-zinc-600 mb-4" />
            <h2 className="text-xl font-semibold text-white mb-2">
              {isBarber
                ? 'Nenhum agendamento na sua agenda'
                : `Nenhum agendamento ${activeFilter === 'ALL' ? '' : activeFilter.toLowerCase()}`
              }
            </h2>
            <p className="text-zinc-400 mb-6">
              {isBarber
                ? 'Nenhum cliente marcou horário com você ainda.'
                : 'Ajuste os filtros ou marque um novo horário.'
              }
            </p>
            {!isBarber && activeFilter === 'ALL' && (
              <button
                onClick={() => navigate('/agendar')}
                className="bg-white text-zinc-950 font-bold py-3 px-8 rounded-2xl hover:bg-amber-500 transition-all"
              >
                Agendar Horário
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {appointments.map(appointment => {
              const isAdmin = userRole === 'ADMIN';
              const canCancel = !isBarber && !isAdmin && appointment.status === 'PENDING';
              const canConfirm = isBarber && appointment.status === 'PENDING';
              const canComplete = isBarber && appointment.status === 'CONFIRMED';
              const isActionLoading = loadingAction === appointment.id;

              return (
                <div
                  key={appointment.id}
                  className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  role="listitem"
                  aria-label={`Agendamento de ${appointment.service?.name || 'Serviço'} - ${getStatusLabel(appointment.status)}`}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-12 h-12 bg-amber-500/10 rounded-xl flex items-center justify-center">
                        <Scissors size={24} className="text-amber-500" />
                      </div>
                      <div>
                        <h3 className="text-lg font-semibold text-white">{appointment.service?.name || 'Serviço'}</h3>
                        <p className="text-zinc-400 text-sm">
                          R$ {Number(appointment.service?.price || 0).toFixed(2).replace('.', ',')}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-zinc-400">
                      <span className="flex items-center gap-1">
                        <Calendar size={16} aria-hidden="true" />
                        {formatDate(appointment.date)}
                      </span>
                      {isBarber ? (
                        appointment.client && (
                          <span className="flex items-center gap-1">
                            <User size={16} aria-hidden="true" />
                            Cliente: {appointment.client.name}
                          </span>
                        )
                      ) : (
                        appointment.barber && (
                          <span className="flex items-center gap-1">
                            <User size={16} aria-hidden="true" />
                            {appointment.barber.name}
                          </span>
                        )
                      )}
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(appointment.status)}`}
                        aria-label={`Status: ${getStatusLabel(appointment.status)}`}
                      >
                        {getStatusIcon(appointment.status)}
                        <span className="ml-1">{getStatusLabel(appointment.status)}</span>
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {canConfirm && (
                      <button
                        onClick={() => handleConfirmAppointment(appointment.id)}
                        disabled={isActionLoading}
                        className="flex items-center gap-2 px-4 py-2 bg-amber-500/20 border border-amber-500/50 text-amber-400 rounded-lg hover:bg-amber-500/30 transition-all disabled:opacity-50"
                      >
                        {isActionLoading ? <RefreshCw size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                        Confirmar
                      </button>
                    )}
                    {canComplete && (
                      <button
                        onClick={() => handleCompleteAppointment(appointment.id)}
                        disabled={isActionLoading}
                        className="flex items-center gap-2 px-4 py-2 bg-green-500/20 border border-green-500/50 text-green-400 rounded-lg hover:bg-green-500/30 transition-all disabled:opacity-50"
                      >
                        {isActionLoading ? <RefreshCw size={18} className="animate-spin" /> : <CheckCircle2 size={18} />}
                        Concluir
                      </button>
                    )}
                    {canCancel && (
                      <button
                        onClick={() => handleCancelAppointment(appointment.id)}
                        disabled={isActionLoading}
                        className="flex items-center gap-2 px-4 py-2 bg-red-500/20 border border-red-500/50 text-red-400 rounded-lg hover:bg-red-500/30 transition-all disabled:opacity-50"
                      >
                        {isActionLoading ? <RefreshCw size={18} className="animate-spin" /> : <XCircle size={18} />}
                        Cancelar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}