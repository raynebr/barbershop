import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { api } from '../../lib/api';
import {
  Users,
  Shield,
  ShieldCheck,
  DollarSign,
  BarChart2,
  Calendar,
  Clock,
  Folder,
  LogOut,
  ArrowLeft,
  UserX,
  UserCheck,
  Building,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function FinancialDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { from } = useParams();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [earningsData, setEarningsData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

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

  useEffect(() => {
    const fetchUserAndEarnings = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await api.get('/profile/me');
        setUser(data);
        setRole(data.role);

        // Processar parâmetros de URL
        const urlParams = new URLSearchParams(location.search);
        const month = urlParams.get('month');
        const year = urlParams.get('year');

        let monthParam = month;
        let yearParam = year;

        // Preencher parâmetros padrão se não fornecidos
        if (!monthParam || !yearParam) {
          const now = new Date();
          monthParam = String(now.getMonth() + 1).padStart(2, '0');
          yearParam = now.getFullYear().toString();
        }

        // Buscar dados financeiros
        if (data.role === 'ADMIN') {
          // Admin pode ver total geral ou dados por mês
          if (month && year) {
            const { data: earnings } = await api.get(`/financial/monthly?month=${monthParam}&year=${yearParam}`);
            setEarningsData(earnings);
          } else {
            const { data: earnings } = await api.get('/financial/total');
            setEarningsData(earnings);
          }
        } else if (data.role === 'BARBER') {
          const { data: earnings } = await api.get(`/financial/barber/${data.id}/monthly?month=${monthParam}&year=${yearParam}`);
          setEarningsData(earnings);
        } else {
          // Cliente - não deveria estar aqui, redirecionar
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

  // Clientes não podem acessar esta tela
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

  // Renderização baseada no role
  if (role === 'ADMIN') {
    return renderAdminDashboard(earningsData, navigate, formatCurrency, location);
  }

  if (role === 'BARBER') {
    return renderBarberDashboard(earningsData, navigate, location, formatCurrency, formatMonthYear, error, user?.id);
  }

  return null;
}

// Renderização para Admin
function renderAdminDashboard(earningsData, navigate, formatCurrency, location) {
  const urlParams = new URLSearchParams(location.search);
  const hasMonthlyParams = urlParams.get('month') && urlParams.get('year');
  const { total, count, appointmentsCount, earnings } = earningsData || {};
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
              <h1 className="text-2xl font-black tracking-tighter uppercase italic">
                Barber<span className="text-amber-500">Flow</span>
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/home', { replace: true })}
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={18} />
                Início
              </button>
              <button
                onClick={() => {
                  const now = new Date();
                  navigate(`/financial/monthly?month=${now.getMonth() + 1}&year=${now.getFullYear()}`);
                }}
                className="p-2 rounded-xl bg-zinc-800/50 border border-white/10 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center"
                title="Detalhes do mês"
              >
                <Calendar size={20} className="text-zinc-400 hover:text-white" />
              </button>
              <button
                onClick={() => { localStorage.removeItem('@BarberFlow:token'); navigate('/login'); }}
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
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {/* Cartão de Lucros Totais */}
                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <DollarSign size={20} className="text-amber-500" aria-hidden="true" />
                    <span>Lucros Totais</span>
                  </h3>
                  <p className="text-3xl font-bold text-amber-400" aria-label={`Total: R$ ${total || 0}`}>
                    {formatCurrency(total)}
                  </p>
                  <p className="text-zinc-400 text-sm mt-2">
                    Total de agendamentos: <span className="font-medium">{appointmentsTotal || 0}</span>
                  </p>
                </div>

                {/* Cartão de Estatísticas */}
                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <BarChart2 size={20} className="text-amber-500" aria-hidden="true" />
                    <span>Estatísticas</span>
                  </h3>
                  <p className="text-zinc-400 text-sm">Gráficos e análises de receita</p>
                </div>

                {/* Cartão vazio para alinhamento */}
                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <ShieldCheck size={20} className="text-amber-500" aria-hidden="true" />
                    <span>Ações</span>
                  </h3>
                  <p className="text-zinc-400 text-sm">Gerenciar usuários e configurações</p>
                </div>
              </div>

              {/* Seção de Relatórios */}
              <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Calendar size={20} className="text-amber-500" />
                    <span>Relatórios Mensais</span>
                  </h3>
                  <p className="text-zinc-400 text-sm mb-4">Visualizar ganhos por mês específico.</p>
                  <p className="text-xs text-zinc-500">Clique no ícone de calendário acima para ver detalhes</p>
                </div>

                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <Clock size={20} className="text-amber-500" />
                    <span>Relatórios Semanais</span>
                  </h3>
                  <p className="text-zinc-400 text-sm mb-4">Ganhos detalhados por semana (em breve)</p>
                </div>
              </div>
            </>
          )}

          {/* Seção de Detalhes Mensais quando tem parâmetros */}
          {hasMonthlyParams && (
            <>
              <div className="mb-8">
                <h2 className="text-2xl font-bold mb-4 flex items-center gap-3">
                  <Calendar size={28} className="text-amber-500" />
                  <span>
                    Relatório Mensal {formatMonthYear(urlParams.get('month'), urlParams.get('year'))}
                  </span>
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {/* Lucros do mês */}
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

                  {/* Resumo por barbeiro (quando Admin vê todos) */}
                  <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                    <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                      <ShieldCheck size={20} className="text-amber-500" />
                      <span>Todos os Barbeiros</span>
                    </h3>
                    <p className="text-zinc-400 text-sm">
                      Dados consolidados de todos os profissionais
                    </p>
                  </div>
                </div>
              </div>

              {/* Lista de agendamentos */}
              {earnings && earnings.length > 0 ? (
                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
                  <h3 className="text-lg font-semibold mb-4">Agendamentos do Mês</h3>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-white/10">
                          <th className="py-3 px-4 text-zinc-400">Data</th>
                          <th className="py-3 px-4 text-zinc-400">Cliente</th>
                          <th className="py-3 px-4 text-zinc-400">Serviço</th>
                          <th className="py-3 px-4 text-zinc-400">Barbeiro</th>
                          <th className="py-3 px-4 text-zinc-400 text-right">Preço</th>
                        </tr>
                      </thead>
                      <tbody>
                        {earnings.map((item, idx) => (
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
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : (
                <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 text-center">
                  <p className="text-zinc-400">Nenhum agendamento encontrado para este mês.</p>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

// Renderização para Barbeiro
function renderBarberDashboard(earningsData, navigate, location, formatCurrency, formatMonthYear, error, userId) {
  const { total, count } = earningsData || {};
  const urlParams = new URLSearchParams(location.search);
  const month = urlParams.get('month');
  const year = urlParams.get('year');
  const showMonthly = month && year;

  const [weeklyData, setWeeklyData] = useState(null);
  const [loadingWeekly, setLoadingWeekly] = useState(false);

  const handleRefresh = () => {
    // Refresh is handled by the parent component
  };

  const handleWeeklyReport = async () => {
    setLoadingWeekly(true);
    try {
      const now = new Date();
      const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay()); // Início da semana (domingo)
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekEnd.getDate() + 6); // Fim da semana (sábado)

      const weekStartStr = weekStart.toISOString().split('T')[0];
      const weekEndStr = weekEnd.toISOString().split('T')[0];

      const { data } = await api.get(`/financial/barber/${userId}/weekly?weekStart=${weekStartStr}&weekEnd=${weekEndStr}`);
      setWeeklyData(data);
    } catch (e) {
      console.error('Erro ao buscar relatório semanal:', e);
      setError('Erro ao carregar relatório semanal');
    } finally {
      setLoadingWeekly(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-800 to-zinc-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <header className="border-b border-white/10 bg-zinc-950/50 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-amber-700 rounded-xl flex items-center justify-center">
                <Users size={20} className="text-zinc-950" />
              </div>
              <h1 className="text-2xl font-black tracking-tighter uppercase italic">
                Barber<span className="text-amber-500">Flow</span>
              </h1>
            </div>

            <div className="flex items-center gap-4">
              <button
                onClick={() => navigate('/home', { replace: true })}
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors"
              >
                <ArrowLeft size={18} />
                Início
              </button>
              <button
                onClick={() => {
                  const now = new Date();
                  navigate(`/financial-dashboard?month=${now.getMonth() + 1}&year=${now.getFullYear()}`);
                }}
                className="p-2 rounded-xl bg-zinc-800/50 border border-white/10 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center"
                title="Detalhes do mês"
              >
                <Calendar size={20} className="text-zinc-400 hover:text-white" />
              </button>
              <button
                onClick={() => { localStorage.removeItem('@BarberFlow:token'); navigate('/login'); }}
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

          {/* Resumo dos ganhos */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <DollarSign size={20} className="text-amber-500" aria-hidden="true" />
              <span>Meus Ganhos</span>
            </h3>

            {showMonthly && month && year ? (
              <p className="text-zinc-400 mb-4">
                <span className="font-medium">Mês:</span> {formatMonthYear(month, year)}
              </p>
            ) : (
              <p className="text-zinc-400 mb-4">Selecione um mês para ver seus ganhos</p>
            )}

            <p className="text-2xl font-bold text-amber-400" aria-label={`Total: R$ ${total || 0}`}>
              {formatCurrency(total)}
            </p>
            {count !== undefined && (
              <p className="text-zinc-400 text-sm">
                <span className="font-medium">{count}</span> agendamentos completados
              </p>
            )}
          </div>

          {/* Detalhes por período */}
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
                    <span className="font-medium">Semana:</span> {format(new Date(weeklyData.weekStart), 'dd/MM/yyyy', { locale: ptBR })} a {format(new Date(weeklyData.weekEnd), 'dd/MM/yyyy', { locale: ptBR })}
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