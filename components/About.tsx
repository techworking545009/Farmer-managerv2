
import React from 'react';
import { useTranslation } from '../i18n';
import { Language } from '../types';
import { 
  Info, 
  Heart, 
  Globe, 
  ShieldCheck, 
  Zap, 
  Sparkles, 
  Cpu, 
  Code2, 
  MessageSquare, 
  Database,
  ChevronRight
} from 'lucide-react';

interface Props {
  language: Language;
}

const LOGO_URL = "https://i.ibb.co/Cp6HkGJq/logo.png";

const About: React.FC<Props> = ({ language }) => {
  const { t } = useTranslation(language);
  const isUrdu = language === 'ur' || language === 'ar';

  const features = [
    { icon: Sparkles, title: 'AI Advisor', desc: 'Integrated Gemini AI for crop and finance strategy.' },
    { icon: Globe, title: 'Global Ready', desc: 'Multi-language and multi-currency support.' },
    { icon: ShieldCheck, title: 'Privacy First', desc: 'Client-side processing ensures your data stays yours.' },
    { icon: Zap, title: 'Fast & Fluid', desc: 'Optimized performance with zero-lag interface.' }
  ];

  return (
    <div className="space-y-8 pb-20 max-w-4xl mx-auto overflow-visible">
      {/* Hero Section */}
      <div className="flex flex-col items-center text-center space-y-4 mb-12 animate-reveal">
        <div className="relative group">
          <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full scale-150 animate-pulse-glow" />
          <div className="size-24 sm:size-32 bg-white dark:bg-zinc-900 rounded-[2.5rem] p-4 shadow-2xl relative z-10 animate-float border dark:border-white/5">
            <img src={LOGO_URL} alt="App Logo" className="w-full h-full object-contain" />
          </div>
        </div>
        
        <div className="pt-4">
          <h1 className={`text-4xl sm:text-5xl font-black tracking-tighter text-gray-900 dark:text-white ${isUrdu ? 'urdu-font text-5xl leading-tight' : ''}`}>
            Agri<span className="text-gradient">Expense</span>
          </h1>
          <p className="text-xs font-black uppercase tracking-[0.4em] text-emerald-600 dark:text-emerald-500 mt-2">Premium Farm Command v3.1</p>
        </div>
      </div>

      {/* Main Content Card */}
      <div className="card-premium p-6 sm:p-10 rounded-[2.5rem] animate-reveal stagger-1">
        <div className={`flex items-start gap-6 ${isUrdu ? 'flex-row-reverse text-right' : ''}`}>
          <div className="size-12 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center shrink-0">
            <Info size={24} />
          </div>
          <div className="space-y-4">
            <h2 className={`text-2xl font-black dark:text-white ${isUrdu ? 'urdu-font text-3xl' : ''}`}>{t('nav_about')}</h2>
            <p className={`text-gray-500 dark:text-zinc-400 leading-relaxed text-sm sm:text-base ${isUrdu ? 'urdu-font text-lg leading-loose' : ''}`}>
              {t('about_desc')}
            </p>
          </div>
        </div>
      </div>

      {/* Feature Micro-Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-reveal stagger-2">
        {features.map((f, i) => (
          <div key={i} className="group card-premium p-4 rounded-2xl flex items-center gap-4 transition-all hover:scale-[1.02]">
            <div className="size-10 bg-gray-50 dark:bg-zinc-800 text-emerald-600 rounded-lg flex items-center justify-center shadow-inner group-hover:rotate-6 transition-transform">
              <f.icon size={20} />
            </div>
            <div>
              <h3 className="text-xs font-black dark:text-white uppercase tracking-wider">{f.title}</h3>
              <p className="text-[10px] text-gray-500 dark:text-zinc-500 font-medium mt-0.5">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Tech Stack & Credits */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-reveal stagger-3">
        <div className="card-premium p-6 rounded-[2rem] space-y-4">
           <div className={`flex items-center gap-3 ${isUrdu ? 'flex-row-reverse' : ''}`}>
             <Cpu size={18} className="text-blue-500" />
             <h3 className="text-xs font-black uppercase tracking-[0.2em] text-gray-400">Core Technologies</h3>
           </div>
           <ul className="space-y-2">
             <TechItem icon={MessageSquare} label="Google Gemini 3.0 API" color="text-blue-500" />
             <TechItem icon={Code2} label="React 19 & TypeScript" color="text-emerald-500" />
             <TechItem icon={Database} label="Local-First Storage" color="text-amber-500" />
           </ul>
        </div>

        <div className="card-premium p-6 rounded-[2rem] bg-gradient-to-br from-white to-gray-50 dark:from-zinc-900 dark:to-zinc-950 flex flex-col justify-between group">
           <div className={`flex items-start justify-between ${isUrdu ? 'flex-row-reverse' : ''}`}>
             <div>
               <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-1">{t('developed_by')}</p>
               <h3 className="text-xl font-black dark:text-white group-hover:text-emerald-600 transition-colors">{t('dev_name')}</h3>
             </div>
             <div className="p-3 bg-red-50 dark:bg-red-900/10 text-red-500 rounded-xl animate-pulse">
               <Heart size={20} fill="currentColor" />
             </div>
           </div>
           
           <div className="mt-4 flex flex-wrap gap-2">
              <span className="px-3 py-1 bg-white dark:bg-zinc-800 rounded-lg text-[8px] font-black border dark:border-white/5 shadow-sm uppercase tracking-widest text-gray-500">Full Stack Engineer</span>
              <span className="px-3 py-1 bg-white dark:bg-zinc-800 rounded-lg text-[8px] font-black border dark:border-white/5 shadow-sm uppercase tracking-widest text-gray-500">UI/UX Specialist</span>
           </div>
        </div>
      </div>

      <div className="text-center pt-8 opacity-30 animate-reveal stagger-4">
        <p className="text-[10px] font-black uppercase tracking-[0.5em] text-gray-400">
          Built for the Future of Farming
        </p>
      </div>
    </div>
  );
};

const TechItem = ({ icon: Icon, label, color }: any) => (
  <li className="flex items-center justify-between p-2.5 bg-gray-50/50 dark:bg-white/5 rounded-xl border border-gray-100 dark:border-white/5 group/item hover:bg-white dark:hover:bg-zinc-800 transition-all">
    <div className="flex items-center gap-3">
      <Icon size={14} className={color} />
      <span className="text-[10px] font-bold text-gray-600 dark:text-zinc-400">{label}</span>
    </div>
    <ChevronRight size={12} className="text-gray-300 group-hover/item:translate-x-0.5 transition-transform" />
  </li>
);

export default About;
