import { useEffect, useState, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../lib/api';
import {
  Users,
  ShieldCheck,
  DollarSign,
  Calendar,
  Clock,
  LogOut,
  ArrowLeft,
  UserX,
  Building,
  AlertCircle,
  FileText,
  Scissors
} from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function FinancialDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [earningsData, setEarningsData] = useState(null);
  const [error, setError] = useState(null);

  // State for weekly report (used by both ADMIN and BARBER)
  const [weeklyData, setWeeklyData] = useState(null);
  const [loadingWeekly, setLoadingWeekly] = useState(false);

  const formatCurrency = (value) => {
    if (!value && value !== 0) return 'R$ 0,00';
    return `R$ ${Number(value).toFixed(2).replace('.', ',')}`;
  };

  const formatMonthYear = (monthStr, yearStr) => {
    if (!monthStr || !yearStr) return 'Mês atual';
    const month = parseInt(monthStr, 10);
    const date = new Date(yearStr, month - 1);
    return format(date, 'MMMM/yyyy', { locale: ptBR });
  };

  const fetchWeeklyData = useCallback(async (barberId) => {
    setLoadingWeekly(true);
    try {
      const now = new Date();
      const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const weekStartStr = weekStart.toISOString().split('T')[0];
      const weekEndStr = weekEnd.toISOString().split('T')[0];

      const { data } = await api.get(
        `/financial/barber/${barberId}/weekly?weekStart=${weekStartStr}&weekEnd=${weekEndStr}`
      );
      setWeeklyData(data);
    } catch (e) {
      console.error('Erro ao buscar relatório semanal:', e);
      setError('Erro ao carregar relatório semanal');
    } finally {
      setLoadingWeekly(false);
    }
  }, []);

  const handleWeeklyReport = useCallback(() => {
    if (user?.role === 'BARBER') {
      fetchWeeklyData(user.id);
    }
  }, [user, fetchWeeklyData]);

  const handleAdminWeeklyReport = useCallback(async () => {
    if (user?.role !== 'ADMIN') return;
    setLoadingWeekly(true);
    try {
      const now = new Date();
      const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6);

      const weekStartStr = weekStart.toISOString().split('T')[0];
      const weekEndStr = weekEnd.toISOString().split('T')[0];

      const { data } = await api.get(
        `/financial/weekly-all?weekStart=${weekStartStr}&weekEnd=${weekEndStr}`
      );
      setWeeklyData(data);
    } catch (e) {
      console.error('Erro ao buscar relatório semanal:', e);
      setError('Erro ao carregar relatório semanal');
    } finally {
      setLoadingWeekly(false);
    }
  }, [user]);

  useEffect(() => {
    const fetchUserAndEarnings = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await api.get('/profile/me');
        setUser(data);
        setRole(data.role);

        const urlParams = new URLSearchParams(location.search);
        const month = urlParams.get('month');
        const year = urlParams.get('year');

        let monthParam = month;
        let yearParam = year;

        if (!monthParam || !yearParam) {
          const now = new Date();
          monthParam = String(now.getMonth() + 1).padStart(2, '0');
          yearParam = now.getFullYear().toString();
        }

        if (data.role === 'ADMIN') {
          if (month && year) {
            const { data: earnings } = await api.get(
              `/financial/monthly?month=${monthParam}&year=${yearParam}`
            );
            setEarningsData(earnings);
          } else {
            const { data: earnings } = await api.get('/financial/total');
            setEarningsData(earnings);
          }
        } else if (data.role === 'BARBER') {
          const { data: earnings } = await api.get(
            `/financial/barber/${data.id}/monthly?month=${monthParam}&year=${yearParam}`
          );
          setEarningsData(earnings);
        } else {
          navigate('/home', { replace: true });
          return;
        }
      } catch (e) {
        console.error('Erro ao carregar dados:', e);
        setError('Erro ao carregar os dados. Tente novamente mais tarde.');
        localStorage.removeItem('@BarberFlow:token');
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchUserAndEarnings();
  }, [navigate, location.search]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return null;

  if (role === 'CLIENT') {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="bg-zinc-800/50 border border-white/10 rounded-3xl p-8 text-center">
          <div className="w-20 h-20 rounded-full bg-red-500/20 mx-auto mb-6 flex items-center justify-center">
            <UserX size={40} className="text-red-400" />
          </div>
          <h2 className="text-2xl font-bold mb-4">Acesso Negado</h2>
          <p className="text-zinc-400 mb-6">Clientes não têm acesso à tela financeira.</p>
          <button
            onClick={() => navigate('/home')}
            className="px-6 py-2 bg-amber-600 text-white rounded-full hover:bg-amber-500 transition-colors"
          >
            Voltar para Home
          </button>
        </div>
      </div>
    );
  }

  if (role === 'ADMIN') {
    return renderAdminDashboard(
      earningsData,
      navigate,
      formatCurrency,
      location,
      formatMonthYear,
      weeklyData,
      loadingWeekly,
      handleWeeklyReport,
      handleAdminWeeklyReport
    );
  }

  if (role === 'BARBER') {
    return renderBarberDashboard(
      earningsData,
      navigate,
      location,
      formatCurrency,
      formatMonthYear,
      error,
      user?.id,
      weeklyData,
      loadingWeekly,
      handleWeeklyReport
    );
  }

  return null;
}

// Renderização para ADMIN - Interface completa
function renderAdminDashboard(
  earningsData,
  navigate,
  formatCurrency,
  location,
  formatMonthYear,
  weeklyData,
  loadingWeekly,
  handleWeeklyReport,
  handleAdminWeeklyReport
) {
  const urlParams = new URLSearchParams(location.search);
  const hasMonthlyParams = urlParams.get('month') && urlParams.get('year');
  const { total, count, appointmentsCount, earnings = [] } = earningsData || {};
  const appointmentsTotal = count || appointmentsCount || 0;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-800 to-zinc-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="border-b border-white/10 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-700 rounded-xl flex items-center justify-center">
                <Building size={20} className="text-zinc-950" />
              </div>
              <h1 className="text-2xl font-bold tracking-tighter uppercase italic">
                Barber<span className="text-amber-500">Flow</span>
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/home', { replace: true })}
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm"
              >
                <ArrowLeft size={16} />
                Início
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('@BarberFlow:token');
                  navigate('/login');
                }}
                className="p-2 rounded-xl bg-zinc-800/50 border border-white/10 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center"
                title="Sair"
              >
                <LogOut size={20} className="text-zinc-400 hover:text-white" />
              </button>
            </div>
          </div>
        </header>

        <main className="py-12">
          {/* Seção de Resumo quando não tem parâmetros mensais */}
          {!hasMonthlyParams && (
            <>
              {/* LUCRO TOTAL - DESTAQUE PRINCIPAL */}
              <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
                <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <p className="text-zinc-400 text-sm mb-1">LUCRO TOTAL</p>
                    <p className="text-4xl md:text-5xl font-bold text-amber-400">{formatCurrency(total)}</p>
                  </div>
                  <div className="flex flex-col items-end gap-2 text-right">
                    <p className="text-zinc-400 text-sm">
                      <span className="font-medium text-white">{appointmentsTotal || 0}</span> agendamentos
                    </p>
                    <p className="text-zinc-500 text-xs">
                      Mês:{' '}
                      {formatMonthYear(
                        String(new Date().getMonth() + 1).padStart(2, '0'),
                        String(new Date().getFullYear())
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* AÇÕES PRINCIPAIS - RELATÓRIOS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                {/* Botão Relatório Mensal */}
                <button
                  onClick={() => {
                    const now = new Date();
                    const month = now.getMonth() + 1;
                    const year = now.getFullYear();
                    const url = `/financial/monthly?month=${month}&year=${year}`;
                    navigate(url);
                  }}
                  className="w-full p-5 bg-zinc-900/50 border border-white/5 rounded-2xl hover:border-amber-500/50 hover:bg-zinc-800/50 transition-all text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                      <FileText size={24} className="text-amber-500" />
                    </div>
                    <div>
                      <p className="text-xl font-semibold text-white">Relatório Mensal</p>
                      <p className="text-zinc-400 text-sm">Ver tabela completa de agendamentos</p>
                    </div>
                  </div>
                </button>

                {/* Botão Relatório Semanal - Admin */}
                <button
                  onClick={() => {
                    const now = new Date();
                    const month = now.getMonth() + 1;
                    const year = now.getFullYear();
                    navigate(`/financial/weekly?month=${month}&year=${year}`);
                  }}
                  disabled={loadingWeekly}
                  className="w-full p-5 bg-zinc-900/50 border border-white/5 rounded-2xl hover:border-amber-500/50 hover:bg-zinc-800/50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                      <Clock size={24} className="text-amber-500" />
                    </div>
                    <div>
                      <p className="text-xl font-semibold text-white">Relatório Semanal</p>
                      <p className="text-zinc-400 text-sm">
                        {loadingWeekly ? 'Carregando...' : 'Ver ganhos da semana passada'}
                      </p>
                    </div>
                  </div>
                </button>
              </div>

              {/* AÇÕES SECUNDÁRIAS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                <button
                  onClick={() => navigate('/perfil')}
                  className="w-full p-4 bg-zinc-900/50 border border-white/5 rounded-xl hover:border-amber-500/50 transition-all text-left text-amber-400"
                >
                  <ShieldCheck size={20} className="mb-2" />
                  <p className="font-medium">Gerenciar Perfil</p>
                </button>
                <button
                  onClick={() => navigate('/servicos/cadastro')}
                  className="w-full p-4 bg-zinc-900/50 border border-white/5 rounded-xl hover:border-amber-500/50 transition-all text-left text-amber-400"
                >
                  <Scissors size={20} className="mb-2" />
                  <p className="font-medium">Gerenciar Serviços</p>
                </button>
              </div>
            </>
          )}

          {/* SEÇÃO RELATÓRIO SEMANAL - aparece quando carregado */}
          {weeklyData && !hasMonthlyParams && (
            <div className="mt-8 bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-2xl font-bold flex items-center gap-2">
                  <Clock size={24} className="text-amber-500" />
                  Relatório Semanal
                </h3>
                <p className="text-zinc-400 text-sm">
                  {format(new Date(weeklyData.weekStart), 'dd/MM/yyyy', { locale: ptBR })} a{' '}
                  {format(new Date(weeklyData.weekEnd), 'dd/MM/yyyy', { locale: ptBR })}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <p className="text-zinc-400 text-sm mb-1">Total da Semana</p>
                  <p className="text-3xl font-bold text-amber-400">{formatCurrency(weeklyData.total)}</p>
                </div>
                <div>
                  <p className="text-zinc-400 text-sm mb-1">Agendamentos</p>
                  <p className="text-3xl font-bold text-amber-400">{weeklyData.count || 0}</p>
                </div>
                <div className="text-right">
                  {weeklyData.barbers && weeklyData.barbers.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-zinc-400 text-sm mb-2">Por barbeiro:</p>
                      <div className="space-y-1 text-sm">
                        {weeklyData.barbers.map((b, idx) => (
                          <div key={idx} className="flex justify-between">
                            <span className="text-zinc-300">{b.barberName}</span>
                            <span className="font-medium text-amber-400">{formatCurrency(b.total)}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-6 pt-6 border-t border-white/10">
                <h4 className="text-lg font-semibold mb-3">Agendamentos da Semana</h4>
                {weeklyData.earnings && weeklyData.earnings.length > 0 ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="py-2 px-3 text-zinc-400 text-sm">Data</th>
                          <th className="py-2 px-3 text-zinc-400 text-sm">Cliente</th>
                          <th className="py-2 px-3 text-zinc-400 text-sm">Serviço</th>
                          <th className="py-2 px-3 text-zinc-400 text-sm text-right">Preço</th>
                        </tr>
                      </thead>
                      <tbody>
                        {weeklyData.earnings.map((item, idx) => (
                          <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="py-2 px-3 text-sm">
                              {format(new Date(item.date), 'dd/MM/yyyy', { locale: ptBR })}
                            </td>
                            <td className="py-2 px-3 text-sm text-white">{item.clientName || 'Cliente'}</td>
                            <td className="py-2 px-3 text-sm text-zinc-300">{item.serviceName}</td>
                            <td className="py-2 px-3 text-sm text-right">{formatCurrency(item.price)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-zinc-400 text-center py-4">
                    Nenhum agendamento encontrado para esta semana.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* DETALHES MENSAIS (quando acessa via /financial/monthly) */}
          {hasMonthlyParams && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
                <Calendar size={28} className="text-amber-500" />
                <span>
                  Relatório Mensal {formatMonthYear(urlParams.get('month'), urlParams.get('year'))}
                </span>
              </h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <DollarSign size={20} className="text-amber-500" />
                    <span>Lucro do Mês</span>
                  </h3>
                  <p className="text-3xl font-bold text-amber-400 mb-2">
                    {formatCurrency(total)}
                  </p>
                  <p className="text-zinc-400 text-sm">
                    {appointmentsTotal || 0} agendamentos completados
                  </p>
                </div>

                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                  <h3 className="text-lg font-semibold mb-4">Agendamentos do Mês</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="py-3 px-4 text-zinc-400 text-sm">Data</th>
                          <th className="py-3 px-4 text-zinc-400 text-sm">Cliente</th>
                          <th className="py-3 px-4 text-zinc-400 text-sm">Serviço</th>
                          <th className="py-3 px-4 text-zinc-400 text-sm">Barbeiro</th>
                          <th className="py-3 px-4 text-zinc-400 text-sm text-right">Preço</th>
                        </tr>
                      </thead>
                      <tbody>
                        {earnings && earnings.length > 0 ? (
                          earnings.map((item, idx) => (
                            <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                              <td className="py-3 px-4 text-sm">
                                {format(new Date(item.date), 'dd/MM/yyyy', { locale: ptBR })}
                              </td>
                              <td className="py-3 px-4 text-sm text-white">{item.clientName || 'Cliente'}</td>
                              <td className="py-3 px-4 text-sm text-zinc-300">{item.serviceName}</td>
                              <td className="py-3 px-4 text-sm text-zinc-300">{item.barberName || 'Barbeiro'}</td>
                              <td className="py-3 px-4 text-sm text-amber-400 font-medium text-right">
                                {formatCurrency(item.price)}
                              </td>
                            </tr>
                          ))
                        ) : null}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

// Renderização para BARBEIRO - IGUAL ao ADMIN, adaptado
function renderBarberDashboard(
  earningsData,
  navigate,
  location,
  formatCurrency,
  formatMonthYear,
  error,
  userId,
  weeklyData,
  loadingWeekly,
  handleWeeklyReport
) {
  const { total, count } = earningsData || { total: 0, count: 0 };
  const urlParams = new URLSearchParams(location.search);
  const month = urlParams.get('month');
  const year = urlParams.get('year');
  const showMonthly = month && year;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-800 to-zinc-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header - IGUAL ao ADMIN */}
        <header className="border-b border-white/10 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-700 rounded-xl flex items-center justify-center">
                <Users size={20} className="text-zinc-950" />
              </div>
              <h1 className="text-2xl font-bold tracking-tighter uppercase italic">
                Barber<span className="text-amber-500">Flow</span>
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/home', { replace: true })}
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm"
              >
                <ArrowLeft size={16} />
                Início
              </button>
              <button
                onClick={() => {
                  const now = new Date();
                  const month = now.getMonth() + 1;
                  const year = now.getFullYear();
                  navigate(`/financial/monthly?month=${month}&year=${year}`);
                }}
                className="p-2 rounded-xl bg-zinc-800/50 border border-white/10 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center"
                title="Relatório mensal"
              >
                <FileText size={20} className="text-zinc-400 hover:text-white" />
              </button>
              <button
                onClick={handleWeeklyReport}
                disabled={loadingWeekly}
                className="p-2 rounded-xl bg-zinc-800/50 border border-white/10 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center"
                title="Relatório semanal"
              >
                <Clock size={20} className="text-zinc-400 hover:text-white" />
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('@BarberFlow:token');
                  navigate('/login');
                }}
                className="p-2 rounded-xl bg-zinc-800/50 border border-white/10 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center"
                title="Sair"
              >
                <LogOut size={20} className="text-zinc-400 hover:text-white" />
              </button>
            </div>
          </div>
        </header>

        <main className="py-12">
          {/* Mensagem de erro */}
          {error && (
            <div className="max-w-3xl mx-auto mb-6">
              <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-400 flex items-center gap-3">
                <AlertCircle size={20} />
                <p>{error}</p>
              </div>
            </div>
          )}

          {/* Seção de Resumo - IGUAL AO ADMIN */}
          {!showMonthly && (
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                  <p className="text-zinc-400 text-sm mb-1">LUCRO TOTAL</p>
                  <p className="text-4xl md:text-5xl font-bold text-amber-400">{formatCurrency(total)}</p>
                </div>
                <div className="flex flex-col items-end gap-2 text-right">
                  <p className="text-zinc-400 text-sm">
                    <span className="font-medium text-white">{count || 0}</span> agendamentos
                  </p>
                  <p className="text-zinc-500 text-xs">
                    Mês atual
                  </p>
                </div>
              </div>
            </div>
          )}

          {showMonthly && (
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <DollarSign size={20} className="text-amber-500" />
                <span>Lucro do Mês {formatMonthYear(month, year)}</span>
              </h3>
              <p className="text-3xl font-bold text-amber-400 mb-2">
                {formatCurrency(total)}
              </p>
              <p className="text-zinc-400 text-sm">
                {count || 0} agendamentos completados
              </p>
            </div>
          )}

          {/* AÇÕES PRINCIPAIS - IGUAL AO ADMIN */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
            <button
              onClick={() => {
                const now = new Date();
                const m = String(now.getMonth() + 1).padStart(2, '0');
                const y = now.getFullYear();
                navigate(`/financial/monthly?month=${m}&year=${y}`);
              }}
              className="w-full p-5 bg-zinc-900/50 border border-white/5 rounded-2xl hover:border-amber-500/50 hover:bg-zinc-800/50 transition-all text-left"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                  <FileText size={24} className="text-amber-500" />
                </div>
                <div>
                  <p className="text-xl font-semibold text-white">Relatório Mensal</p>
                  <p className="text-zinc-400 text-sm">Ver tabela completa de agendamentos</p>
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                const now = new Date();
                const month = String(now.getMonth() + 1).padStart(2, '0');
                const year = now.getFullYear();
                navigate(`/financial/weekly?month=${month}&year=${year}`);
              }}
              disabled={loadingWeekly}
              className="w-full p-5 bg-zinc-900/50 border border-white/5 rounded-2xl hover:border-amber-500/50 hover:bg-zinc-800/50 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-amber-500/20 rounded-xl flex items-center justify-center">
                  <Clock size={24} className="text-amber-500" />
                </div>
                <div>
                  <p className="text-xl font-semibold text-white">Relatório Semanal</p>
                  <p className="text-zinc-400 text-sm">
                    {loadingWeekly ? 'Carregando...' : 'Ver ganhos da semana passada'}
                  </p>
                </div>
              </div>
            </button>
          </div>

          {/* Detalhes por período - IGUAL ao ADMIN */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Calendar size={18} className="text-amber-500" />
                <span>Mensal</span>
              </h4>
              {showMonthly && month && year ? (
                <div>
                  <p className="text-zinc-400 text-sm">Total deste mês: {formatCurrency(total)}</p>
                  <p className="text-zinc-400 text-sm">Número de serviços: {count || 0}</p>
                </div>
              ) : (
                <p className="text-zinc-500 text-sm">Nenhum agendamento completado ainda</p>
              )}
            </div>

            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Clock size={18} className="text-amber-500" />
                <span>Semanal</span>
              </h4>
              {loadingWeekly ? (
                <div className="flex items-center justify-center py-4">
                  <div className="w-6 h-6 border-2 border-amber-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : weeklyData ? (
                <div>
                  <p className="text-zinc-400 text-sm mb-2">
                    <span className="font-medium">Semana:</span>{' '}
                    {format(new Date(weeklyData.weekStart), 'dd/MM/yyyy', { locale: ptBR })} a{' '}
                    {format(new Date(weeklyData.weekEnd), 'dd/MM/yyyy', { locale: ptBR })}
                  </p>
                  <p className="text-2xl font-bold text-amber-400 mb-2">
                    {formatCurrency(weeklyData.total)}
                  </p>
                  <p className="text-zinc-400 text-sm">
                    {weeklyData.count || 0} agendamentos completados
                  </p>
                </div>
              ) : (
                <button
                  onClick={handleWeeklyReport}
                  className="text-amber-400 hover:text-amber-300 transition-colors underline text-sm w-full text-left"
                >
                  Gerar relatório desta semana
                </button>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}