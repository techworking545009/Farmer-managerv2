import React, { useMemo, useState } from 'react';
import { AppState } from '../types';
import { useTranslation } from '../i18n';
import { 
  TrendingUp, 
  TrendingDown, 
  FileSearch, 
  Banknote, 
  Wheat, 
  EyeOff, 
  PlusCircle,
  ChevronDown,
  ChevronUp,
  Sparkles,
  AlertTriangle,
  ReceiptText,
  Activity,
  ArrowRight,
  ArrowLeft,
  CalendarDays,
  CheckCircle,
  Lock
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface Props {
  state: AppState;
}

const Dashboard: React.FC<Props> = ({ state }) => {
  const { t } = useTranslation(state.settings.language);
  const { privacyMode, targetProfit, userName, readOnlyMode } = state.settings;
  const isUrdu = ['ur', 'ar'].includes(state.settings.language);

  const [isExpensesExpanded, setIsExpensesExpanded] = useState(false);
  const [isTasksExpanded, setIsTasksExpanded] = useState(false);

  const stats = useMemo(() => {
    const totalExpenses = state.expenses.reduce((acc, curr) => acc + curr.amount, 0);
    const totalSales = state.sales.reduce((acc, curr) => acc + curr.totalAmount, 0);
    const profit = totalSales - totalExpenses;
    const pendingTasks = state.tasks.filter(t => t.status === 'Pending').length;

    return {
      cropsCount: state.crops.length,
      totalExpenses,
      totalSales,
      profit,
      isProfit: profit >= 0,
      pendingTasks
    };
  }, [state]);

  const formatCurrency = (val: number) => {
    if (privacyMode) return '••••';
    return `${state.settings.currency} ${val.toLocaleString()}`;
  };

  const getCropName = (id: string) => state.crops.find(c => c.id === id)?.name || 'General';

  const upcomingTasksSlice = useMemo(() => {
    const sorted = state.tasks
      .filter(t => t.status === 'Pending')
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
    return isTasksExpanded ? sorted.slice(0, 10) : sorted.slice(0, 4);
  }, [state.tasks, isTasksExpanded]);

  const recentExpensesSlice = useMemo(() => {
    const reversed = [...state.expenses].reverse();
    return isExpensesExpanded ? reversed.slice(0, 10) : reversed.slice(0, 4);
  }, [state.expenses, isExpensesExpanded]);

  const profitProgress = targetProfit > 0 ? Math.min(100, Math.max(0, (stats.profit / targetProfit) * 100)) : 0;

  return (
    <div className="space-y-6 sm:space-y-8 animate-reveal">
      {/* Header */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 bg-brand-100 dark:bg-brand-900/30 text-brand-700 dark:text-brand-300 text-[10px] font-black uppercase tracking-widest rounded-full border border-brand-200/50 dark:border-brand-800/50 shadow-sm flex items-center gap-1.5">
              <Sparkles size={12} className="text-brand-500" />
              {new Date().toLocaleDateString(state.settings.language, { weekday: 'long', day: 'numeric', month: 'short' })}
            </span>
            {privacyMode && (
               <span className="px-3 py-1 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-[10px] font-black uppercase tracking-widest rounded-full border border-amber-200/50 dark:border-amber-800/50 shadow-sm flex items-center gap-1.5">
                <EyeOff size={12} />
                {t('privacy_active')}
              </span>
            )}
            {readOnlyMode && (
              <span className="px-3 py-1 bg-rose-100 dark:bg-rose-900/30 text-rose-700 dark:text-rose-400 text-[10px] font-black uppercase tracking-widest rounded-full border border-rose-200/50 dark:border-rose-800/50 shadow-sm flex items-center gap-1.5">
                <Lock size={12} />
                {isUrdu ? 'صرف دیکھنے کی اجازت' : 'Locked Mode'}
              </span>
            )}
          </div>
          <h1 className={`text-3xl sm:text-4xl font-black tracking-tight ${isUrdu ? 'urdu-font text-4xl sm:text-5xl pt-2' : ''}`}>
            {t('welcome_back')}, <span className="text-brand-500">{userName}</span>
          </h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">
            {isUrdu ? 'آپ کے فارم کی تازہ ترین صورتحال یہاں ہے' : 'Your farm overview is ready for review.'}
          </p>
        </div>

        {!readOnlyMode && (
          <div className="flex flex-wrap gap-2 w-full lg:w-auto">
            <QuickActionLink to="/expenses" icon={FileSearch} label={t('nav_add_expense')} color="bg-rose-500" isUrdu={isUrdu} />
            <QuickActionLink to="/sales" icon={TrendingUp} label={t('nav_add_sale')} color="bg-brand-500" isUrdu={isUrdu} />
            <QuickActionLink to="/tasks" icon={PlusCircle} label={t('add_task')} color="bg-blue-600" isUrdu={isUrdu} />
          </div>
        )}
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label={t('total_crops')} value={stats.cropsCount} icon={Wheat} color="text-brand-500" bg="bg-brand-50 dark:bg-brand-900/20" />
        <StatCard label={t('total_expenses')} value={formatCurrency(stats.totalExpenses)} icon={FileSearch} color="text-rose-500" bg="bg-rose-50 dark:bg-rose-900/20" />
        <StatCard label={t('total_earnings')} value={formatCurrency(stats.totalSales)} icon={Banknote} color="text-emerald-500" bg="bg-emerald-50 dark:bg-emerald-900/20" />
        <StatCard 
          label={t('net_profit')} 
          value={formatCurrency(Math.abs(stats.profit))} 
          icon={stats.isProfit ? TrendingUp : TrendingDown} 
          color={stats.isProfit ? "text-blue-500" : "text-rose-600"} 
          bg={stats.isProfit ? "bg-blue-50 dark:bg-blue-900/20" : "bg-rose-50 dark:bg-rose-900/20"} 
        />
      </div>

      {/* Target Progress */}
      {targetProfit > 0 && (
        <div className="card-premium p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex-1 w-full space-y-3">
              <div className="flex items-center justify-between">
                <h2 className={`text-lg font-black dark:text-white ${isUrdu ? 'urdu-font text-xl' : ''}`}>{t('target_profit')}</h2>
                <span className="text-2xl font-black text-brand-600">{Math.round(profitProgress)}%</span>
              </div>
              <div className="h-3 bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden border dark:border-white/5">
                <div 
                  className="h-full bg-brand-500 transition-all duration-1000 ease-out shadow-lg"
                  style={{ width: `${profitProgress}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] font-black text-gray-400 uppercase tracking-widest">
                <span>{formatCurrency(stats.profit)}</span>
                <span>{formatCurrency(targetProfit)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dashboard Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Expenses */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className={`text-xl font-black dark:text-white flex items-center gap-2 ${isUrdu ? 'urdu-font' : ''}`}>
              <ReceiptText size={20} className="text-rose-500" />
              {t('recent_expenses')}
            </h2>
            <Link to="/expenses" className="text-xs font-bold text-brand-600 hover:underline">{isUrdu ? 'سب دیکھیں' : 'View All'}</Link>
          </div>
          <div className="card-premium divide-y dark:divide-white/5 overflow-hidden">
            {recentExpensesSlice.length === 0 ? (
              <div className="p-12 text-center text-gray-400 font-bold">{t('no_expenses')}</div>
            ) : recentExpensesSlice.map((exp) => (
              <div key={exp.id} className="p-4 flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="size-11 bg-gray-100 dark:bg-zinc-800 rounded-2xl flex items-center justify-center text-gray-400">
                    <ReceiptText size={20} />
                  </div>
                  <div>
                    <p className={`text-sm font-black text-md-on-surface ${isUrdu ? 'urdu-font' : ''}`}>{t(`categories.${exp.category}`)}</p>
                    <div className="flex items-center gap-2 mt-0.5 text-[10px] font-bold text-gray-400 uppercase tracking-tight">
                       <span className="text-brand-600">{getCropName(exp.cropId)}</span>
                       <span>•</span>
                       <span>{exp.date}</span>
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-base font-black text-rose-500">-{formatCurrency(exp.amount)}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Tasks */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className={`text-xl font-black dark:text-white flex items-center gap-2 ${isUrdu ? 'urdu-font' : ''}`}>
              <Activity size={20} className="text-blue-500" />
              {t('upcoming_tasks')}
            </h2>
            <Link to="/tasks" className="text-xs font-bold text-brand-600 hover:underline">{isUrdu ? 'سب دیکھیں' : 'View All'}</Link>
          </div>
          <div className="card-premium divide-y dark:divide-white/5 overflow-hidden">
            {upcomingTasksSlice.length === 0 ? (
              <div className="p-12 text-center text-gray-400 font-bold">{t('no_tasks')}</div>
            ) : upcomingTasksSlice.map((task) => (
              <div key={task.id} className="p-4 flex items-center justify-between hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-4">
                  <div className={`size-11 rounded-2xl flex items-center justify-center ${new Date(task.dueDate) < new Date() ? 'bg-rose-50 text-rose-500' : 'bg-blue-50 text-blue-500'} dark:bg-zinc-800`}>
                    <Activity size={20} />
                  </div>
                  <div>
                    <p className={`text-sm font-black truncate-text max-w-[150px] sm:max-w-xs ${isUrdu ? 'urdu-font' : ''}`}>{task.title}</p>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-tight mt-0.5">{getCropName(task.cropId)}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="flex items-center gap-1.5 text-[10px] font-black text-gray-400 uppercase">
                    <CalendarDays size={12} />
                    <span>{task.dueDate}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>
    </div>
  );
};

const QuickActionLink = ({ to, icon: Icon, label, color, isUrdu }: any) => (
  <Link 
    to={to} 
    state={{ openAdd: true }}
    className={`flex items-center justify-center gap-2 px-5 py-3.5 ${color} text-white rounded-full transition-all shadow-md hover:shadow-lg active:scale-95 flex-1 sm:flex-none`}
  >
    <Icon size={18} />
    <span className={`text-[10px] font-black uppercase tracking-widest ${isUrdu ? 'urdu-font text-xs tracking-normal normal-case' : ''}`}>
      {label}
    </span>
  </Link>
);

const StatCard = ({ label, value, icon: Icon, color, bg }: any) => (
  <div className="card-premium p-5 flex flex-col justify-between h-32 sm:h-36">
    <div className={`size-9 sm:size-10 ${bg} ${color} rounded-xl flex items-center justify-center shadow-inner`}>
      <Icon size={20} />
    </div>
    <div>
      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-0.5">{label}</p>
      <h3 className="text-lg sm:text-xl font-black truncate leading-none">{value}</h3>
    </div>
  </div>
);

export default Dashboard;