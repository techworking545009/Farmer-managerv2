import React, { useMemo, useState } from 'react';
import { AppState, ExpenseCategory } from '../types';
import { useTranslation } from '../i18n';
import { Printer, Filter, X, Calendar, PieChart as PieChartIcon, Banknote, FileSearch, BarChart as BarChartIcon, Target, TrendingUp, AlertCircle, Edit3, Save, LayoutPanelLeft, FileText, Download, Wallet, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  ComposedChart,
  PieChart,
  Pie,
  Legend
} from 'recharts';
import DatePicker from './DatePicker';

interface Props {
  state: AppState;
  onSetBudget: (category: string, amount: number) => void;
}

const CATEGORIES: ExpenseCategory[] = [
  'Seeds', 'Fertilizer', 'Insecticide', 'Pesticide', 'Machinery', 'Equipment Purchase', 'Equipment Repair',
  'Electricity Bill', 'Worker Salary', 'Fuel', 'Owner Payment', 'Other'
];

const COLORS = ['#10b981', '#ef4444', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#71717a'];

const Reports: React.FC<Props> = ({ state, onSetBudget }) => {
  const { t } = useTranslation(state.settings.language);
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [filterCategory, setFilterCategory] = useState<ExpenseCategory | 'All'>('All');
  
  const [budgetingPeriod, setBudgetingPeriod] = useState<'Monthly' | 'Yearly'>('Monthly');
  const [editingBudgetCategory, setEditingBudgetCategory] = useState<string | null>(null);
  const [tempBudgetAmount, setTempBudgetAmount] = useState<string>('');

  const isUrdu = state.settings.language === 'ur';
  const isDark = state.settings.theme === 'dark';

  // [FILTERING LOGIC]
  const filteredExpenses = useMemo(() => {
    return state.expenses.filter(e => {
      const matchDate = (!filterStartDate || e.date >= filterStartDate) && 
                        (!filterEndDate || e.date <= filterEndDate);
      const matchCategory = filterCategory === 'All' || e.category === filterCategory;
      return matchDate && matchCategory;
    });
  }, [state.expenses, filterStartDate, filterEndDate, filterCategory]);

  const filteredSales = useMemo(() => {
    return state.sales.filter(s => {
      const matchDate = (!filterStartDate || s.date >= filterStartDate) && 
                        (!filterEndDate || s.date <= filterEndDate);
      return matchDate;
    });
  }, [state.sales, filterStartDate, filterEndDate]);

  const reportData = useMemo(() => {
    return state.crops.map(crop => {
      const cropExpenses = filteredExpenses.filter(e => e.cropId === crop.id);
      const cropSales = filteredSales.filter(s => s.cropId === crop.id);
      
      const totalExp = cropExpenses.reduce((acc, curr) => acc + curr.amount, 0);
      const totalSale = cropSales.reduce((acc, curr) => acc + curr.totalAmount, 0);
      const profit = totalSale - totalExp;
      
      return {
        ...crop,
        totalExp,
        totalSale,
        profit,
        isProfit: profit >= 0
      };
    }).filter(crop => crop.totalExp > 0 || crop.totalSale > 0);
  }, [state.crops, filteredExpenses, filteredSales]);

  const totals = useMemo(() => {
    const totalExp = reportData.reduce((acc, curr) => acc + curr.totalExp, 0);
    const totalSale = reportData.reduce((acc, curr) => acc + curr.totalSale, 0);
    const profit = totalSale - totalExp;
    return { totalExp, totalSale, profit };
  }, [reportData]);

  // [BUDGETING LOGIC]
  const currentPeriodExpenses = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    return state.expenses.filter(e => {
      const d = new Date(e.date);
      if (budgetingPeriod === 'Monthly') {
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      } else {
        return d.getFullYear() === currentYear;
      }
    });
  }, [state.expenses, budgetingPeriod]);

  const budgetStats = useMemo(() => {
    const stats = CATEGORIES.map(cat => {
      const spent = currentPeriodExpenses
        .filter(e => e.category === cat)
        .reduce((sum, e) => sum + e.amount, 0);
      const budget = state.categoryBudgets?.[cat] || 0;
      const remaining = budget - spent;
      const percent = budget > 0 ? (spent / budget) * 100 : 0;
      
      return {
        category: cat,
        label: t(`categories.${cat}`),
        spent,
        budget,
        remaining,
        percent: Math.min(percent, 100),
        actualPercent: percent,
        isOver: spent > budget && budget > 0
      };
    });
    return stats;
  }, [currentPeriodExpenses, state.categoryBudgets, t]);

  const totalBudgetOverview = useMemo(() => {
    const totalBudget = budgetStats.reduce((sum, item) => sum + item.budget, 0);
    const totalSpent = budgetStats.reduce((sum, item) => sum + item.spent, 0);
    const totalRemaining = totalBudget - totalSpent;
    const isOver = totalSpent > totalBudget;
    return { totalBudget, totalSpent, totalRemaining, isOver };
  }, [budgetStats]);

  const categoryChartData = useMemo(() => {
    const cats: Record<string, number> = {};
    filteredExpenses.forEach(e => {
      cats[e.category] = (cats[e.category] || 0) + e.amount;
    });
    return Object.entries(cats)
      .map(([name, value]) => ({
        name: t(`categories.${name}`),
        value
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredExpenses, t]);

  const handlePrint = () => {
    window.print();
  };

  const exportReadableText = () => {
    let report = `FARM REPORT: ${state.settings.farmName}\n`;
    report += `Date Range: ${filterStartDate || 'Beginning'} to ${filterEndDate || 'Today'}\n`;
    report += `Generated On: ${new Date().toLocaleString()}\n`;
    report += `--------------------------------------------------\n\n`;
    report += `FINANCIAL SUMMARY\n`;
    report += `Total Expenses: ${state.settings.currency} ${totals.totalExp.toLocaleString()}\n`;
    report += `Total Earnings: ${state.settings.currency} ${totals.totalSale.toLocaleString()}\n`;
    report += `Net Profit/Loss: ${state.settings.currency} ${totals.profit.toLocaleString()}\n\n`;
    report += `CROP BREAKDOWN\n`;
    report += `--------------------------------------------------\n`;
    reportData.forEach(data => {
      report += `Crop: ${data.name}\n`;
      report += `Area: ${data.area} ${data.areaUnit}\n`;
      report += `Expenses: ${state.settings.currency} ${data.totalExp.toLocaleString()}\n`;
      report += `Sales: ${state.settings.currency} ${data.totalSale.toLocaleString()}\n`;
      report += `Net: ${state.settings.currency} ${data.profit.toLocaleString()}\n`;
      report += `--------------------------------------------------\n`;
    });
    
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `farm_report_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
  };

  const clearFilters = () => {
    setFilterStartDate('');
    setFilterEndDate('');
    setFilterCategory('All');
  };

  const saveBudget = (cat: string) => {
    const amt = parseFloat(tempBudgetAmount);
    if (!isNaN(amt)) {
      onSetBudget(cat, amt);
    }
    setEditingBudgetCategory(null);
  };

  const chartTextColor = isDark ? '#a1a1aa' : '#71717a';
  const chartGridColor = isDark ? '#27272a' : '#f4f4f5';

  return (
    <div className="space-y-6 pb-20">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 no-print">
        <h1 className={`text-2xl font-black dark:text-white ${isUrdu ? 'urdu-font text-3xl' : ''}`}>
          {t('reports_title')}
        </h1>
        <div className="flex flex-wrap gap-2 w-full sm:w-auto">
          <button 
            onClick={exportReadableText}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-200 px-5 py-2.5 rounded-2xl hover:bg-gray-50 transition-colors shadow-sm active:scale-95 border border-gray-100 dark:border-zinc-700"
          >
            <Download size={18} />
            <span className={isUrdu ? 'urdu-font' : 'text-xs font-bold uppercase tracking-widest'}>Clear Text</span>
          </button>
          <button 
            onClick={handlePrint}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-gray-800 dark:bg-zinc-800 text-white px-5 py-2.5 rounded-2xl hover:bg-gray-900 dark:hover:bg-zinc-700 transition-colors shadow-lg active:scale-95 border dark:border-zinc-700"
          >
            <Printer size={20} />
            <span className={isUrdu ? 'urdu-font' : ''}>{t('print_report')}</span>
          </button>
        </div>
      </div>

      {/* [ADVANCED FILTERS SECTION] */}
      <div className="bg-white dark:bg-zinc-900 p-6 rounded-[2rem] border border-gray-100 dark:border-zinc-800 shadow-xl shadow-gray-200/50 dark:shadow-none no-print">
        <div className={`flex items-center gap-2 mb-6 ${isUrdu ? 'flex-row-reverse' : ''}`}>
          <Filter size={18} className="text-green-600" />
          <h2 className={`text-sm font-black uppercase tracking-widest text-gray-400 dark:text-zinc-500 ${isUrdu ? 'urdu-font' : ''}`}>
            Report Filters
          </h2>
          {(filterStartDate || filterEndDate || filterCategory !== 'All') && (
            <button 
              onClick={clearFilters}
              className={`ml-auto text-xs font-bold text-red-500 flex items-center gap-1 hover:underline ${isUrdu ? 'mr-auto ml-0' : ''}`}
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <DatePicker 
            label={t('start_date')}
            value={filterStartDate}
            onChange={setFilterStartDate}
            language={state.settings.language}
          />
          <DatePicker 
            label={t('end_date')}
            value={filterEndDate}
            onChange={setFilterEndDate}
            language={state.settings.language}
          />
          <div>
            <label className={`block text-[10px] font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest mb-1.5 ${isUrdu ? 'urdu-font text-right' : ''}`}>
              {t('expense_category')}
            </label>
            <select 
              value={filterCategory}
              onChange={e => setFilterCategory(e.target.value as any)}
              className={`w-full px-4 py-3 rounded-xl border border-gray-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-white outline-none focus:ring-2 focus:ring-green-500 transition-all font-medium ${isUrdu ? 'urdu-font' : ''}`}
            >
              <option value="All">{t('all_categories')}</option>
              {CATEGORIES.map(cat => (
                <option key={cat} value={cat}>{t(`categories.${cat}`)}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Budgeting Tools Subsection */}
      <div className="card-premium p-8 rounded-[2.5rem] no-print">
         <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className={`flex items-center gap-3 ${isUrdu ? 'flex-row-reverse' : ''}`}>
               <div className="size-10 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center">
                  <Target size={22} />
               </div>
               <div>
                  <h3 className={`text-xl font-black dark:text-white ${isUrdu ? 'urdu-font text-2xl' : ''}`}>{t('budgeting_tools')}</h3>
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest leading-none mt-1">Control your farm overhead</p>
               </div>
            </div>
            <div className="flex bg-gray-100 dark:bg-zinc-800 p-1 rounded-xl border dark:border-white/5 shadow-inner">
               {(['Monthly', 'Yearly'] as const).map(p => (
                 <button 
                  key={p} 
                  onClick={() => setBudgetingPeriod(p)}
                  className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all ${budgetingPeriod === p ? 'bg-white dark:bg-zinc-700 text-emerald-600 dark:text-emerald-400 shadow-sm' : 'text-gray-400'}`}
                 >
                   {p}
                 </button>
               ))}
            </div>
         </div>

         {/* Budget Overview Cards */}
         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            <div className="p-5 bg-gray-50/50 dark:bg-zinc-800/50 rounded-2xl border dark:border-white/5">
               <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 mb-1">Total Budget</p>
               <p className="text-xl font-black text-gray-800 dark:text-zinc-100">{state.settings.currency} {totalBudgetOverview.totalBudget.toLocaleString()}</p>
            </div>
            <div className="p-5 bg-gray-50/50 dark:bg-zinc-800/50 rounded-2xl border dark:border-white/5">
               <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 mb-1">Total Spent</p>
               <p className={`text-xl font-black ${totalBudgetOverview.isOver ? 'text-rose-500' : 'text-gray-800 dark:text-zinc-100'}`}>
                 {state.settings.currency} {totalBudgetOverview.totalSpent.toLocaleString()}
               </p>
            </div>
            <div className={`p-5 rounded-2xl border dark:border-white/5 ${totalBudgetOverview.isOver ? 'bg-rose-50 dark:bg-rose-900/10' : 'bg-emerald-50 dark:bg-emerald-900/10'}`}>
               <div className="flex items-center gap-2">
                 <p className={`text-[9px] font-black uppercase tracking-widest ${totalBudgetOverview.isOver ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'} mb-1`}>Remaining</p>
                 {totalBudgetOverview.isOver ? <AlertTriangle size={12} className="text-rose-500" /> : <CheckCircle2 size={12} className="text-emerald-500" />}
               </div>
               <p className={`text-xl font-black ${totalBudgetOverview.isOver ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                 {state.settings.currency} {Math.abs(totalBudgetOverview.totalRemaining).toLocaleString()}
               </p>
            </div>
         </div>

         <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-4">
               <h4 className={`text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                  <BarChartIcon size={14} />
                  {t('budget_vs_actual')}
               </h4>
               <div className="h-64 sm:h-80 w-full bg-gray-50/50 dark:bg-zinc-950/30 rounded-[2rem] p-6 border border-gray-100 dark:border-zinc-800">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={budgetStats.filter(s => s.budget > 0 || s.spent > 0)} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={chartGridColor} />
                      <XAxis dataKey="label" fontSize={8} fontWeight="bold" stroke={chartTextColor} axisLine={false} tickLine={false} dy={10} />
                      <YAxis fontSize={8} stroke={chartTextColor} axisLine={false} tickLine={false} tickFormatter={(v) => `${state.settings.currency}${v >= 1000 ? v/1000 + 'k' : v}`} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)', background: isDark ? '#18181b' : '#fff', color: isDark ? '#fff' : '#000' }}
                        itemStyle={{ fontWeight: 'bold' }}
                      />
                      <Bar dataKey="spent" name={t('spent')} fill="#ef4444" radius={[4, 4, 0, 0]} barSize={15} />
                      <Bar dataKey="budget" name={t('monthly_budget')} fill="#10b981" fillOpacity={0.2} stroke="#10b981" strokeWidth={2} radius={[4, 4, 0, 0]} barSize={15} />
                    </ComposedChart>
                  </ResponsiveContainer>
               </div>
            </div>

            <div className="space-y-4">
               <h4 className={`text-xs font-black uppercase tracking-widest text-gray-400 flex items-center gap-2 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                  <TrendingUp size={14} />
                  Spend Progress ({budgetingPeriod})
               </h4>
               <div className="max-h-[350px] overflow-y-auto pr-2 space-y-3 custom-scrollbar">
                  {budgetStats.map((stat) => (
                    <div key={stat.category} className="p-4 bg-gray-50/50 dark:bg-white/5 rounded-2xl border dark:border-white/5 group transition-all hover:bg-white dark:hover:bg-zinc-800/50 hover:shadow-lg hover:shadow-emerald-900/5">
                       <div className={`flex justify-between items-center mb-3 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                          <div className={isUrdu ? 'text-right' : ''}>
                             <span className={`text-sm font-black dark:text-white ${isUrdu ? 'urdu-font' : ''}`}>{stat.label}</span>
                             <div className={`flex items-center gap-1.5 mt-0.5 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                                {stat.isOver && <AlertCircle size={10} className="text-red-500 animate-pulse" />}
                                <span className={`text-[9px] font-black uppercase tracking-tight flex items-center gap-1 ${stat.isOver ? 'text-red-500' : 'text-gray-400'}`}>
                                   {stat.spent.toLocaleString()} / 
                                   {editingBudgetCategory === stat.category ? (
                                     <input 
                                       autoFocus
                                       type="number"
                                       value={tempBudgetAmount}
                                       onChange={e => setTempBudgetAmount(e.target.value)}
                                       onBlur={() => saveBudget(stat.category)}
                                       onKeyDown={e => e.key === 'Enter' && saveBudget(stat.category)}
                                       className="w-20 px-1 ml-1 bg-white dark:bg-zinc-700 border-b-2 border-emerald-500 outline-none text-emerald-600 dark:text-emerald-400 rounded-sm"
                                     />
                                   ) : (
                                     <button 
                                      onClick={() => { setEditingBudgetCategory(stat.category); setTempBudgetAmount(stat.budget.toString()); }} 
                                      className="ml-1 cursor-pointer hover:text-emerald-500 underline decoration-dotted decoration-emerald-500/30 flex items-center gap-1"
                                     >
                                       {stat.budget > 0 ? stat.budget.toLocaleString() : 'Set Budget'}
                                       <Edit3 size={8} />
                                     </button>
                                   )}
                                </span>
                             </div>
                          </div>
                          <div className="text-right">
                             <p className={`text-lg font-black leading-none ${stat.isOver ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                                {Math.round(stat.actualPercent)}%
                             </p>
                          </div>
                       </div>
                       <div className="h-1.5 w-full bg-gray-100 dark:bg-zinc-800 rounded-full overflow-hidden p-0.5">
                          <div 
                            className={`h-full rounded-full transition-all duration-1000 ${stat.isOver ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.4)]' : 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]'}`}
                            style={{ width: `${stat.percent}%` }}
                          />
                       </div>
                    </div>
                  ))}
               </div>
            </div>
         </div>
      </div>

      {/* printable Report Content */}
      <div className="bg-white dark:bg-zinc-900 p-8 rounded-[2.5rem] shadow-sm border border-gray-100 dark:border-zinc-800" id="printable-report">
        <div className="text-center mb-10 border-b pb-8 dark:border-zinc-800">
           <h2 className="text-3xl font-black text-green-600 tracking-tight">{state.settings.farmName}</h2>
           <p className={`text-gray-500 dark:text-zinc-400 mt-2 font-medium ${isUrdu ? 'urdu-font' : ''}`}>{t('financial_summary')}</p>
           
           {(filterStartDate || filterEndDate || filterCategory !== 'All') && (
             <div className="mt-4 flex flex-wrap justify-center gap-2 no-print">
               {filterStartDate && <span className="px-3 py-1 bg-gray-100 dark:bg-zinc-800 rounded-full text-[10px] font-bold dark:text-zinc-300">From: {filterStartDate}</span>}
               {filterEndDate && <span className="px-3 py-1 bg-gray-100 dark:bg-zinc-800 rounded-full text-[10px] font-bold dark:text-zinc-300">To: {filterEndDate}</span>}
               {filterCategory !== 'All' && <span className="px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 rounded-full text-[10px] font-bold">{t(`categories.${filterCategory}`)}</span>}
             </div>
           )}
           <p className="text-[10px] text-gray-400 dark:text-zinc-500 mt-4 uppercase tracking-[0.2em] font-black">Generated: {new Date().toLocaleDateString()}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">
          {/* Summary Cards */}
          <div className="lg:col-span-4 space-y-6">
            <div className="p-6 bg-red-50/50 dark:bg-red-900/20 rounded-3xl border border-red-100 dark:border-red-900/30">
                <div className={`flex items-center gap-2 mb-2 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                  <FileSearch size={16} className="text-red-500" />
                  <p className={`text-xs font-black text-red-500 uppercase tracking-widest ${isUrdu ? 'urdu-font' : ''}`}>{t('total_expenses')}</p>
                </div>
                <p className="text-2xl font-black text-red-600 dark:text-red-400">{state.settings.currency} {totals.totalExp.toLocaleString()}</p>
            </div>
            
            <div className="p-6 bg-emerald-50/50 dark:bg-emerald-900/20 rounded-3xl border border-emerald-100 dark:border-emerald-900/30">
                <div className={`flex items-center gap-2 mb-2 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                  <Banknote size={16} className="text-emerald-500" />
                  <p className={`text-xs font-black text-emerald-500 uppercase tracking-widest ${isUrdu ? 'urdu-font' : ''}`}>{t('total_earnings')}</p>
                </div>
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{state.settings.currency} {totals.totalSale.toLocaleString()}</p>
            </div>
            
            <div className={`p-6 rounded-3xl border ${totals.profit >= 0 ? 'bg-blue-50/50 dark:bg-blue-900/20 border-blue-100 dark:border-blue-900/30' : 'bg-orange-50/50 dark:bg-orange-900/20 border-orange-100 dark:border-orange-900/30'}`}>
                <div className={`flex items-center gap-2 mb-2 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                  <PieChartIcon size={16} className={totals.profit >= 0 ? 'text-blue-500' : 'text-orange-500'} />
                  <p className={`text-xs font-black uppercase tracking-widest ${totals.profit >= 0 ? 'text-blue-500' : 'text-orange-500'} ${isUrdu ? 'urdu-font' : ''}`}>{t('net_profit_loss')}</p>
                </div>
                <p className={`text-2xl font-black ${totals.profit >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                  {state.settings.currency} {Math.abs(totals.profit).toLocaleString()}
                </p>
                <p className="text-[10px] font-black uppercase mt-1 opacity-50 dark:text-zinc-500">{totals.profit >= 0 ? t('profit') : t('loss')}</p>
            </div>
          </div>

          {/* New Donut Chart Visualization */}
          <div className="lg:col-span-8 no-print">
            <div className="h-full min-h-[300px] card-premium p-6 rounded-[2.5rem] flex flex-col">
              <div className={`flex items-center gap-3 mb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                <LayoutPanelLeft size={18} className="text-blue-500" />
                <h3 className={`text-sm font-black uppercase tracking-widest text-gray-400 dark:text-zinc-500 ${isUrdu ? 'urdu-font' : ''}`}>
                  Category Distribution
                </h3>
              </div>
              <div className="flex-1 min-h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {categoryChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', background: isDark ? '#18181b' : '#fff', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}
                      formatter={(value: number) => `${state.settings.currency}${value.toLocaleString()}`}
                    />
                    <Legend 
                      verticalAlign="bottom" 
                      align="center" 
                      iconType="circle"
                      wrapperStyle={{ fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase', paddingTop: '20px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* Vertical Bar Chart Breakdown */}
        {categoryChartData.length > 0 && (
          <div className="mb-12 print:mb-8 no-print">
            <div className={`flex items-center gap-3 mb-6 ${isUrdu ? 'flex-row-reverse' : ''}`}>
              <BarChartIcon size={20} className="text-green-600" />
              <h3 className={`text-lg font-black text-gray-800 dark:text-zinc-100 ${isUrdu ? 'urdu-font' : ''}`}>
                {t('expense_breakdown')}
              </h3>
            </div>
            <div className="h-64 sm:h-80 w-full bg-gray-50/50 dark:bg-zinc-950/30 rounded-[2rem] p-6 border border-gray-100 dark:border-zinc-800">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryChartData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke={chartGridColor} />
                  <XAxis type="number" hide />
                  <YAxis 
                    dataKey="name" 
                    type="category" 
                    width={80} 
                    fontSize={10} 
                    fontWeight="bold" 
                    stroke={chartTextColor}
                    tickLine={false}
                    axisLine={false}
                    style={{ fontFamily: isUrdu ? 'Noto Nastaliq Urdu' : 'inherit' }}
                  />
                  <Tooltip 
                    cursor={{ fill: 'transparent' }}
                    contentStyle={{ 
                      backgroundColor: isDark ? '#18181b' : '#fff', 
                      borderColor: isDark ? '#27272a' : '#e4e4e7', 
                      borderRadius: '16px',
                      fontSize: '12px',
                      fontWeight: 'bold'
                    }}
                    formatter={(value: number) => [`${state.settings.currency} ${value.toLocaleString()}`, t('amount')]}
                  />
                  <Bar dataKey="value" radius={[0, 10, 10, 0]} barSize={24}>
                    {categoryChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Detailed Breakdown Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b-2 dark:border-zinc-800">
                <th className={`py-4 px-4 text-xs font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest ${isUrdu ? 'urdu-font text-right' : ''}`}>{t('crop_name')}</th>
                <th className={`py-4 px-4 text-xs font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest ${isUrdu ? 'urdu-font text-right' : ''}`}>{t('field_area')}</th>
                <th className={`py-4 px-4 text-xs font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest ${isUrdu ? 'urdu-font text-right' : ''}`}>{t('total_expenses')}</th>
                <th className={`py-4 px-4 text-xs font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest ${isUrdu ? 'urdu-font text-right' : ''}`}>{t('total_earnings')}</th>
                <th className={`py-4 px-4 text-xs font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest ${isUrdu ? 'urdu-font text-right' : ''}`}>{t('profit')}/{t('loss')}</th>
              </tr>
            </thead>
            <tbody className="divide-y dark:divide-zinc-800">
              {reportData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-gray-400 dark:text-zinc-600 italic">No records match the current filters.</td>
                </tr>
              ) : reportData.map(data => (
                <tr key={data.id} className="hover:bg-gray-50/50 dark:hover:bg-zinc-800/30 transition-colors">
                  <td className={`py-5 px-4 font-black text-gray-800 dark:text-zinc-100 ${isUrdu ? 'urdu-font' : ''}`}>{data.name}</td>
                  <td className="py-5 px-4 text-sm font-medium text-gray-500 dark:text-zinc-400">{data.area} {data.areaUnit}</td>
                  <td className="py-5 px-4 text-sm font-bold text-red-600 dark:text-red-400">{state.settings.currency} {data.totalExp.toLocaleString()}</td>
                  <td className="py-5 px-4 text-sm font-bold text-emerald-600 dark:text-emerald-400">{state.settings.currency} {data.totalSale.toLocaleString()}</td>
                  <td className={`py-5 px-4 font-black ${data.isProfit ? 'text-blue-600 dark:text-blue-400' : 'text-orange-600 dark:text-orange-400'}`}>
                    {data.isProfit ? '+' : '-'}{state.settings.currency} {Math.abs(data.profit).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
            {reportData.length > 0 && (
              <tfoot className="bg-gray-50 dark:bg-zinc-800/50 font-black">
                <tr>
                  <td colSpan={2} className="py-6 px-4 text-right uppercase tracking-widest text-xs text-gray-400 dark:text-zinc-500">Grand Total</td>
                  <td className="py-6 px-4 text-red-600 dark:text-red-400">{state.settings.currency} {totals.totalExp.toLocaleString()}</td>
                  <td className="py-6 px-4 text-emerald-600 dark:text-emerald-400">{state.settings.currency} {totals.totalSale.toLocaleString()}</td>
                  <td className={`py-6 px-4 ${totals.profit >= 0 ? 'text-blue-600 dark:text-blue-400' : 'text-orange-600 dark:text-orange-400'}`}>
                    {totals.profit >= 0 ? '+' : '-'}{state.settings.currency} {Math.abs(totals.profit).toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>

        <div className="mt-16 pt-8 border-t dark:border-zinc-800 text-center">
           <p className="text-[10px] font-black uppercase tracking-[0.4em] text-gray-300 dark:text-zinc-700">End of Report</p>
           <p className="text-[10px] text-gray-400 dark:text-zinc-600 mt-2">© {new Date().getFullYear()} {state.settings.farmName} • Digital Agriculture Systems</p>
        </div>
      </div>
    </div>
  );
};

export default Reports;