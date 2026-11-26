import { useEffect, useState } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { api } from '../../lib/api';
import {
  Users,
  Shield,
  DollarSign,
  BarChart2,
  Calendar,
  Clock,
  Folder,
  LogOut,
  ArrowLeft,
  UserX,
  UserCheck,
  Building
} from 'lucide-react';

export default function FinancialDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { from } = useParams();

  const [user, setUser] = useState(null);
  const [loading = true, setLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [earningsData, setEarningsData] = useState(null);
  const [showTotal, setShowTotal] = useState(false);
  const [showMonthly, setShowMonthly] = useState(false);
  const [showWeekly, setShowWeekly] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const { data } = await api.get('/profile/me');
        setUser(data);
        setRole(data.role);
        await fetchEarningsData();
      } catch (e) {
        console.error('Erro ao carregar perfil:', e);
        localStorage.removeItem('@BarberFlow:token');
        navigate('/login');
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [navigate]);

  useEffect(() => {
    const fetchEarningsData = async () => {
      if (!user) return;

      try {
        // Verificar se é dashboard total (admin) ou individual
        const path = location.pathname;

        if (role === 'ADMIN') {
          // Admin vê lucros totais
          const { data } = await api.get('/financial/total');
          setEarningsData(data);
          setShowTotal(true);
        } else if (role === 'BARBER') {
          // Barbeiro vê seus ganhos
          // Verificar se tem parâmetros de mês/semana na URL
          const urlParams = new URLSearchParams(location.search);
          const month = urlParams.get('month');
          const year = urlParams.get('year');

          if (month && year) {
            const { data } = await api.get(`/financial/barber/${user.id}/monthly?month=${month}&year=${year}`);
            setEarningsData(data);
            setShowMonthly(true);
          } else {
            // Por padrão, mostrar mês atual
            const now = new Date();
            const currentMonth = String(now.getMonth() + 1).padStart(2, '0');
            const currentYear = now.getFullYear();

            const { data } = await api.get(`/financial/barber/${user.id}/monthly?month=${currentMonth}&year=${currentYear}`);
            setEarningsData(data);
            setShowMonthly(true);
          }
        } else {
          // Cliente - não deveria estar aqui, redirecionar
          navigate('/home');
        }
      } catch (error) {
        console.error('Erro ao buscar dados financeiros:', error);
        setEarningsData(null);
      }
    };

    fetchEarningsData();
  }, [role, location.pathname, location.search]);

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
    return renderAdminDashboard();
  }

  if (role === 'BARBER') {
    return renderBarberDashboard();
  }

  return null;
}

// Renderização para Admin
function renderAdminDashboard() {
  const { total, count } = earningsData || {};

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
                onClick={() => localStorage.removeItem('@BarberFlow:token'), navigate('/login')}
                className="p-2 rounded-xl bg-zinc-800/50 border border-white/10 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center"
                title="Sair"
              >
                <LogOut size={20} className="text-zinc-400 hover:text-white" />
              </button>
            </div>
          </div>
        </header>

        <main className="py-12">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <!-- Cartão de Lucros Totais -->
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <DollarSign size={20} className="text-amber-500" /> Lucros Totais
              </h3>
              <p className="text-3xl font-bold text-amber-400">{total > 0 ? `R$ ${total.toFixed(2)}` : 'R$ 0,00'}</p>
              <p className="text-zinc-400 text-sm mt-2">Total de agendamentos: {count || 0}</p>
            </div>

            <!-- Cartão de Mês Atual -->
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Calendar size={20} className="text-amber-500" /> Mês Atual
              </h3>
              <p className="text-zinc-400 text-sm">Ver detalhes por mês</p>
              <a
                href={`/financial/monthly?month=${new Date().getMonth() + 1}&year=${new Date().getFullYear()}`}
                className="mt-3 text-amber-400 hover:text-amber-300 transition-colors underline"
              >
                Ver detalhes
              </a>
            </div>

            <!-- Cartão de Barra -->
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <BarChart2 size={20} className="text-amber-500" /> Estatísticas
              </h3>
              <p className="text-zinc-400 text-sm">Gráficos de receita</p>
            </div>
          </div>

          <!-- Seção de Relatórios -->
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Calendar size={20} className="text-amber-500" /> Relatórios Mensais
              </h3>
              <p className="text-zinc-400 text-sm">Visualizar ganhos por mês específico</p>
              <p className="mt-4 text-sm text-zinc-500">Use: /financial/monthly?month=1&year=2024</p>
            </div>

            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Clock size={20} className="text-amber-500" /> Relatórios Semanais
              </h3>
              <p className="text-zinc-400 text-sm">Ganhos por semana</p>
              <p className="mt-4 text-sm text-zinc-500">Use: /financial/barber/{id}/weekly?weekStart=2024-01-01&weekEnd=2024-01-07</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

// Renderização para Barbeiro
function renderBarberDashboard() {
  const { total, count } = earningsData || {};
  const { month, year } = earningsData || {};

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
                onClick={() => localStorage.removeItem('@BarberFlow:token'), navigate('/login')}
                className="p-2 rounded-xl bg-zinc-800/50 border border-white/10 hover:bg-amber-500/20 hover:border-amber-500/50 transition-all flex items-center justify-center"
                title="Sair"
              >
                <LogOut size={20} className="text-zinc-400 hover:text-white" />
              </button>
            </div>
          </div>
        </header>

        <main className="py-12">
          {/* Resumo dos ganhos */}
          <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6 mb-8">
            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <DollarSign size={20} className="text-amber-500" /> Meus Ganhos
            </h3>

            {showMonthly && month && year ? (
              <p className="text-zinc-400 mb-4">
                <span className="font-medium">Mês:</span> {month}/{(year?.split('-')[0] || new Date().getFullYear())}
              </p>
            ) : (
              <p className="text-zinc-400 mb-4">Selecione um mês para ver seus ganhos</p>
            )}

            <p className="text-2xl font-bold text-amber-400">{total > 0 ? `R$ ${total.toFixed(2)}` : 'R$ 0,00'}</p>
            {count !== undefined && <p className="text-zinc-400 text-sm">{count} agendamentos completados</p>}
          </div>

          {/* Detalhes por período */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h4 className="text-semibold mb-4 flex items-center gap-2">
                <Calendar size={18} className="text-amber-500" /> Mensal
              </h4>
              {showMonthly && month && year ? (
                <div>
                  <p className="text-zinc-400 text-sm">Total deste mês: R$ {total?.toFixed(2) || '0,00'}</p>
                  <p className="text-zinc-400 text-sm">Número de serviços: {count || 0}</p>
                </div>
              ) : (
                <p className="text-zinc-500 text-sm">Nenhum agendamento completado ainda</p>
              )}
            </div>

            <div className="bg-zinc-900/50 backdrop-blur-xl border border-white/5 rounded-3xl p-6">
              <h4 className="text-semibold mb-4 flex items-center gap-2">
                <Clock size={18} className="text-amber-500" /> Semanal
              </h4>
              <p className="text-zinc-500 text-sm">Ver ganhos semanais específicos</p>
              <p className="mt-3 text-sm text-zinc-500">Use: /financial/barber/{id}/weekly?weekStart=2024-01-01&weekEnd=2024-01-07</p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}