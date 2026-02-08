import React, { useState, useEffect, useRef } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Sprout, 
  FileSearch, 
  TrendingUp, 
  Menu,
  X,
  Sun,
  Moon,
  FileText,
  PieChart,
  Sparkles,
  CheckSquare,
  Bell,
  Info,
  Beaker,
  Settings as SettingsIcon,
  Home,
  Bot
} from 'lucide-react';
import { AppSettings, AppState, Task } from './types';
import { useTranslation } from './i18n';

// Import View Components
import Dashboard from './components/Dashboard';
import CropManager from './components/CropManager';
import ExpenseManager from './components/ExpenseManager';
import SalesManager from './components/SalesManager';
import Reports from './components/Reports';
import Analytics from './components/Analytics';
import Settings from './components/Settings';
import ChatBot from './components/ChatBot';
import TaskManager from './components/TaskManager';
import About from './components/About';
import ProductAdvisor from './components/ProductAdvisor';

const DEFAULT_LOGO = "https://i.ibb.co/Cp6HkGJq/logo.png";

const DEFAULT_SETTINGS: AppSettings = {
  userName: 'Farmer',
  farmName: 'AgriExpense',
  currency: 'USD',
  language: 'en',
  theme: 'light',
  themeColor: '#3d8e65',
  appName: 'AgriCommand',
  appLogo: DEFAULT_LOGO,
  defaultAreaUnit: 'Acre',
  defaultWeightUnit: 'Kg',
  privacyMode: false,
  readOnlyMode: false,
  targetProfit: 0,
  country: '',
  quickAccessEnabled: true,
  quickAccessItems: ['/', '/crops', 'chat', '/tasks', '/settings'], // Support 5 items default
  backupDriveEnabled: false,
  notificationsEnabled: false,
  hideFooter: false
};

const adjustColor = (hex: string, amt: number) => {
  if (!hex.startsWith('#')) return hex;
  let r = parseInt(hex.slice(1, 3), 16);
  let g = parseInt(hex.slice(3, 5), 16);
  let b = parseInt(hex.slice(5, 7), 16);
  r = Math.max(0, Math.min(255, r + amt));
  g = Math.max(0, Math.min(255, g + amt));
  b = Math.max(0, Math.min(255, b + amt));
  return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
};

const App: React.FC = () => {
  const location = useLocation();
  
  const [state, setState] = useState<AppState>(() => {
    const saved = localStorage.getItem('farm_manager_state');
    if (saved) {
        try {
          const parsed = JSON.parse(saved);
          return {
              ...parsed,
              settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
              tasks: parsed.tasks || [],
              products: parsed.products || [],
              categoryBudgets: parsed.categoryBudgets || {}
          };
        } catch (e) { console.error("Parse Error", e); }
    }
    return { crops: [], expenses: [], sales: [], tasks: [], products: [], settings: DEFAULT_SETTINGS, categoryBudgets: {} };
  });

  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('farm_manager_state', JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.toggle('dark', state.settings.theme === 'dark');
    root.dir = ['ur', 'ar'].includes(state.settings.language) ? 'rtl' : 'ltr';
    root.setAttribute('data-lang', state.settings.language);

    const color = state.settings.themeColor || '#3d8e65';
    root.style.setProperty('--brand-500', color);
    root.style.setProperty('--brand-50', adjustColor(color, 200));
    root.style.setProperty('--brand-100', adjustColor(color, 160));
    root.style.setProperty('--brand-200', adjustColor(color, 120));
    root.style.setProperty('--brand-300', adjustColor(color, 80));
    root.style.setProperty('--brand-400', adjustColor(color, 40));
    root.style.setProperty('--brand-600', adjustColor(color, -20));
    root.style.setProperty('--brand-700', adjustColor(color, -40));
    root.style.setProperty('--brand-800', adjustColor(color, -60));
    root.style.setProperty('--brand-900', adjustColor(color, -80));
  }, [state.settings.theme, state.settings.language, state.settings.themeColor]);

  const { t } = useTranslation(state.settings.language);
  const isUrdu = ['ur', 'ar'].includes(state.settings.language);

  const navItems = [
    { label: t('nav_dashboard'), icon: LayoutDashboard, path: '/' },
    { label: t('nav_add_crop'), icon: Sprout, path: '/crops' },
    { label: t('nav_tasks'), icon: CheckSquare, path: '/tasks' },
    { label: isUrdu ? 'زرعی مشیر' : 'Advisor', icon: Beaker, path: '/advisor' },
    { label: t('nav_add_expense'), icon: FileSearch, path: '/expenses' },
    { label: t('nav_crop_sales'), icon: TrendingUp, path: '/sales' },
    { label: t('nav_reports'), icon: FileText, path: '/reports' },
    { label: t('nav_analytics'), icon: PieChart, path: '/analytics' },
    { label: isUrdu ? 'مشیر' : 'AI Bot', icon: Bot, path: 'chat' },
    { label: t('settings_title'), icon: SettingsIcon, path: '/settings' },
  ];

  const updateSettings = (n: Partial<AppSettings>) => setState(p => ({ ...p, settings: { ...p.settings, ...n } }));
  
  // Dynamic Footer Selection
  const activeFooterItems = state.settings.quickAccessEnabled 
    ? navItems.filter(item => state.settings.quickAccessItems.includes(item.path)).slice(0, 5)
    : [navItems[0], navItems[1], navItems[8], navItems[2], navItems[9]];

  const activeIndex = isChatOpen 
    ? activeFooterItems.findIndex(i => i.path === 'chat')
    : activeFooterItems.findIndex(i => location.pathname === i.path || (i.path && i.path !== '/' && i.path !== 'chat' && location.pathname.startsWith(i.path)));

  const itemCount = activeFooterItems.length;
  const itemWidthPercent = itemCount > 0 ? 100 / itemCount : 0;

  return (
    <div className="h-screen fixed inset-0 flex flex-col bg-md-background overflow-hidden">
      <header className="fixed top-0 left-0 right-0 h-16 sm:h-20 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md z-[100] px-4 flex items-center justify-between no-print pt-safe shadow-sm border-b dark:border-white/5">
        <div className="flex items-center gap-2 sm:gap-4">
          <button onClick={() => setIsSidebarOpen(true)} className="p-3 rounded-full hover:bg-black/5 active:scale-90 transition-all"><Menu size={24}/></button>
          <Link to="/" className="flex items-center gap-3">
            <div className="size-10 sm:size-12 rounded-2xl bg-brand-500 p-2 shadow-lg overflow-hidden flex items-center justify-center">
              <img src={state.settings.appLogo} alt="Logo" className="w-full h-full object-contain brightness-0 invert" />
            </div>
            <span className={`text-lg sm:text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{state.settings.appName}</span>
          </Link>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
           <button onClick={() => setIsNotificationsOpen(!isNotificationsOpen)} className="p-3 rounded-full text-gray-500 relative">
             <Bell size={22} />
             {state.tasks.some(t => t.status === 'Pending' && new Date(t.dueDate) <= new Date()) && <span className="absolute top-3 right-3 size-2 bg-red-500 rounded-full border-2 border-white" />}
           </button>
        </div>
      </header>

      <aside className={`fixed top-0 bottom-0 z-[120] w-[300px] bg-white dark:bg-zinc-900 shadow-2xl transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : (isUrdu ? 'translate-x-full' : '-translate-x-full')} ${isUrdu ? 'right-0 rounded-l-3xl' : 'left-0 rounded-r-3xl'}`}>
        <div className="flex flex-col h-full">
          <div className="h-24 flex items-center justify-between px-6 border-b dark:border-white/5">
            <span className="text-lg font-black text-brand-600 uppercase tracking-widest">{state.settings.appName}</span>
            <button onClick={() => setIsSidebarOpen(false)} className="p-3"><X size={24}/></button>
          </div>
          <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
            {navItems.map((item) => (
              <Link key={item.path} to={item.path === 'chat' ? location.pathname : item.path} onClick={() => { if(item.path === 'chat') { setIsChatOpen(true); } setIsSidebarOpen(false); }} className={`flex items-center gap-4 px-4 py-3.5 rounded-full font-bold transition-all ${location.pathname === item.path ? 'bg-brand-100 text-brand-700' : 'text-gray-600 dark:text-gray-400 hover:bg-black/5'} ${isUrdu ? 'flex-row-reverse text-right' : ''}`}>
                <item.icon size={22} />
                <span className={`text-sm ${isUrdu ? 'urdu-font pt-1' : ''}`}>{item.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      </aside>

      <div className={`fixed inset-0 bg-black/40 backdrop-blur-sm z-[115] transition-opacity ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={() => setIsSidebarOpen(false)} />

      <main className={`flex-1 pt-16 sm:pt-20 lg:pl-[300px] rtl:lg:pl-0 rtl:lg:pr-[300px] overflow-y-auto`}>
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8 pb-32">
          <Routes>
            <Route path="/" element={<Dashboard state={state} />} />
            <Route path="/crops" element={<CropManager crops={state.crops} readOnlyMode={state.settings.readOnlyMode} onAdd={c=>setState(p=>({...p, crops:[...p.crops, c]}))} onUpdate={c=>setState(p=>({...p, crops:p.crops.map(x=>x.id===c.id?c:x)}))} onDelete={id=>setState(p=>({...p, crops:p.crops.filter(x=>x.id!==id)}))} language={state.settings.language} defaultAreaUnit={state.settings.defaultAreaUnit} state={state} />} />
            <Route path="/tasks" element={<TaskManager state={state} onAdd={t=>setState(p=>({...p, tasks:[...p.tasks, t]}))} onUpdate={t=>setState(p=>({...p, tasks:p.tasks.map(x=>x.id===t.id?t:x)}))} onDelete={id=>setState(p=>({...p, tasks:p.tasks.filter(x=>x.id!==id)}))} onToggle={id=>!state.settings.readOnlyMode && setState(p=>({...p, tasks:p.tasks.map(x=>x.id===id?{...x, status:x.status==='Pending'?'Completed':'Pending'}:x)}))} />} />
            <Route path="/advisor" element={<ProductAdvisor state={state} onUpdateProducts={products=>setState(p=>({...p, products}))} />} />
            <Route path="/expenses" element={<ExpenseManager state={state} onAdd={e=>setState(p=>({...p, expenses:[...p.expenses, e]}))} onUpdate={e=>setState(p=>({...p, expenses:p.expenses.map(x=>x.id===e.id?e:x)}))} onDelete={id=>setState(p=>({...p, expenses:p.expenses.filter(x=>x.id!==id)}))} language={state.settings.language} currency={state.settings.currency} />} />
            <Route path="/sales" element={<SalesManager state={state} onAdd={s=>setState(p=>({...p, sales:[...p.sales, s]}))} onDelete={id=>setState(p=>({...p, sales:p.sales.filter(x=>x.id!==id)}))} language={state.settings.language} currency={state.settings.currency} defaultWeightUnit={state.settings.defaultWeightUnit} />} />
            <Route path="/reports" element={<Reports state={state} onSetBudget={(c,a)=>setState(p=>({...p, categoryBudgets:{...p.categoryBudgets, [c]:a}}))} />} />
            <Route path="/analytics" element={<Analytics state={state} />} />
            <Route path="/settings" element={<Settings settings={state.settings} onUpdate={updateSettings} onImport={setState} onClear={()=>setState({crops:[],expenses:[],sales:[],tasks:[],products:[],settings:DEFAULT_SETTINGS})} state={state} />} />
            <Route path="/about" element={<About language={state.settings.language} />} />
          </Routes>
        </div>
      </main>

      {!state.settings.hideFooter && itemCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-[110] lg:hidden flex justify-center no-print">
          <nav className="w-full max-w-lg bg-[#18181b]/95 backdrop-blur-xl shadow-2xl rounded-[2.5rem] h-[75px] relative flex items-center justify-around border border-white/5 overflow-hidden px-2">
             <div 
                className="absolute top-0 left-0 h-full transition-all duration-300 ease-out flex justify-center pointer-events-none" 
                style={{ 
                    width: `${itemWidthPercent}%`,
                    transform: `translateX(${activeIndex === -1 ? 0 : activeIndex * 100}%)`, 
                    opacity: activeIndex === -1 ? 0 : 1 
                }}
             >
                <div className="w-10 h-1 bg-brand-500 rounded-b-full shadow-[0_0_15px_#10b981] z-20" />
                <div className="absolute top-0 w-20 h-full bg-gradient-to-b from-brand-500/20 via-brand-500/5 to-transparent blur-md z-0" />
             </div>

             {activeFooterItems.map((item, index) => {
                const Icon = item.icon || Home;
                const isActive = activeIndex === index;
                return (
                    <Link 
                        key={index} 
                        to={item.path === 'chat' ? location.pathname : (item.path || '/')} 
                        onClick={(e) => { if (item.path === 'chat') { e.preventDefault(); setIsChatOpen(true); } }} 
                        className="h-full flex flex-col items-center justify-center relative z-10 group outline-none gap-1 flex-1"
                    >
                        <Icon size={26} className={`transition-all duration-300 ${isActive ? 'text-brand-400 scale-110' : 'text-gray-500'}`} />
                        <span className={`text-[9px] font-bold transition-all duration-300 ${isActive ? 'text-white opacity-100' : 'text-gray-500 opacity-0'}`}>{item.label}</span>
                    </Link>
                );
             })}
          </nav>
        </div>
      )}

      <ChatBot isOpen={isChatOpen} onClose={() => setIsChatOpen(false)} state={state} language={state.settings.language} />
    </div>
  );
};

export default App;