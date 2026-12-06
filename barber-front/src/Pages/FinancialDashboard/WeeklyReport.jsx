import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { api } from '../../lib/api';

const formatCurrency = (value) => {
  if (!value && value !== 0) return 'R$ 0,00';
  return `R$ ${Number(value).toFixed(2).replace('.', ',')}`;
};

import {
  Users,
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
  AlertCircle,
  TrendingUp,
  FileText,
  Scissors
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export default function WeeklyReport() {
  const navigate = useNavigate();
  const location = useLocation();
  const { from } = useParams();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [weeklyData, setWeeklyData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchUserAndWeekly = async () => {
      setLoading(true);
      setError(null);
      try {
        const { data } = await api.get('/profile/me');
        setUser(data);
        setRole(data.role);

        // Processar parâmetros de URL (opcional - pode ser usado para filtrar semana específica)
        const urlParams = new URLSearchParams(location.search);

        // Calcular datas da semana
        const now = new Date();
        const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);

        const weekStartStr = weekStart.toISOString().split('T')[0];
        const weekEndStr = weekEnd.toISOString().split('T')[0];

        if (data.role === 'ADMIN') {
          // Admin busca relatório semanal
          const { data: weekly } = await api.get(`/financial/weekly-all?weekStart=${weekStartStr}&weekEnd=${weekEndStr}`);
          setWeeklyData(weekly);
        } else if (data.role === 'BARBER') {
          const { data: earnings } = await api.get(`/financial/barber/${data.id}/weekly?weekStart=${weekStartStr}&weekEnd=${weekEndStr}`);
          setWeeklyData(earnings);
        } else {
          navigate('/home', { replace: true });
        }
      } catch (e) {
        console.error('Erro ao carregar relatório semanal:', e);
        setError('Erro ao carregar relatório semanal');
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };
    fetchUserAndWeekly();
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

  // Renderização baseada no role
  if (role === 'ADMIN') {
    return renderAdminWeeklyReport(weeklyData, navigate, formatCurrency);
  }

  if (role === 'BARBER') {
    return renderBarberWeeklyReport(weeklyData, navigate, formatCurrency, user.id);
  }

  return null;
}

// Formata o período da semana
const formatWeekStartEnd = (weekStart, weekEnd) => {
  return `${format(new Date(weekStart), 'dd/MM/yyyy', { locale: ptBR })} a ${format(new Date(weekEnd), 'dd/MM/yyyy', { locale: ptBR })}`;
};

// Renderização para ADMIN - Relatório Semanal
function renderAdminWeeklyReport(weeklyData, navigate, formatCurrency) {
  if (!weeklyData) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-800 to-zinc-900 text-white p-6">
        <div className="max-w-7xl mx-auto">
          <div className="py-12">
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
              <p className="text-zinc-400 text-center text-sm mb-4">Carregando dados...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { total, count, barbers, earnings } = weeklyData;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-800 to-zinc-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header - Igual ao FinancialDashboard Admin */}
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
                onClick={() => navigate('/financial', { replace: true })}
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm"
              >
                <ArrowLeft size={16} />
                Voltar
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
          {/* Resumo Semanal */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Clock size={20} className="text-amber-500" />
              <span>Relatório Semanal</span>
            </h3>
            <p className="text-zinc-400 text-sm">
              {formatWeekStartEnd(weeklyData.weekStart, weeklyData.weekEnd)}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-zinc-400 text-sm mb-1">Total</p>
                <p className="text-3xl font-bold text-amber-400">{formatCurrency(total)}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-sm mb-1">Agendamentos</p>
                <p className="text-3xl font-bold text-amber-400">{count || 0}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-sm mb-1">Barbeiros</p>
                <p className="text-3xl font-bold text-amber-400">{barbers ? barbers.length : 0}</p>
              </div>
            </div>
          </div>

          {/* Agendamentos da Semana */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
            <h3 className="text-lg font-semibold mb-4">Agendamentos da Semana</h3>
            {earnings && earnings.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="py-3 px-4 text-zinc-400 text-sm">Data</th>
                      <th className="py-3 px-4 text-zinc-400 text-sm">Cliente</th>
                      <th className="py-3 px-4 text-zinc-400 text-sm">Serviço</th>
                      <th className="py-3 px-4 text-zinc-400 text-sm text-right">Preço</th>
                    </tr>
                  </thead>
                  <tbody>
                    {earnings.map((item, idx) => (
                      <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4 text-sm">
                          {format(new Date(item.date), 'dd/MM/yyyy', { locale: ptBR })}
                        </td>
                        <td className="py-3 px-4 text-sm text-white">
                          {item.clientName || 'Cliente'}
                        </td>
                        <td className="py-3 px-4 text-sm text-zinc-300">
                          {item.serviceName}
                        </td>
                        <td className="py-3 px-4 text-sm text-right">
                          R$ {item.price}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-zinc-400 text-center py-4">Nenhum agendamento encontrado para esta semana.</p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}

// Renderização para BARBEIRO - Relatório Semanal
function renderBarberWeeklyReport(weeklyData, navigate, formatCurrency, formatPeriod, barberId) {
  if (!weeklyData) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-800 to-zinc-900 text-white p-6">
        <div className="max-w-7xl mx-auto">
          <div className="py-12">
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
              <p className="text-zinc-400 text-center text-sm mb-4">Carregando dados...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { total, count, earnings } = weeklyData;

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-900 via-zinc-800 to-zinc-900 text-white p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header - Igual ao FinancialDashboard Barber */}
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
                onClick={() => navigate('/financial', { replace: true })}
                className="flex items-center gap-2 text-zinc-400 hover:text-white transition-colors text-sm"
              >
                <ArrowLeft size={16} />
                Voltar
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
          {/* Resumo Semanal */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Clock size={20} className="text-amber-500" />
              <span>Meus Ganhos - Semana</span>
            </h3>
            <p className="text-zinc-400 text-sm">
              {formatWeekStartEnd(weeklyData.weekStart, weeklyData.weekEnd)}
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-zinc-400 text-sm mb-1">Total</p>
                <p className="text-3xl font-bold text-amber-400">{formatCurrency(total)}</p>
              </div>
              <div>
                <p className="text-zinc-400 text-sm mb-1">Agendamentos</p>
                <p className="text-3xl font-bold text-amber-400">{count || 0}</p>
              </div>
            </div>
          </div>

          {/* Agendamentos da Semana */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
            <h3 className="text-lg font-semibold mb-4">Agendamentos da Semana</h3>
            {earnings && earnings.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/10">
                      <th className="py-3 px-4 text-zinc-400 text-sm">Data</th>
                      <th className="py-3 px-4 text-zinc-400 text-sm">Serviço</th>
                      <th className="py-3 px-4 text-zinc-400 text-sm text-right">Preço</th>
                    </tr>
                  </thead>
                  <tbody>
                    {earnings.map((item, idx) => (
                      <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="py-3 px-4 text-sm">
                          {format(new Date(item.date), 'dd/MM/yyyy', { locale: ptBR })}
                        </td>
                        <td className="py-3 px-4 text-sm text-zinc-300">
                          {item.serviceName}
                        </td>
                        <td className="py-3 px-4 text-sm text-right">
                          R$ {item.price}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-zinc-400 text-center py-4">Nenhum agendamento encontrado para esta semana.</p>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}