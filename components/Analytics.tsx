import React, { useMemo } from 'react';
import { AppState } from '../types';
import { useTranslation } from '../i18n';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line
} from 'recharts';
import { 
  Activity,
  BarChart3,
  PieChart as PieChartIcon,
  TrendingUp,
  Target
} from 'lucide-react';

interface Props {
  state: AppState;
}

const Analytics: React.FC<Props> = ({ state }) => {
  const { t } = useTranslation(state.settings.language);
  const isDark = state.settings.theme === 'dark';
  const isUrdu = state.settings.language === 'ur' || state.settings.language === 'ar';

  const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#71717a'];

  const expenseByCategory = useMemo(() => {
    const categories: Record<string, number> = {};
    state.expenses.forEach(e => {
      categories[e.category] = (categories[e.category] || 0) + e.amount;
    });
    return Object.entries(categories).map(([name, value]) => ({ 
      name: t(`categories.${name}`), 
      value 
    })).sort((a, b) => b.value - a.value);
  }, [state.expenses, t]);

  const cropComparison = useMemo(() => {
    return state.crops.map(crop => {
      const expenses = state.expenses.filter(e => e.cropId === crop.id).reduce((acc, curr) => acc + curr.amount, 0);
      const sales = state.sales.filter(s => s.cropId === crop.id).reduce((acc, curr) => acc + curr.totalAmount, 0);
      const profit = sales - expenses;
      const margin = sales > 0 ? ((profit / sales) * 100).toFixed(1) : '0';
      
      return {
        name: crop.name,
        expenses,
        sales,
        profit,
        margin: parseFloat(margin)
      };
    });
  }, [state.crops, state.expenses, state.sales]);

  const chartTextColor = isDark ? '#a1a1aa' : '#71717a';
  const chartGridColor = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-zinc-900 p-4 rounded-[1.5rem] border border-gray-100 dark:border-zinc-800 shadow-2xl space-y-2">
          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">{label}</p>
          {payload.map((p: any, i: number) => (
            <div key={i} className="flex justify-between items-center gap-6">
              <div className="flex items-center gap-2">
                <div className="size-2 rounded-full" style={{ backgroundColor: p.color }} />
                <span className="text-xs font-bold text-gray-600 dark:text-zinc-400 uppercase tracking-tighter">{p.name}</span>
              </div>
              <span className="text-sm font-black dark:text-white">{state.settings.currency} {p.value.toLocaleString()}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 animate-reveal pb-28">
      {/* Header */}
      <div className={isUrdu ? 'text-right' : ''}>
        <div className={`flex items-center gap-3 mb-2 ${isUrdu ? 'flex-row-reverse' : ''}`}>
          <div className="p-3 bg-brand-500/10 text-brand-600 rounded-2xl shadow-sm">
            <Activity size={24} />
          </div>
          <h1 className={`text-3xl font-black dark:text-white tracking-tight ${isUrdu ? 'urdu-font text-4xl' : ''}`}>
            Farm <span className="text-gradient">Analytics</span>
          </h1>
        </div>
        <p className="text-gray-500 dark:text-gray-400 font-medium text-sm">Deep insights into your agricultural performance.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Category Breakdown */}
        <div className="card-premium p-6 rounded-[2.5rem] flex flex-col h-[450px]">
          <div className={`flex items-center gap-3 mb-8 ${isUrdu ? 'flex-row-reverse' : ''}`}>
             <PieChartIcon size={18} className="text-brand-600" />
             <h2 className={`text-sm font-black uppercase tracking-widest dark:text-white ${isUrdu ? 'urdu-font' : ''}`}>{t('expense_by_category')}</h2>
          </div>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={expenseByCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={110}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {expenseByCategory.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend 
                  verticalAlign="bottom" 
                  align="center"
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{
                    paddingTop: '20px',
                    fontSize: '9px',
                    fontWeight: '900',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales vs Expenses */}
        <div className="card-premium p-6 rounded-[2.5rem] flex flex-col h-[450px]">
          <div className={`flex items-center gap-3 mb-8 ${isUrdu ? 'flex-row-reverse' : ''}`}>
             <BarChart3 size={18} className="text-blue-500" />
             <h2 className={`text-sm font-black uppercase tracking-widest dark:text-white ${isUrdu ? 'urdu-font' : ''}`}>Production <span className="text-blue-500">Margin</span></h2>
          </div>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cropComparison} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
                <XAxis dataKey="name" stroke={chartTextColor} fontSize={10} tickLine={false} axisLine={false} dy={10} />
                <YAxis stroke={chartTextColor} fontSize={8} tickLine={false} axisLine={false} tickFormatter={(v) => `${v >= 1000 ? (v/1000)+'k' : v}`} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)' }} />
                <Bar dataKey="sales" fill="#10b981" name="Earnings" radius={[4, 4, 0, 0]} barSize={12} />
                <Bar dataKey="expenses" fill="#ef4444" name="Costs" radius={[4, 4, 0, 0]} barSize={12} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Full Width Performance Bar */}
        <div className="lg:col-span-2 card-premium p-8 rounded-[2.5rem] bg-gradient-to-br from-white to-brand-50/20 dark:from-zinc-900 dark:to-zinc-950">
           <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 ${isUrdu ? 'flex-row-reverse' : ''}`}>
              <div className={`flex items-center gap-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                <div className="size-12 bg-brand-500 text-white rounded-2xl flex items-center justify-center shadow-lg fab-shadow">
                  <Target size={24} />
                </div>
                <div className={isUrdu ? 'text-right' : ''}>
                  <h3 className={`text-xl font-black dark:text-white tracking-tight ${isUrdu ? 'urdu-font text-2xl' : ''}`}>Crop Success Rate</h3>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Profitability by Project</p>
                </div>
              </div>
           </div>
           
           <div className="space-y-6">
             {cropComparison.map((crop, i) => (
               <div key={i} className="space-y-2">
                 <div className={`flex justify-between items-end ${isUrdu ? 'flex-row-reverse' : ''}`}>
                    <span className={`text-sm font-black dark:text-zinc-200 ${isUrdu ? 'urdu-font' : ''}`}>{crop.name}</span>
                    <span className={`text-xs font-black ${crop.profit >= 0 ? 'text-brand-600' : 'text-rose-600'}`}>
                      {crop.margin}% Margin
                    </span>
                 </div>
                 <div className="h-3 w-full bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden p-0.5 shadow-inner">
                   <div 
                    className={`h-full rounded-full transition-all duration-1000 ${crop.profit >= 0 ? 'bg-brand-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 'bg-rose-500'}`}
                    style={{ width: `${Math.min(Math.max(crop.margin, 5), 100)}%` }}
                   />
                 </div>
               </div>
             ))}
           </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;