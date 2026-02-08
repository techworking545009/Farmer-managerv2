
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { AppState, Expense, ExpenseCategory, Language, Currency } from '../types';
import { useTranslation } from '../i18n';
import { Plus, Trash2, X, Calculator, Edit2, History, Clock, FileSearch, Camera, Image as ImageIcon, Eye, FileText, Tag, CalendarDays, Search, Upload, Download, Filter, Receipt, CheckSquare, Square } from 'lucide-react';
import DatePicker from './DatePicker';

interface Props {
  state: AppState;
  onAdd: (expense: Expense) => void;
  onUpdate: (expense: Expense) => void;
  onDelete: (id: string) => void;
  language: Language;
  currency: Currency;
}

const BASE_CATEGORIES: string[] = [
  'Seeds', 'Fertilizer', 'Insecticide', 'Pesticide', 'Machinery', 'Equipment Purchase', 'Equipment Repair',
  'Electricity Bill', 'Worker Salary', 'Fuel', 'Owner Payment', 'Other'
];

const ExpenseManager: React.FC<Props> = ({ state, onAdd, onUpdate, onDelete, language, currency }) => {
  const { t } = useTranslation(language);
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const csvInputRef = useRef<HTMLInputElement>(null);
  const readOnlyMode = state.settings.readOnlyMode;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCSVModalOpen, setIsCSVModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState<Expense | null>(null);
  const [isVoucherViewOpen, setIsVoucherViewOpen] = useState<string | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  
  const [amountExpr, setAmountExpr] = useState('');
  const [calculatedAmount, setCalculatedAmount] = useState<number | null>(null);
  const [voucherData, setVoucherData] = useState<string | null>(null);
  const [customCategory, setCustomCategory] = useState('');
  const [isCustomMode, setIsCustomMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Filtering states
  const [filterCropId, setFilterCropId] = useState('');
  const [filterCategoryId, setFilterCategoryId] = useState('');

  const dynamicCategories = useMemo(() => {
    const existingCats = state.expenses.map(e => e.category);
    const uniqueCats = Array.from(new Set([...BASE_CATEGORIES, ...existingCats]));
    return uniqueCats;
  }, [state.expenses]);

  const [formData, setFormData] = useState<Partial<Expense>>({
    cropId: '',
    category: 'Other',
    date: new Date().toISOString().split('T')[0],
    description: ''
  });

  useEffect(() => {
    if (location.state?.openAdd && !readOnlyMode) {
      setIsModalOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, readOnlyMode]);

  useEffect(() => {
    const trimmed = amountExpr.trim();
    if (!trimmed) {
      setCalculatedAmount(null);
      return;
    }
    try {
      const sanitized = trimmed.replace(/[^0-9+\-*/(). ]/g, '');
      if (!sanitized || /^[+\-*/.]/.test(sanitized) || /[+\-*/.]$/.test(sanitized)) {
        setCalculatedAmount(null);
        return;
      }
      const result = new Function(`"use strict"; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        setCalculatedAmount(Math.round(result * 100) / 100);
      } else {
        setCalculatedAmount(null);
      }
    } catch {
      setCalculatedAmount(null);
    }
  }, [amountExpr]);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const handleBulkDelete = () => {
    if (readOnlyMode) return;
    if (window.confirm(t('confirm_delete_bulk', { count: selectedIds.size }))) {
      selectedIds.forEach(id => onDelete(id));
      setSelectedIds(new Set());
    }
  };

  const openEdit = (expense: Expense) => {
    if (readOnlyMode) return;
    setEditingExpense(expense);
    setFormData({ ...expense });
    setAmountExpr(expense.originalExpression || expense.amount.toString());
    setVoucherData(expense.voucher || null);
    setIsCustomMode(false);
    setCustomCategory('');
    setIsModalOpen(true);
  };

  const filteredExpenses = useMemo(() => {
    return state.expenses.filter(exp => {
      const query = searchQuery.toLowerCase();
      const matchDescription = exp.description?.toLowerCase().includes(query);
      const categoryLabel = BASE_CATEGORIES.includes(exp.category) ? t(`categories.${exp.category}`) : exp.category;
      const matchCategorySearch = categoryLabel.toLowerCase().includes(query) || exp.category.toLowerCase().includes(query);
      
      const matchSearch = !searchQuery || (matchDescription || matchCategorySearch);
      const matchCrop = !filterCropId || exp.cropId === filterCropId;
      const matchCategoryFilter = !filterCategoryId || exp.category === filterCategoryId;

      return matchSearch && matchCrop && matchCategoryFilter;
    }).slice().reverse();
  }, [state.expenses, searchQuery, filterCropId, filterCategoryId, t]);

  const selectAllVisible = () => {
    if (selectedIds.size === filteredExpenses.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredExpenses.map(e => e.id)));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnlyMode) return;
    if (calculatedAmount === null) return alert(t('invalidCalculation'));
    
    const finalCategory = isCustomMode ? customCategory.trim() : formData.category;
    if (!finalCategory || finalCategory === 'Custom') return alert('Please specify a category');
    
    const expenseData: Expense = {
      id: editingExpense?.id || Date.now().toString(),
      cropId: formData.cropId!,
      category: finalCategory,
      date: formData.date!,
      amount: calculatedAmount,
      originalExpression: amountExpr,
      description: formData.description,
      voucher: voucherData || undefined,
      history: editingExpense?.history 
    };

    if (editingExpense) onUpdate(expenseData);
    else onAdd(expenseData);
    closeModal();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingExpense(null);
    setAmountExpr('');
    setCalculatedAmount(null);
    setVoucherData(null);
    setCustomCategory('');
    setIsCustomMode(false);
    setFormData({ cropId: '', category: 'Other', date: new Date().toISOString().split('T')[0], description: '' });
  };

  const isUrdu = language === 'ur';

  return (
    <div className="space-y-8 animate-reveal pb-24">
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 ${isUrdu ? 'sm:flex-row-reverse' : ''}`}>
        <div className={isUrdu ? 'text-right' : ''}>
           <h1 className={`text-3xl font-black text-gray-900 dark:text-zinc-50 tracking-tight ${isUrdu ? 'urdu-font text-4xl leading-tight' : ''}`}>{t('nav_add_expense')}</h1>
           <p className="text-sm font-medium text-gray-400 dark:text-zinc-400 mt-1">Track every penny invested in your farm.</p>
        </div>
        <div className={`flex flex-wrap gap-3 ${isUrdu ? 'flex-row-reverse' : ''}`}>
          {!readOnlyMode && selectedIds.size > 0 && (
            <button 
              onClick={handleBulkDelete}
              className="bg-rose-500 text-white px-5 py-3 rounded-2xl shadow-lg active:scale-95 flex items-center gap-2 transition-all"
            >
              <Trash2 size={18} />
              <span className={`text-xs font-bold uppercase tracking-widest ${isUrdu ? 'urdu-font tracking-normal' : ''}`}>
                {t('delete_selected')} ({selectedIds.size})
              </span>
            </button>
          )}
          {!readOnlyMode && (
            <>
              <button 
                onClick={() => setIsCSVModalOpen(true)}
                className="bg-white dark:bg-zinc-800 text-gray-700 dark:text-zinc-200 px-5 py-3 rounded-2xl hover:bg-gray-50 dark:hover:bg-zinc-700 shadow-lg active:scale-95 flex items-center gap-2 transition-all border border-gray-100 dark:border-zinc-700"
              >
                <Upload size={18} />
                <span className={`text-xs font-bold uppercase tracking-widest ${isUrdu ? 'urdu-font tracking-normal' : ''}`}>{t('import_csv')}</span>
              </button>
              <button 
                onClick={() => setIsModalOpen(true)}
                className="bg-gradient-to-r from-red-600 to-rose-500 text-white px-6 py-3 rounded-2xl hover:shadow-lg hover:shadow-red-500/30 active:scale-95 flex items-center gap-2 transition-all"
              >
                <Plus size={20} />
                <span className={`text-sm font-black uppercase tracking-wider ${isUrdu ? 'urdu-font tracking-normal' : ''}`}>{t('add_expense_title')}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Modern Filter Panel */}
      <div className="card-premium p-6 rounded-[2.5rem]">
        <div className={`flex items-center gap-3 mb-6 ${isUrdu ? 'flex-row-reverse' : ''}`}>
           <div className="p-2 bg-gray-100 dark:bg-zinc-800 rounded-xl">
             <Filter size={18} className="text-gray-500" />
           </div>
           <h2 className={`text-xs font-black uppercase tracking-[0.2em] text-gray-400 dark:text-zinc-500 ${isUrdu ? 'urdu-font tracking-normal text-sm' : ''}`}>
             Smart Filters
           </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className={`relative group`}>
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isUrdu ? 'تلاش کریں...' : 'Search records...'}
                className={`w-full px-5 py-4 ${isUrdu ? 'pr-12 text-right urdu-font' : 'pl-12'} rounded-2xl border border-gray-100 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900/50 text-gray-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-red-500/50 transition-all text-sm font-medium shadow-inner`}
              />
              <Search size={18} className={`absolute ${isUrdu ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-red-500 transition-colors`} />
            </div>

            <div className={`relative`}>
              <select 
                value={filterCropId} 
                onChange={(e) => setFilterCropId(e.target.value)}
                className={`w-full px-5 py-4 rounded-2xl border border-gray-100 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900/50 text-gray-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-red-500/50 transition-all font-bold text-sm appearance-none ${isUrdu ? 'urdu-font text-right' : ''}`}
              >
                <option value="">{t('all_crops')}</option>
                {state.crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <div className={`absolute top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 ${isUrdu ? 'left-4' : 'right-4'}`}>
                <Filter size={14} />
              </div>
            </div>

            <div className={`relative`}>
              <select 
                value={filterCategoryId} 
                onChange={(e) => setFilterCategoryId(e.target.value)}
                className={`w-full px-5 py-4 rounded-2xl border border-gray-100 dark:border-zinc-700 bg-gray-50/50 dark:bg-zinc-900/50 text-gray-900 dark:text-zinc-100 outline-none focus:ring-2 focus:ring-red-500/50 transition-all font-bold text-sm appearance-none ${isUrdu ? 'urdu-font text-right' : ''}`}
              >
                <option value="">{t('all_categories')}</option>
                {dynamicCategories.map(cat => (
                  <option key={cat} value={cat}>
                    {BASE_CATEGORIES.includes(cat) ? t(`categories.${cat}`) : cat}
                  </option>
                ))}
              </select>
              <div className={`absolute top-1/2 -translate-y-1/2 pointer-events-none text-gray-400 ${isUrdu ? 'left-4' : 'right-4'}`}>
                <Tag size={14} />
              </div>
            </div>
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <table className="w-full modern-table text-left">
            <thead>
              <tr className="text-xs font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest border-b dark:border-zinc-800">
                <th className="px-6 py-4 w-10">
                  <button onClick={selectAllVisible} className="p-1 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-md transition-all">
                    {selectedIds.size > 0 && selectedIds.size === filteredExpenses.length ? <CheckSquare size={18} className="text-brand-600" /> : <Square size={18} />}
                  </button>
                </th>
                <th className={`px-6 py-4 ${isUrdu ? 'text-right' : ''}`}>{t('date')}</th>
                <th className={`px-6 py-4 ${isUrdu ? 'text-right' : ''}`}>{t('crop')}</th>
                <th className={`px-6 py-4 ${isUrdu ? 'text-right' : ''}`}>{t('category')}</th>
                <th className={`px-6 py-4 ${isUrdu ? 'text-right' : ''}`}>{t('amount')}</th>
                <th className={`px-6 py-4 ${isUrdu ? 'text-right' : ''}`}>{t('actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-20 text-center">
                    <div className="flex flex-col items-center justify-center opacity-40">
                      <Receipt size={64} className="mb-4 text-gray-300 dark:text-zinc-700" />
                      <p className="font-bold text-gray-400 dark:text-zinc-500 text-lg">
                        {(searchQuery || filterCropId || filterCategoryId) ? 'No matching records' : t('no_expenses')}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : filteredExpenses.map((exp, idx) => (
                <tr 
                  key={exp.id} 
                  onClick={() => toggleSelect(exp.id)}
                  className={`group transition-all cursor-pointer ${selectedIds.has(exp.id) ? 'bg-brand-50/10' : 'hover:bg-gray-50/50 dark:hover:bg-zinc-800/20'}`}
                >
                  <td className="px-6 py-5">
                    <button className="p-1 pointer-events-none">
                      {selectedIds.has(exp.id) ? <CheckSquare size={18} className="text-brand-600" /> : <Square size={18} className="text-gray-300 group-hover:text-gray-400" />}
                    </button>
                  </td>
                  <td className={`px-6 py-5 ${isUrdu ? 'text-right' : ''}`}>
                    <div className={`flex items-center gap-3 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                      <div className="size-10 rounded-xl bg-gray-50 dark:bg-zinc-800 flex items-center justify-center text-gray-400 font-bold text-xs shadow-inner">
                         {new Date(exp.date).getDate()}
                      </div>
                      <span className="text-sm font-semibold text-gray-600 dark:text-zinc-300">{exp.date}</span>
                    </div>
                  </td>
                  <td className={`px-6 py-5 ${isUrdu ? 'text-right' : ''}`}>
                    <span className={`font-black text-gray-900 dark:text-zinc-100 text-base ${isUrdu ? 'urdu-font' : ''}`}>
                      {state.crops.find(c => c.id === exp.cropId)?.name || '...'}
                    </span>
                  </td>
                  <td className={`px-6 py-5 ${isUrdu ? 'text-right' : ''}`}>
                    <div className={`inline-flex items-center gap-1.5 px-3 py-1 bg-gray-100 dark:bg-zinc-800 rounded-lg text-xs font-bold text-gray-600 dark:text-zinc-400 ${isUrdu ? 'flex-row-reverse urdu-font' : ''}`}>
                       <Tag size={12} />
                       {BASE_CATEGORIES.includes(exp.category) ? t(`categories.${exp.category}`) : exp.category}
                    </div>
                  </td>
                  <td className={`px-6 py-5 ${isUrdu ? 'text-right' : ''}`}>
                    <span className="text-lg font-black text-rose-500 tracking-tight">
                      -{currency} {exp.amount.toLocaleString()}
                    </span>
                  </td>
                  <td className="px-6 py-5" onClick={e => e.stopPropagation()}>
                    <div className={`flex items-center gap-2 ${isUrdu ? 'justify-end' : ''}`}>
                      {exp.voucher && (
                        <button onClick={() => setIsVoucherViewOpen(exp.voucher!)} className="p-2 text-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-500/10 rounded-xl transition-all" title={t('view_voucher')}>
                          <Eye size={18} />
                        </button>
                      )}
                      {!readOnlyMode && (
                        <>
                          <button onClick={() => openEdit(exp)} className="p-2 text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-500/10 rounded-xl transition-all"><Edit2 size={18}/></button>
                          <button onClick={() => window.confirm(t('confirm_delete')) && onDelete(exp.id)} className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 rounded-xl transition-all"><Trash2 size={18}/></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
        </table>
      </div>
      {/* ... keep existing modals ... */}
    </div>
  );
};

export default ExpenseManager;
