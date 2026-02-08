import React, { useState, useMemo } from 'react';
import { AppState, Task, TaskActivity, Language, TaskHistory, RecurrenceType } from '../types';
import { useTranslation } from '../i18n';
import { 
  Plus, X, Trash2, Edit2, CheckCircle, Circle, Droplets, Zap, Bug, Wheat, Calendar as CalendarIcon, AlertCircle, Clock, Filter, BarChart2, ClipboardList, History, Activity, Search, RefreshCw, LayoutList, ChevronLeft, ChevronRight, MoreHorizontal, Sparkles, Tag, AlertTriangle, CheckSquare, Square, CalendarDays
} from 'lucide-react';
import DatePicker from './DatePicker';

interface Props {
  state: AppState;
  onAdd: (task: Task) => void;
  onUpdate: (task: Task) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
}

const BASE_ACTIVITIES: string[] = ['Watering', 'Fertilizing', 'Pest Control', 'Harvesting', 'Other'];
const RECURRENCES: RecurrenceType[] = ['None', 'Daily', 'Weekly', 'Monthly'];

const TaskManager: React.FC<Props> = ({ state, onAdd, onUpdate, onDelete, onToggle }) => {
  const { t } = useTranslation(state.settings.language);
  const isUrdu = state.settings.language === 'ur' || state.settings.language === 'ar';
  const readOnlyMode = state.settings.readOnlyMode;

  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [filterCropId, setFilterCropId] = useState('');
  const [filterStatus, setFilterStatus] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const [formData, setFormData] = useState<Partial<Task>>({
    title: '',
    cropId: '',
    activityType: 'Other',
    dueDate: new Date().toISOString().split('T')[0],
    priority: 'Medium',
    status: 'Pending',
    recurrence: 'None'
  });

  const filteredTasks = useMemo(() => {
    return state.tasks.filter(task => {
      const matchCrop = !filterCropId || task.cropId === filterCropId;
      const matchStatus = filterStatus === 'All' || task.status === filterStatus;
      const matchSearch = !searchQuery || task.title.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCrop && matchStatus && matchSearch;
    }).sort((a, b) => {
      if (a.status === 'Completed' && b.status !== 'Completed') return 1;
      if (a.status !== 'Completed' && b.status === 'Completed') return -1;
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });
  }, [state.tasks, filterCropId, filterStatus, searchQuery]);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => {
    if (selectedIds.size === filteredTasks.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filteredTasks.map(t => t.id)));
  };

  const handleBulkDelete = () => {
    if (readOnlyMode) return;
    if (window.confirm(t('confirm_delete_bulk', { count: selectedIds.size }))) {
      selectedIds.forEach(id => onDelete(id));
      setSelectedIds(new Set());
    }
  };

  const openEdit = (task: Task) => {
    if (readOnlyMode) return;
    setEditingTask(task);
    setFormData(task);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
    setFormData({
      title: '',
      cropId: '',
      activityType: 'Other',
      dueDate: new Date().toISOString().split('T')[0],
      priority: 'Medium',
      status: 'Pending',
      recurrence: 'None'
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnlyMode) return;
    const taskData: Task = {
      id: editingTask?.id || Date.now().toString(),
      title: formData.title!,
      cropId: formData.cropId!,
      activityType: formData.activityType as TaskActivity,
      dueDate: formData.dueDate!,
      status: formData.status as 'Pending' | 'Completed',
      priority: formData.priority as 'Low' | 'Medium' | 'High',
      recurrence: formData.recurrence as RecurrenceType,
      notes: formData.notes
    };

    if (editingTask) onUpdate(taskData);
    else onAdd(taskData);
    closeModal();
  };

  const getActivityIcon = (type: TaskActivity, size = 18) => {
    switch (type) {
      case 'Watering': return <Droplets size={size} className="text-blue-500" />;
      case 'Fertilizing': return <Zap size={size} className="text-yellow-500" />;
      case 'Pest Control': return <Bug size={size} className="text-rose-500" />;
      case 'Harvesting': return <Wheat size={size} className="text-emerald-500" />;
      default: return <ClipboardList size={size} className="text-gray-500" />;
    }
  };

  const isOverdue = (date: string, status: string) => {
    if (status === 'Completed') return false;
    return new Date(date).getTime() < new Date().setHours(0, 0, 0, 0);
  };

  return (
    <div className="space-y-6 pb-12 animate-reveal">
      {/* Header */}
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
        <div className={isUrdu ? 'text-right' : ''}>
          <h1 className={`text-2xl font-black dark:text-white tracking-tight ${isUrdu ? 'urdu-font text-3xl leading-tight' : ''}`}>Task <span className="text-gradient">Manager</span></h1>
          <p className="text-gray-500 dark:text-gray-400 font-medium mt-1 text-sm">{isUrdu ? 'اپنے کاموں کی منصوبہ بندی کریں' : 'Organize your farm schedule.'}</p>
        </div>
        <div className="flex items-center gap-3">
          {!readOnlyMode && selectedIds.size > 0 && (
            <button onClick={handleBulkDelete} className="bg-rose-500 text-white px-4 py-2.5 rounded-xl font-black text-[8px] uppercase tracking-[0.1em] shadow-lg active:scale-95">
              <Trash2 size={14} className="inline mr-1" /> {t('delete_selected')} ({selectedIds.size})
            </button>
          )}
          <div className="bg-gray-100/50 dark:bg-white/5 p-1 rounded-lg flex border dark:border-white/5 shadow-inner">
            <button onClick={() => setViewMode('list')} className={`p-2 rounded-md transition-all ${viewMode === 'list' ? 'bg-white dark:bg-zinc-800 shadow-sm text-emerald-600 dark:text-emerald-400' : 'text-gray-400 hover:text-gray-600'}`}><LayoutList size={16} /></button>
            <button onClick={() => setViewMode('calendar')} className={`p-2 rounded-md transition-all ${viewMode === 'calendar' ? 'bg-white dark:bg-zinc-800 shadow-sm text-emerald-600 dark:text-emerald-400' : 'text-gray-400 hover:text-gray-600'}`}><CalendarIcon size={16} /></button>
          </div>
          {!readOnlyMode && (
            <button onClick={() => setIsModalOpen(true)} className="bg-brand-500 flex items-center gap-2 text-white px-4 py-2.5 rounded-xl hover:scale-105 shadow-lg active:scale-95 font-black uppercase tracking-[0.1em] text-[8px] transition-all">
              <Plus size={16} />
              {t('add_task')}
            </button>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="card-premium p-4 sm:p-5 rounded-2xl space-y-4">
        <div className={`flex items-center justify-between ${isUrdu ? 'flex-row-reverse' : ''}`}>
           <h2 className="text-[10px] font-black uppercase tracking-widest text-gray-400">Filters</h2>
           {filteredTasks.length > 0 && (
            <button onClick={selectAll} className="text-xs font-bold text-brand-600 flex items-center gap-1.5 transition-all">
              {selectedIds.size === filteredTasks.length ? <CheckSquare size={16} /> : <Square size={16} />}
              {t('select_all')}
            </button>
           )}
        </div>
        <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 ${isUrdu ? 'rtl' : ''}`}>
          <div className="relative">
            <input 
              type="text" 
              placeholder={isUrdu ? "تلاش کریں..." : "Search tasks..."} 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className={`w-full pl-10 pr-4 py-2.5 bg-gray-50 dark:bg-zinc-800 rounded-xl border border-gray-100 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-brand-500 font-bold ${isUrdu ? 'text-right' : ''}`}
            />
            <Search size={16} className={`absolute ${isUrdu ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 text-gray-400`} />
          </div>
          <select 
            value={filterCropId} 
            onChange={e => setFilterCropId(e.target.value)}
            className="w-full px-4 py-2.5 bg-gray-50 dark:bg-zinc-800 rounded-xl border border-gray-100 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-brand-500 font-bold"
          >
            <option value="">{t('all_crops')}</option>
            {state.crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select 
            value={filterStatus} 
            onChange={e => setFilterStatus(e.target.value as any)}
            className="w-full px-4 py-2.5 bg-gray-50 dark:bg-zinc-800 rounded-xl border border-gray-100 dark:border-zinc-700 outline-none focus:ring-2 focus:ring-brand-500 font-bold"
          >
            <option value="All">{t('status')}: All</option>
            <option value="Pending">{t('pending')}</option>
            <option value="Completed">{t('completed')}</option>
          </select>
        </div>
      </div>

      {/* Task Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredTasks.length === 0 ? (
          <div className="col-span-full py-16 text-center card-premium rounded-2xl border-2 border-dashed border-brand-500/10 flex flex-col items-center">
            <ClipboardList size={48} className="text-gray-200 mb-4" />
            <p className="text-gray-400 font-bold">{t('no_tasks')}</p>
          </div>
        ) : filteredTasks.map((task) => {
          const overdue = isOverdue(task.dueDate, task.status);
          const crop = state.crops.find(c => c.id === task.cropId);
          
          return (
            <div 
              key={task.id} 
              onClick={() => toggleSelect(task.id)}
              className={`card-premium p-5 rounded-[2rem] relative cursor-pointer group transition-all ${selectedIds.has(task.id) ? 'ring-2 ring-brand-500 bg-brand-50/10' : ''} ${task.status === 'Completed' ? 'opacity-60 grayscale-[0.5]' : ''}`}
            >
              <div className={`absolute top-4 ${isUrdu ? 'left-4' : 'right-4'} no-print`}>
                {selectedIds.has(task.id) ? <CheckSquare size={18} className="text-brand-600" /> : <Square size={18} className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />}
              </div>
              
              <div className={`flex items-start gap-3 mb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                <div className={`mt-1 flex-shrink-0 cursor-pointer transition-transform hover:scale-110`} onClick={(e) => { e.stopPropagation(); onToggle(task.id); }}>
                  {task.status === 'Completed' ? <CheckCircle size={22} className="text-emerald-500" /> : <Circle size={22} className="text-gray-300" />}
                </div>
                <div className={`flex-1 min-w-0 ${isUrdu ? 'text-right' : ''}`}>
                  <h3 className={`font-black text-base dark:text-zinc-100 truncate ${task.status === 'Completed' ? 'line-through text-gray-400' : ''} ${isUrdu ? 'urdu-font' : ''}`}>{task.title}</h3>
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest truncate">{crop?.name || 'General'}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-50 dark:bg-zinc-800 rounded-lg border dark:border-white/5">
                  {getActivityIcon(task.activityType, 14)}
                  <span className="text-[9px] font-bold text-gray-600 dark:text-zinc-400 uppercase tracking-tighter">{task.activityType}</span>
                </div>
                <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${task.priority === 'High' ? 'bg-rose-50 text-rose-600 border-rose-100' : task.priority === 'Medium' ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-blue-50 text-blue-600 border-blue-100'} dark:bg-zinc-800 dark:border-white/5`}>
                  <span className="text-[9px] font-black uppercase tracking-tighter">{task.priority}</span>
                </div>
              </div>

              <div className={`flex items-center justify-between pt-4 border-t dark:border-white/5 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                <div className={`flex items-center gap-2 ${overdue ? 'text-rose-500' : 'text-gray-400'}`}>
                  <CalendarDays size={14} />
                  <span className="text-[10px] font-black uppercase tracking-widest">{task.dueDate}</span>
                  {overdue && <AlertTriangle size={12} className="animate-pulse" />}
                </div>
                <div className="flex items-center gap-1 no-print" onClick={e => e.stopPropagation()}>
                  {!readOnlyMode && (
                    <>
                      <button onClick={() => openEdit(task)} className="p-2 text-gray-400 hover:text-blue-500 transition-colors"><Edit2 size={16}/></button>
                      <button onClick={() => window.confirm(t('confirm_delete')) && onDelete(task.id)} className="p-2 text-gray-400 hover:text-rose-500 transition-colors"><Trash2 size={16}/></button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-in fade-in">
          <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl border dark:border-zinc-800 animate-slide-up">
            <div className={`flex justify-between items-center mb-8 ${isUrdu ? 'flex-row-reverse' : ''}`}>
              <div>
                <h2 className={`text-2xl font-black ${isUrdu ? 'urdu-font text-3xl' : ''}`}>{editingTask ? t('edit_task') : t('add_task')}</h2>
                <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mt-1">Farm Operation Schedule</p>
              </div>
              <button onClick={closeModal} className="p-2 bg-gray-50 dark:bg-zinc-800 hover:bg-gray-100 dark:hover:bg-zinc-700 rounded-full transition-colors"><X size={24}/></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('task_title')}</label>
                <input 
                  required 
                  type="text" 
                  value={formData.title} 
                  onChange={e => setFormData({...formData, title: e.target.value})}
                  className={`w-full px-5 py-4 rounded-2xl border dark:bg-zinc-800 dark:border-zinc-700 font-bold outline-none focus:ring-2 focus:ring-brand-500 shadow-inner ${isUrdu ? 'text-right' : ''}`} 
                  placeholder="e.g. Water Sector A" 
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('crop')}</label>
                  <select 
                    required 
                    value={formData.cropId} 
                    onChange={e => setFormData({...formData, cropId: e.target.value})}
                    className="w-full px-4 py-3.5 rounded-2xl border dark:bg-zinc-800 font-bold outline-none shadow-inner"
                  >
                    <option value="">Choose Crop...</option>
                    {state.crops.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('activity_type')}</label>
                  <select 
                    value={formData.activityType} 
                    onChange={e => setFormData({...formData, activityType: e.target.value as any})}
                    className="w-full px-4 py-3.5 rounded-2xl border dark:bg-zinc-800 font-bold outline-none shadow-inner"
                  >
                    {BASE_ACTIVITIES.map(a => <option key={a} value={a}>{t(a.toLowerCase().replace(' ', '_')) || a}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <DatePicker label={t('due_date')} value={formData.dueDate || ''} onChange={val => setFormData({...formData, dueDate: val})} language={state.settings.language} required />
                <div className="space-y-2">
                  <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('priority')}</label>
                  <select 
                    value={formData.priority} 
                    onChange={e => setFormData({...formData, priority: e.target.value as any})}
                    className="w-full px-4 py-3.5 rounded-2xl border dark:bg-zinc-800 font-bold outline-none shadow-inner"
                  >
                    <option value="Low">{t('low')}</option>
                    <option value="Medium">{t('medium')}</option>
                    <option value="High">{t('high')}</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'text-right' : ''}`}>{t('recurrence')}</label>
                <div className="flex gap-2 flex-wrap">
                  {RECURRENCES.map(r => (
                    <button 
                      key={r}
                      type="button"
                      onClick={() => setFormData({...formData, recurrence: r})}
                      className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${formData.recurrence === r ? 'bg-brand-500 text-white shadow-lg' : 'bg-gray-100 dark:bg-zinc-800 text-gray-400'}`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              <button type="submit" className="w-full bg-brand-500 text-white py-5 rounded-full font-black text-lg shadow-xl hover:bg-brand-600 transition-all active:scale-95">
                {t('save')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskManager;