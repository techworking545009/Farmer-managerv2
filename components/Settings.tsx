import React, { useRef, useState } from 'react';
import { AppSettings, AppState, Currency, Language } from '../types';
import { useTranslation } from '../i18n';
import { GoogleGenAI } from "@google/genai";
import { 
  Trash2, 
  Download, 
  Upload, 
  User, 
  Settings2, 
  Database, 
  Globe, 
  Target, 
  EyeOff, 
  TrendingUp,
  Palette,
  Zap,
  Lock,
  MonitorOff,
  Monitor,
  Scaling,
  ShieldCheck,
  LayoutTemplate,
  Mail,
  Cloud,
  BellRing,
  Bell,
  BellOff,
  Sun,
  Moon,
  RefreshCw,
  Loader2,
  FileSearch,
  PieChart,
  Beaker,
  Bot,
  FileText,
  Camera,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface Props {
  settings: AppSettings;
  onUpdate: (settings: Partial<AppSettings>) => void;
  onImport: (data: AppState) => void;
  onClear: () => void;
  state: AppState;
}

const THEME_PRESETS = [
  { name: 'Emerald', color: '#3d8e65' },
  { name: 'Ocean', color: '#0ea5e9' },
  { name: 'Berry', color: '#8b5cf6' },
  { name: 'Sunset', color: '#f59e0b' },
  { name: 'Rose', color: '#e11d48' },
  { name: 'Classic', color: '#1f2937' },
];

const CURRENCIES: Currency[] = ['PKR', 'INR', 'USD', 'EUR', 'GBP', 'JPY'];
const LANGUAGES: { id: Language, label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'ur', label: 'اردو' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'ar', label: 'العربية' }
];

const Settings: React.FC<Props> = ({ settings, onUpdate, onImport, onClear, state }) => {
  const { t } = useTranslation(settings.language);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [hexInput, setHexInput] = useState(settings.themeColor || '#3d8e65');
  
  const isUrdu = ['ur', 'ar'].includes(settings.language);

  const navOptions = [
    { id: '/', label: t('nav_dashboard'), icon: Monitor },
    { id: '/crops', label: t('nav_add_crop'), icon: Zap },
    { id: '/tasks', label: t('nav_tasks'), icon: ShieldCheck },
    { id: '/advisor', label: isUrdu ? 'زرعی مشیر' : 'AI Advisor', icon: Beaker },
    { id: 'chat', label: isUrdu ? 'مشیر' : 'AI Bot', icon: Bot },
    { id: '/expenses', label: t('nav_add_expense'), icon: FileSearch },
    { id: '/sales', label: t('nav_crop_sales'), icon: TrendingUp },
    { id: '/reports', label: t('nav_reports'), icon: FileText },
    { id: '/analytics', label: t('nav_analytics'), icon: PieChart },
  ];

  const handleEmailBackup = async () => {
    if (!settings.backupEmail) {
      alert(isUrdu ? "پہلے ای میل درج کریں۔" : "Please enter email first.");
      return;
    }
    setIsSendingEmail(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const summaryPrompt = `Generate a professional agricultural business summary for: "${settings.farmName}". Owner: ${settings.userName}. 
      Crops: ${state.crops.length}, Total Expenses: ${settings.currency} ${state.expenses.reduce((a,b)=>a+b.amount,0)}. 
      Total Earnings: ${settings.currency} ${state.sales.reduce((a,b)=>a+b.totalAmount,0)}.
      Language: ${isUrdu ? 'Urdu' : 'English'}. Keep it point-wise.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: summaryPrompt
      });

      const body = encodeURIComponent(`${response.text}\n\n--- DATABASE BACKUP ---\n${JSON.stringify(state)}`);
      window.location.href = `mailto:${settings.backupEmail}?subject=Farm Backup: ${settings.farmName}&body=${body}`;
    } catch (e) {
      window.location.href = `mailto:${settings.backupEmail}?subject=Farm Data&body=${JSON.stringify(state)}`;
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handleExport = () => {
    const data = JSON.stringify(state, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `farm_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target?.result as string);
        onImport(json);
        alert(t('import_success'));
      } catch { alert(t('import_error')); }
    };
    reader.readAsText(file);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => onUpdate({ appLogo: reader.result as string });
      reader.readAsDataURL(file);
    }
  };

  const toggleQuickAccessItem = (id: string) => {
    const current = [...(settings.quickAccessItems || [])];
    const next = current.includes(id) 
      ? current.filter(x => x !== id) 
      : (current.length < 5 ? [...current, id] : current);
    onUpdate({ quickAccessItems: next });
  };

  const applyCustomTheme = () => {
    if (/^#[0-9A-F]{6}$/i.test(hexInput)) {
        onUpdate({ themeColor: hexInput });
    } else {
        alert(isUrdu ? "درست ہیکس کوڈ درج کریں۔" : "Invalid Hex Code.");
    }
  };

  const labelStyle = `block text-[10px] font-black uppercase text-gray-400 tracking-widest mb-1.5 ${isUrdu ? 'urdu-font text-xs text-right' : ''}`;
  const inputStyle = "w-full px-4 py-3.5 rounded-2xl border dark:bg-zinc-800 dark:border-zinc-700 outline-none transition-all font-bold focus:ring-2 focus:ring-brand-500 shadow-inner bg-white dark:bg-zinc-900";

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8 animate-reveal pb-40">
      <div className={`flex items-center justify-between ${isUrdu ? 'flex-row-reverse' : ''}`}>
        <h1 className={`text-3xl font-black tracking-tight ${isUrdu ? 'urdu-font text-4xl pt-2' : ''}`}>{t('settings_title')}</h1>
        <div className="flex gap-2">
           <button onClick={() => onUpdate({ theme: settings.theme === 'light' ? 'dark' : 'light' })} className="p-3 rounded-full bg-white dark:bg-zinc-800 shadow-sm border dark:border-zinc-700 transition-all active:scale-90">
             {settings.theme === 'light' ? <Moon size={20}/> : <Sun size={20}/>}
           </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* User Profile Card */}
        <section className="card-premium p-6 sm:p-8 space-y-6">
          <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className="size-10 bg-brand-50 dark:bg-brand-900/20 text-brand-600 rounded-xl flex items-center justify-center shadow-inner"><User size={20} /></div>
            <h2 className={`text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{t('user_profile')}</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className={labelStyle}>{t('user_name')}</label>
              <input type="text" value={settings.userName} onChange={e => onUpdate({ userName: e.target.value })} className={`${inputStyle} ${isUrdu ? 'text-right' : ''}`} />
            </div>
            <div>
              <label className={labelStyle}>{t('farm_name')}</label>
              <input type="text" value={settings.farmName} onChange={e => onUpdate({ farmName: e.target.value })} className={`${inputStyle} ${isUrdu ? 'text-right' : ''}`} />
            </div>
            <div>
              <label className={labelStyle}>{isUrdu ? 'ملک' : 'Country'}</label>
              <input type="text" value={settings.country || ''} onChange={e => onUpdate({ country: e.target.value })} className={`${inputStyle} ${isUrdu ? 'text-right' : ''}`} placeholder="e.g. Pakistan" />
            </div>
          </div>
        </section>

        {/* Branding & Logo Card */}
        <section className="card-premium p-6 sm:p-8 space-y-6">
          <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className="size-10 bg-purple-500 text-white rounded-xl flex items-center justify-center shadow-lg"><Zap size={20} /></div>
            <h2 className={`text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{isUrdu ? 'ایپ برانڈنگ' : 'Branding'}</h2>
          </div>
          <div className="flex items-center gap-6">
             <div className="relative group">
                <div className="size-20 rounded-3xl bg-gray-50 dark:bg-zinc-800 flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-zinc-700 overflow-hidden shadow-inner">
                   <img src={settings.appLogo} alt="App Logo" className="w-full h-full object-contain p-2" />
                </div>
                <button onClick={() => logoInputRef.current?.click()} className="absolute -bottom-2 -right-2 p-2 bg-brand-500 text-white rounded-full shadow-lg hover:scale-110 transition-transform">
                   <Camera size={14} />
                </button>
                <input type="file" ref={logoInputRef} onChange={handleLogoUpload} className="hidden" accept="image/*" />
             </div>
             <div className="flex-1">
                <label className={labelStyle}>{isUrdu ? 'ایپ کا نام' : 'App Name'}</label>
                <input type="text" value={settings.appName} onChange={e => onUpdate({ appName: e.target.value })} className={inputStyle} />
             </div>
          </div>
        </section>

        {/* Custom Color Theme Card */}
        <section className="card-premium p-6 sm:p-8 space-y-6">
          <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className="size-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg"><Palette size={20} /></div>
            <h2 className={`text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{isUrdu ? 'کسٹم تھیم' : 'Custom Theme'}</h2>
          </div>
          <div className="space-y-4">
            <div>
              <label className={labelStyle}>{isUrdu ? 'ہیکس کلر کوڈ' : 'Hex Color Code'}</label>
              <div className="flex gap-2">
                 <div className="relative flex-1">
                    <input 
                        type="text" 
                        value={hexInput} 
                        onChange={e => setHexInput(e.target.value)} 
                        className={`${inputStyle} font-mono uppercase tracking-widest`} 
                        placeholder="#3D8E65" 
                    />
                    <div 
                        className="absolute right-3 top-1/2 -translate-y-1/2 size-6 rounded-full border shadow-inner"
                        style={{ backgroundColor: /^#[0-9A-F]{6}$/i.test(hexInput) ? hexInput : settings.themeColor }}
                    />
                 </div>
                 <button onClick={applyCustomTheme} className="px-6 bg-brand-500 text-white rounded-2xl font-black text-[10px] uppercase shadow-lg active:scale-95 transition-all">Apply</button>
              </div>
            </div>
            <div className={`flex flex-wrap gap-2 pt-2 ${isUrdu ? 'justify-end' : ''}`}>
               {THEME_PRESETS.map(p => (
                 <button 
                    key={p.color} 
                    onClick={() => { setHexInput(p.color); onUpdate({ themeColor: p.color }); }} 
                    className={`size-8 rounded-full border-2 transition-all ${settings.themeColor === p.color ? 'border-brand-500 scale-125 shadow-xl rotate-12' : 'border-transparent'}`} 
                    style={{ backgroundColor: p.color }} 
                 />
               ))}
            </div>
          </div>
        </section>

        {/* Regional & Units Card */}
        <section className="card-premium p-6 sm:p-8 space-y-6">
          <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className="size-10 bg-amber-500 text-white rounded-xl flex items-center justify-center shadow-lg"><Globe size={20} /></div>
            <h2 className={`text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{isUrdu ? 'علاقائی و یونٹس' : 'Regional'}</h2>
          </div>
          <div className="grid grid-cols-2 gap-4">
             <div className="space-y-1.5">
                <label className={labelStyle}>{isUrdu ? 'زبان' : 'Language'}</label>
                <select value={settings.language} onChange={e => onUpdate({ language: e.target.value as Language })} className={inputStyle}>
                   {LANGUAGES.map(l => <option key={l.id} value={l.id}>{l.label}</option>)}
                </select>
             </div>
             <div className="space-y-1.5">
                <label className={labelStyle}>{isUrdu ? 'کرنسی' : 'Currency'}</label>
                <select value={settings.currency} onChange={e => onUpdate({ currency: e.target.value as Currency })} className={inputStyle}>
                   {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
             </div>
             <div className="space-y-1.5">
                <label className={labelStyle}>{isUrdu ? 'رقبہ یونٹ' : 'Area Unit'}</label>
                <select value={settings.defaultAreaUnit} onChange={e => onUpdate({ defaultAreaUnit: e.target.value as any })} className={inputStyle}>
                   <option value="Acre">{isUrdu ? 'ایکڑ' : 'Acre'}</option>
                   <option value="Hectare">{isUrdu ? 'ہیکٹر' : 'Hectare'}</option>
                </select>
             </div>
             <div className="space-y-1.5">
                <label className={labelStyle}>{isUrdu ? 'وزن یونٹ' : 'Weight Unit'}</label>
                <select value={settings.defaultWeightUnit} onChange={e => onUpdate({ defaultWeightUnit: e.target.value as any })} className={inputStyle}>
                   <option value="Kg">Kg</option>
                   <option value="Ton">Ton</option>
                   <option value="Mound">{isUrdu ? 'من' : 'Mound'}</option>
                </select>
             </div>
          </div>
        </section>

        {/* Display & Navigation Controls Card */}
        <section className="card-premium p-6 sm:p-8 space-y-6">
          <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className="size-10 bg-sky-500 text-white rounded-xl flex items-center justify-center shadow-lg"><Monitor size={20} /></div>
            <h2 className={`text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{isUrdu ? 'ڈسپلے و نیویگیشن' : 'Display'}</h2>
          </div>
          <div className="space-y-4">
             <ToggleRow icon={MonitorOff} label={isUrdu ? "نیچے والا مینو چھپائیں" : "Hide Footer"} active={settings.hideFooter} onToggle={() => onUpdate({ hideFooter: !settings.hideFooter })} isUrdu={isUrdu} />
             <ToggleRow icon={LayoutTemplate} label={isUrdu ? "شارٹ کٹس فعال کریں" : "Custom Footer"} active={settings.quickAccessEnabled} onToggle={() => onUpdate({ quickAccessEnabled: !settings.quickAccessEnabled })} isUrdu={isUrdu} />
             <div>
                <label className={labelStyle}>{isUrdu ? 'ٹارگٹ منافع' : 'Target Revenue Profit'}</label>
                <div className="relative">
                    <input type="number" value={settings.targetProfit} onChange={e => onUpdate({ targetProfit: Number(e.target.value) })} className={`${inputStyle} pr-12`} />
                    <TrendingUp size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400" />
                </div>
             </div>
          </div>
        </section>

        {/* Security & Privacy Card */}
        <section className="card-premium p-6 sm:p-8 space-y-6">
          <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className="size-10 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-black rounded-xl flex items-center justify-center shadow-lg"><ShieldCheck size={20} /></div>
            <h2 className={`text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{isUrdu ? 'سیکیورٹی و پرائیویسی' : 'Security'}</h2>
          </div>
          <div className="space-y-4">
             <ToggleRow icon={EyeOff} label={isUrdu ? 'رازداری موڈ' : 'Privacy Mode'} active={settings.privacyMode} onToggle={() => onUpdate({ privacyMode: !settings.privacyMode })} isUrdu={isUrdu} />
             <ToggleRow icon={Lock} label={isUrdu ? 'صرف دیکھنا (لاک)' : 'Read Only Mode'} active={settings.readOnlyMode} onToggle={() => onUpdate({ readOnlyMode: !settings.readOnlyMode })} isUrdu={isUrdu} />
          </div>
        </section>

        {/* Footer Shortcut Builder (Up to 5) */}
        {settings.quickAccessEnabled && (
          <section className="card-premium p-6 sm:p-8 space-y-6 md:col-span-2 bg-gradient-to-br from-white to-brand-50/10 dark:from-zinc-900 dark:to-zinc-950">
            <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
              <div className="size-10 bg-emerald-500 text-white rounded-xl flex items-center justify-center shadow-lg"><LayoutTemplate size={20} /></div>
              <div className={isUrdu ? 'text-right' : ''}>
                <h2 className={`text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{isUrdu ? 'فوٹر شارٹ کٹ مینیجر' : 'Footer Shortcuts'}</h2>
                <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Select between 0 and 5 navigation icons</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-9 gap-3">
              {navOptions.map(opt => {
                const active = settings.quickAccessItems?.includes(opt.id);
                return (
                    <button 
                        key={opt.id} 
                        onClick={() => toggleQuickAccessItem(opt.id)} 
                        className={`flex flex-col items-center gap-2 p-4 rounded-2xl border transition-all ${active ? 'bg-brand-50 border-brand-500 text-brand-600 dark:bg-brand-900/20' : 'bg-white dark:bg-zinc-900 border-gray-100 dark:border-zinc-800 text-gray-400 hover:border-brand-200 shadow-sm'}`}
                    >
                        <opt.icon size={22} className={active ? 'scale-110' : ''} />
                        <span className="text-[8px] font-black uppercase truncate w-full text-center tracking-tighter">{opt.label}</span>
                    </button>
                );
              })}
            </div>
            {settings.quickAccessItems.length === 5 && (
              <p className="text-[9px] font-bold text-amber-600 flex items-center gap-1 justify-center animate-pulse"><Zap size={10}/> Maximum limit reached</p>
            )}
          </section>
        )}

        {/* Cloud & AI Reports Card */}
        <section className="card-premium p-6 sm:p-8 space-y-6 md:col-span-2">
          <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className="size-10 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-lg"><Cloud size={20} /></div>
            <h2 className={`text-xl font-black ${isUrdu ? 'urdu-font pt-1' : ''}`}>{isUrdu ? 'کلاؤڈ و بیک اپ' : 'Cloud Sync & AI Backup'}</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             <div className="space-y-4">
                <div>
                   <label className={labelStyle}>{isUrdu ? 'بیک اپ ای میل' : 'Backup Email'}</label>
                   <div className="relative group">
                       <input type="email" value={settings.backupEmail || ''} onChange={e => onUpdate({ backupEmail: e.target.value })} className={`${inputStyle} pl-10`} placeholder="user@farm.com" />
                       <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-500" />
                   </div>
                </div>
                <button 
                   onClick={handleEmailBackup}
                   disabled={isSendingEmail}
                   className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-2xl font-black shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all hover:shadow-blue-500/20 disabled:opacity-50"
                >
                   {isSendingEmail ? <Loader2 size={20} className="animate-spin" /> : <RefreshCw size={20} />}
                   <span className={`text-[11px] uppercase tracking-widest ${isUrdu ? 'urdu-font normal-case tracking-normal' : ''}`}>{isUrdu ? 'اے آئی بیک اپ رپورٹ بھیجیں' : 'Send AI Backup'}</span>
                </button>
             </div>
             <div className="bg-blue-50/50 dark:bg-blue-900/10 p-5 rounded-2xl border border-blue-100 dark:border-blue-900/30 flex flex-col justify-center">
                <p className={`text-xs font-bold text-blue-800 dark:text-blue-300 leading-relaxed ${isUrdu ? 'text-right urdu-font' : ''}`}>
                  {isUrdu ? "یہ فیچر آپ کے پورے فارم ڈیٹا کا خلاصہ بنائے گا اور آپ کو ای میل کرے گا۔" : "This feature summarizes your entire farm database and sends a professional report to your email."}
                </p>
             </div>
          </div>
        </section>

        {/* Data Management Card */}
        <section className="card-premium p-6 sm:p-8 space-y-6 md:col-span-2 border-red-500/10">
          <div className={`flex items-center gap-3 border-b dark:border-zinc-800 pb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
            <div className="size-10 bg-red-50 dark:bg-red-900/20 text-red-600 rounded-xl flex items-center justify-center shadow-inner"><Database size={20} /></div>
            <h2 className={`text-xl font-black text-red-600 ${isUrdu ? 'urdu-font pt-1' : ''}`}>{isUrdu ? 'ڈیٹا مینجمنٹ' : 'Data Management'}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
             <button onClick={handleExport} className="py-4 bg-brand-500 text-white rounded-2xl shadow-lg font-black text-xs uppercase active:scale-95 transition-all flex items-center justify-center gap-2 hover:bg-brand-600"><Download size={18}/> {t('export_data')}</button>
             <button onClick={() => fileInputRef.current?.click()} className="py-4 rounded-2xl border-2 border-dashed border-gray-300 dark:border-zinc-700 font-bold text-gray-500 text-xs flex items-center justify-center gap-2 hover:border-brand-500"><Upload size={18}/> {t('import_data')}</button>
             <button onClick={() => window.confirm(t('confirm_clear_data')) && onClear()} className="py-4 bg-red-500 text-white rounded-2xl font-black text-xs uppercase active:scale-95 hover:bg-red-600 shadow-xl shadow-red-500/10">Wipe Database</button>
             <input type="file" ref={fileInputRef} onChange={handleImport} className="hidden" accept=".json" />
          </div>
        </section>

      </div>
    </div>
  );
};

const ToggleRow = ({ icon: Icon, label, active, onToggle, isUrdu }: any) => (
  <div className={`flex items-center justify-between p-4 bg-gray-50 dark:bg-white/5 rounded-2xl border dark:border-white/5 ${isUrdu ? 'flex-row-reverse' : ''}`}>
    <div className={`flex items-center gap-3 ${isUrdu ? 'flex-row-reverse' : ''}`}>
      <Icon size={20} className={active ? "text-brand-500" : "text-gray-400"} />
      <span className={`text-xs font-black uppercase tracking-tight dark:text-white ${isUrdu ? 'urdu-font' : ''}`}>{label}</span>
    </div>
    <button onClick={onToggle} className={`relative w-12 h-7 rounded-full transition-all duration-300 ${active ? 'bg-brand-500' : 'bg-gray-300 dark:bg-zinc-700'}`}>
      <div className={`absolute top-1 size-5 bg-white rounded-full transition-all shadow-md ${active ? (isUrdu ? 'left-1' : 'right-1') : (isUrdu ? 'right-1' : 'left-1')}`} />
    </button>
  </div>
);

export default Settings;