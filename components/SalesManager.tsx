import React, { useState, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { AppState, Sale, Language, Currency } from '../types';
import { useTranslation } from '../i18n';
import { 
  Plus, 
  Trash2, 
  X, 
  ShoppingCart, 
  TrendingUp, 
  Filter, 
  Calendar, 
  Search, 
  Calculator, 
  FileSearch, 
  Download, 
  Tag, 
  ChevronRight,
  Package,
  BadgeDollarSign,
  Layers,
  ArrowRightLeft,
  User,
  CheckSquare,
  Square,
  FileText,
  Table
} from 'lucide-react';
import DatePicker from './DatePicker';

interface Props {
  state: AppState;
  onAdd: (sale: Sale) => void;
  onDelete: (id: string) => void;
  language: Language;
  currency: Currency;
  defaultWeightUnit: 'Kg' | 'Ton' | 'Mound';
}

const SalesManager: React.FC<Props> = ({ state, onDelete, onAdd, language, currency, defaultWeightUnit }) => {
  const { t } = useTranslation(language);
  const location = useLocation();
  const readOnlyMode = state.settings.readOnlyMode;
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [filterCropId, setFilterCropId] = useState('');
  const [filterStartDate, setFilterStartDate] = useState('');
  const [filterEndDate, setFilterEndDate] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Expression states
  const [qtyExpr, setQtyExpr] = useState('');
  const [rateExpr, setRateExpr] = useState('');
  const [calculatedQty, setCalculatedQty] = useState<number | null>(null);
  const [calculatedRate, setCalculatedRate] = useState<number | null>(null);

  const [isCustomUnit, setIsCustomUnit] = useState(false);
  const [customUnitName, setCustomUnitName] = useState('');

  const [formData, setFormData] = useState<Partial<Sale>>({
    cropId: '',
    date: new Date().toISOString().split('T')[0],
    quantityUnit: defaultWeightUnit,
    buyerName: ''
  });

  useEffect(() => {
    if (location.state?.openAdd && !readOnlyMode) {
      setIsModalOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, readOnlyMode]);

  useEffect(() => {
    const trimmed = qtyExpr.trim();
    if (!trimmed) {
      setCalculatedQty(null);
      return;
    }
    try {
      const sanitized = trimmed.replace(/[^0-9+\-*/(). ]/g, '');
      if (!sanitized || /^[+\-*/.]/.test(sanitized) || /[+\-*/.]$/.test(sanitized)) {
        setCalculatedQty(null);
        return;
      }
      const result = new Function(`"use strict"; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        setCalculatedQty(Math.round(result * 100) / 100);
      } else {
        setCalculatedQty(null);
      }
    } catch {
      setCalculatedQty(null);
    }
  }, [qtyExpr]);

  useEffect(() => {
    const trimmed = rateExpr.trim();
    if (!trimmed) {
      setCalculatedRate(null);
      return;
    }
    try {
      const sanitized = trimmed.replace(/[^0-9+\-*/(). ]/g, '');
      if (!sanitized || /^[+\-*/.]/.test(sanitized) || /[+\-*/.]$/.test(sanitized)) {
        setCalculatedRate(null);
        return;
      }
      const result = new Function(`"use strict"; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        setCalculatedRate(Math.round(result * 100) / 100);
      } else {
        setCalculatedRate(null);
      }
    } catch {
      setCalculatedRate(null);
    }
  }, [rateExpr]);

  const totalAmount = useMemo(() => {
    if (calculatedQty !== null && calculatedRate !== null) {
      return calculatedQty * calculatedRate;
    }
    return 0;
  }, [calculatedQty, calculatedRate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnlyMode) return;
    if (!formData.cropId || calculatedQty === null || calculatedRate === null) return alert('Invalid inputs');
    
    const finalUnit = isCustomUnit ? customUnitName.trim() : formData.quantityUnit;
    if (!finalUnit) return alert('Please specify a unit');

    onAdd({
      id: Date.now().toString(),
      cropId: formData.cropId!,
      date: formData.date!,
      quantity: calculatedQty,
      quantityExpression: qtyExpr,
      quantityUnit: finalUnit,
      rate: calculatedRate,
      rateExpression: rateExpr,
      totalAmount: totalAmount,
      buyerName: formData.buyerName
    });
    closeModal();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setQtyExpr('');
    setRateExpr('');
    setCalculatedQty(null);
    setCalculatedRate(null);
    setIsCustomUnit(false);
    setCustomUnitName('');
    setFormData({ cropId: '', date: new Date().toISOString().split('T')[0], quantityUnit: defaultWeightUnit, buyerName: '' });
  };

  const filteredSales = useMemo(() => {
    return state.sales.filter(sale => {
      const matchCrop = filterCropId === '' || sale.cropId === filterCropId;
      const matchStart = filterStartDate === '' || sale.date >= filterStartDate;
      const matchEnd = filterEndDate === '' || sale.date <= filterEndDate;
      return matchCrop && matchStart && matchEnd;
    }).slice().reverse();
  }, [state.sales, filterCropId, filterStartDate, filterEndDate]);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => {
    if (selectedIds.size === filteredSales.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filteredSales.map(s => s.id)));
  };

  const handleBulkDelete = () => {
    if (readOnlyMode) return;
    if (window.confirm(t('confirm_delete_bulk', { count: selectedIds.size }))) {
      selectedIds.forEach(id => onDelete(id));
      setSelectedIds(new Set());
    }
  };

  const getCropName = (id: string) => state.crops.find(c => c.id === id)?.name || '...';
  const isUrdu = language === 'ur' || language === 'ar';

  const handleExportCSV = () => {
    if (filteredSales.length === 0) return alert('No data to export');
    
    const headers = ['Date', 'Crop', 'Buyer', 'Quantity', 'Unit', 'Rate', 'Total Amount'];
    const rows = filteredSales.map(sale => [
      sale.date,
      getCropName(sale.cropId),
      sale.buyerName || '-',
      sale.quantity,
      sale.quantityUnit,
      sale.rate,
      sale.totalAmount
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(r => r.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `sales_export_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  const handleExportText = () => {
    if (filteredSales.length === 0) return alert('No data to export');

    let content = `SALES REPORT - ${state.settings.farmName}\n`;
    content += `Generated: ${new Date().toLocaleString()}\n`;
    content += `------------------------------------------------\n\n`;

    filteredSales.forEach(sale => {
      content += `Date: ${sale.date}\n`;
      content += `Crop: ${getCropName(sale.cropId)}\n`;
      if (sale.buyerName) content += `Buyer: ${sale.buyerName}\n`;
      content += `Quantity: ${sale.quantity} ${sale.quantityUnit}\n`;
      content += `Rate: ${currency} ${sale.rate}\n`;
      content += `Total: ${currency} ${sale.totalAmount.toLocaleString()}\n`;
      content += `------------------------------------------------\n`;
    });

    const totalRevenue = filteredSales.reduce((sum, s) => sum + s.totalAmount, 0);
    content += `\nTOTAL REVENUE: ${currency} ${totalRevenue.toLocaleString()}\n`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `sales_report_${new Date().toISOString().split('T')[0]}.txt`;
    link.click();
  };

  return (
    <div className="space-y-8 animate-reveal pb-28">
      {/* Header */}
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 ${isUrdu ? 'sm:flex-row-reverse' : ''}`}>
        <div className={isUrdu ? 'text-right' : ''}>
          <h1 className={`text-3xl font-black text-gray-900 dark:text-zinc-50 tracking-tight ${isUrdu ? 'urdu-font text-4xl' : ''}`}>
            {t('crop_sales_title')}
          </h1>
          <p className="text-gray-500 dark:text-zinc-400 font-medium text-sm mt-1">Manage production earnings & stock outflow.</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          {filteredSales.length > 0 && (
            <>
              <button 
                onClick={handleExportText}
                className="flex-shrink-0 flex items-center justify-center p-4 bg-white dark:bg-zinc-800 text-gray-600 dark:text-gray-300 rounded-[1.5rem] shadow-sm hover:bg-gray-50 dark:hover:bg-zinc-700 transition-all border border-gray-100 dark:border-zinc-700"
                title="Export Readable Text"
              >
                <FileText size={20} />
              </button>
              <button 
                onClick={handleExportCSV}
                className="flex-shrink-0 flex items-center justify-center p-4 bg-white dark:bg-zinc-800 text-gray-600 dark:text-gray-300 rounded-[1.5rem] shadow-sm hover:bg-gray-50 dark:hover:bg-zinc-700 transition-all border border-gray-100 dark:border-zinc-700"
                title="Export CSV"
              >
                <Table size={20} />
              </button>
            </>
          )}

          {!readOnlyMode && selectedIds.size > 0 && (
            <button onClick={handleBulkDelete} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-rose-500 text-white px-6 py-4 rounded-full shadow-lg transition-all font-black text-xs uppercase tracking-widest active:scale-95">
              <Trash2 size={20} /> {t('delete_selected')} ({selectedIds.size})
            </button>
          )}
          {!readOnlyMode && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className={`flex-1 sm:flex-none flex items-center justify-center gap-3 bg-brand-600 text-white px-6 py-4 rounded-[1.5rem] shadow-xl fab-shadow hover:scale-105 active:scale-95 transition-all font-black uppercase tracking-widest text-xs ${isUrdu ? 'urdu-font flex-row-reverse normal-case' : ''}`}
            >
              <Plus size={20} />
              {t('add_sale')}
            </button>
          )}
        </div>
      </div>

      {/* Filter Section */}
      <div className="card-premium p-6 rounded-[2rem]">
        <div className={`flex items-center justify-between mb-6 ${isUrdu ? 'flex-row-reverse' : ''}`}>
          <div className={`flex items-center gap-3 ${isUrdu ? 'flex-row-reverse' : ''}`}>
             <div className="p-2 bg-brand-50 dark:bg-brand-900/20 rounded-xl text-brand-600">
               <Filter size={18} />
             </div>
             <h2 className={`text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 dark:text-zinc-500 ${isUrdu ? 'urdu-font text-sm' : ''}`}>
               History Filters
             </h2>
          </div>
          {filteredSales.length > 0 && (
            <button onClick={selectAll} className="text-xs font-bold text-brand-600 flex items-center gap-1.5 hover:bg-brand-50 px-3 py-1.5 rounded-lg transition-all">
              {selectedIds.size === filteredSales.length ? <CheckSquare size={16} /> : <Square size={16} />}
              {t('select_all')}
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label className={`block text-[10px] font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('filter_by_crop')}</label>
            <select 
              value={filterCropId} 
              onChange={e => setFilterCropId(e.target.value)}
              className={`w-full px-4 py-3.5 rounded-2xl border border-gray-100 dark:bg-zinc-800 dark:border-zinc-700 dark:text-white font-bold outline-none focus:ring-2 focus:ring-brand-500/20 transition-all ${isUrdu ? 'text-right' : ''}`}
            >
              <option value="">{t('all_crops')}</option>
              {state.crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <DatePicker label={t('start_date')} value={filterStartDate} onChange={setFilterStartDate} language={language} />
          <DatePicker label={t('end_date')} value={filterEndDate} onChange={setFilterEndDate} language={language} />
        </div>
      </div>

      {/* Records List - Modern Android Card Style */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSales.length === 0 ? (
          <div className="col-span-full py-20 text-center card-premium rounded-[2.5rem] border-2 border-dashed border-gray-200 dark:border-zinc-800">
            <ShoppingCart size={48} className="mx-auto text-gray-200 dark:text-zinc-800 mb-4 animate-float" />
            <p className="text-gray-400 font-bold text-lg">{t('no_sales')}</p>
          </div>
        ) : filteredSales.map((sale, idx) => (
          <div 
            key={sale.id} 
            onClick={() => toggleSelect(sale.id)}
            className={`card-premium p-6 rounded-[2rem] group animate-reveal stagger-${(idx % 4) + 1} cursor-pointer relative ${selectedIds.has(sale.id) ? 'ring-2 ring-brand-500 bg-brand-50/10' : ''}`}
          >
            <div className={`absolute top-4 ${isUrdu ? 'left-4' : 'right-4'} no-print`}>
              {selectedIds.has(sale.id) ? <CheckSquare size={18} className="text-brand-600" /> : <Square size={18} className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />}
            </div>
            
            <div className={`flex justify-between items-start mb-6 ${isUrdu ? 'flex-row-reverse' : ''}`}>
               <div className="flex items-center gap-3">
                  <div className="size-12 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl flex items-center justify-center text-emerald-600 shadow-inner group-hover:scale-110 transition-transform duration-500">
                    <Package size={24} />
                  </div>
                  <div className={isUrdu ? 'text-right' : ''}>
                    <h3 className={`font-black text-lg dark:text-white ${isUrdu ? 'urdu-font' : ''}`}>{getCropName(sale.cropId)}</h3>
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{sale.date}</p>
                  </div>
               </div>
               {!readOnlyMode && <button onClick={(e) => { e.stopPropagation(); window.confirm(t('confirm_delete')) && onDelete(sale.id); }} className="p-2 text-gray-300 hover:text-rose-500 transition-colors"><Trash2 size={18} /></button>}
            </div>

            {sale.buyerName && (
              <div className={`flex items-center gap-2 mb-4 px-3 py-2 bg-gray-50 dark:bg-white/5 rounded-xl border dark:border-white/5 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                <User size={14} className="text-gray-400" />
                <span className={`text-xs font-bold text-gray-600 dark:text-zinc-300 truncate ${isUrdu ? 'urdu-font' : ''}`}>{sale.buyerName}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 mb-6">
               <div className="p-3 bg-gray-50/50 dark:bg-white/5 rounded-2xl border dark:border-white/5">
                  <p className={`text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1 ${isUrdu ? 'text-right' : ''}`}>{t('quantity')}</p>
                  <p className="text-sm font-black dark:text-zinc-200 flex items-center gap-1.5 justify-end">
                    {sale.quantity} <span className="text-[10px] text-gray-400 uppercase">{sale.quantityUnit}</span>
                  </p>
               </div>
               <div className="p-3 bg-gray-50/50 dark:bg-white/5 rounded-2xl border dark:border-white/5">
                  <p className={`text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1 ${isUrdu ? 'text-right' : ''}`}>{t('rate')}</p>
                  <p className="text-sm font-black dark:text-zinc-200">
                    {currency} {sale.rate.toLocaleString()}
                  </p>
               </div>
            </div>

            <div className={`pt-5 border-t dark:border-white/5 flex items-center justify-between ${isUrdu ? 'flex-row-reverse' : ''}`}>
              <div className={`flex flex-col ${isUrdu ? 'items-end' : ''}`}>
                <span className="text-[10px] font-black text-brand-600 uppercase tracking-widest">Net Revenue</span>
                <span className="text-2xl font-black text-gray-900 dark:text-white tracking-tighter">
                  {state.settings.privacyMode ? '••••' : `${currency} ${sale.totalAmount.toLocaleString()}`}
                </span>
              </div>
              <div className="size-10 bg-brand-100 dark:bg-brand-900/30 rounded-xl flex items-center justify-center text-brand-700">
                 <TrendingUp size={20} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add Sale Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in">
          <div className="bg-white dark:bg-zinc-900 rounded-[3rem] w-full max-w-lg p-8 md:p-10 shadow-2xl border dark:border-zinc-800 animate-scale-in max-h-[95vh] overflow-y-auto">
            <div className={`flex justify-between items-center mb-8 ${isUrdu ? 'flex-row-reverse' : ''}`}>
               <div>
                  <h2 className={`text-3xl font-black dark:text-zinc-50 ${isUrdu ? 'urdu-font text-4xl' : ''}`}>{t('nav_add_sale')}</h2>
                  <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Inventory Outflow</p>
               </div>
              <button onClick={closeModal} className="p-3 bg-gray-50 dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-full transition-colors"><X size={24} className="dark:text-zinc-400"/></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                   <div className="space-y-2">
                      <label className={`block text-[10px] font-black uppercase text-gray-400 dark:text-zinc-500 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('select_crop')}</label>
                      <select required value={formData.cropId} onChange={e => setFormData({...formData, cropId: e.target.value})} className="w-full px-5 py-4 rounded-2xl border dark:bg-zinc-800 dark:border-zinc-700 font-bold outline-none shadow-inner">
                        <option value="">{t('choose_crop')}</option>
                        {state.crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                      </select>
                   </div>
                   <DatePicker label={t('sale_date')} value={formData.date || ''} onChange={val => setFormData({ ...formData, date: val })} language={language} required />
                </div>

                {/* Buyer Name Input */}
                <div className="space-y-2">
                  <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('buyer_name')}</label>
                  <div className="relative group">
                    <input 
                      type="text" 
                      value={formData.buyerName || ''} 
                      onChange={e => setFormData({...formData, buyerName: e.target.value})} 
                      placeholder={isUrdu ? "مثال: علی ٹریڈرز" : "e.g. Ali Traders"} 
                      className={`w-full px-5 py-4 rounded-2xl border dark:bg-zinc-800 dark:border-zinc-700 font-bold outline-none shadow-inner ${isUrdu ? 'pr-12 text-right' : 'pl-12'}`} 
                    />
                    <User size={18} className={`absolute top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500 ${isUrdu ? 'right-4' : 'left-4'}`} />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('quantity')}</label>
                    <div className="relative group">
                      <input required type="text" value={qtyExpr} onChange={e => setQtyExpr(e.target.value)} placeholder="0.00" className="w-full px-5 py-4 pl-12 rounded-2xl border dark:bg-zinc-800 font-mono font-black text-xl outline-none focus:ring-2 focus:ring-brand-500 shadow-inner" />
                      <Calculator size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('unit')}</label>
                    <select value={isCustomUnit ? 'Custom' : formData.quantityUnit} onChange={e => e.target.value === 'Custom' ? setIsCustomUnit(true) : (setIsCustomUnit(false), setFormData({...formData, quantityUnit: e.target.value as any}))} className="w-full px-5 py-4 rounded-2xl border dark:bg-zinc-800 font-bold outline-none h-[60px]">
                      <option value="Kg">Kilogram (Kg)</option>
                      <option value="Ton">Metric Ton</option>
                      <option value="Mound">Mound (من)</option>
                      <option value="Custom">Other Custom...</option>
                    </select>
                  </div>
                </div>

                {isCustomUnit && (
                  <div className="space-y-2 animate-in slide-in-from-top-2">
                    <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>Unit Name</label>
                    <input required type="text" value={customUnitName} onChange={e => setCustomUnitName(e.target.value)} className="w-full px-5 py-4 rounded-2xl border dark:bg-zinc-800 font-bold outline-none" placeholder="e.g. Bag, Crate" />
                  </div>
                )}

                <div className="space-y-2">
                  <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('rate_per_unit')}</label>
                  <div className="relative group">
                    <input required type="text" value={rateExpr} onChange={e => setRateExpr(e.target.value)} placeholder="0.00" className="w-full px-5 py-4 pl-12 rounded-2xl border dark:bg-zinc-800 font-mono font-black text-xl outline-none focus:ring-2 focus:ring-brand-500 shadow-inner" />
                    <BadgeDollarSign size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500" />
                  </div>
                </div>
              </div>

              <div className="p-8 bg-brand-50 dark:bg-brand-900/20 rounded-[2.5rem] border border-brand-100 dark:border-brand-900/30 flex flex-col items-center">
                 <p className="text-xs font-black text-brand-600 uppercase tracking-[0.2em] mb-2">Estimated Total</p>
                 <h3 className="text-4xl font-black text-brand-700 dark:text-brand-300 tracking-tighter">
                   {currency} {totalAmount.toLocaleString()}
                 </h3>
              </div>

              <div className="flex flex-col gap-3">
                <button type="submit" className="w-full py-5 bg-brand-600 text-white rounded-[1.5rem] font-black text-lg shadow-xl fab-shadow hover:-translate-y-1 active:scale-[0.98] transition-all">
                  {t('save')}
                </button>
                <button type="button" onClick={closeModal} className="w-full py-4 text-gray-400 font-bold hover:text-gray-600 uppercase text-xs tracking-widest">
                  {t('cancel')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesManager;