import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { Crop, Language, AppState } from '../types';
import { useTranslation } from '../i18n';
import { 
  Plus, Trash2, Edit2, X, Sprout, Calculator, Tag, Ruler, CalendarDays, 
  CheckSquare, Square, Stethoscope, Camera, Loader2, Sparkles, Volume2, Send, Info
} from 'lucide-react';
import DatePicker from './DatePicker';
import { GoogleGenAI } from "@google/genai";

interface Props {
  crops: Crop[];
  readOnlyMode: boolean;
  onAdd: (crop: Crop) => void;
  onUpdate: (crop: Crop) => void;
  onDelete: (id: string) => void;
  language: Language;
  defaultAreaUnit: 'Acre' | 'Hectare';
  state: AppState; // Added state to access inventory for AI context
}

const BASE_UNITS = ['Acre', 'Hectare'];

const CropManager: React.FC<Props> = ({ crops, readOnlyMode, onAdd, onUpdate, onDelete, language, defaultAreaUnit, state }) => {
  const { t } = useTranslation(language);
  const location = useLocation();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Health Check States
  const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);
  const [analyzingCrop, setAnalyzingCrop] = useState<Crop | null>(null);
  const [diagnosisImage, setDiagnosisImage] = useState<{ data: string; mimeType: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const [areaExpr, setAreaExpr] = useState('');
  const [calculatedArea, setCalculatedArea] = useState<number | null>(null);
  const [isCustomUnitMode, setIsCustomUnitMode] = useState(false);
  const [customUnit, setCustomUnit] = useState('');

  const [formData, setFormData] = useState<Partial<Crop>>({
    name: '',
    startDate: '',
    harvestDate: '',
    area: 0,
    areaUnit: defaultAreaUnit,
    notes: ''
  });

  const isUrdu = ['ur', 'ar'].includes(language);

  useEffect(() => {
    if (location.state?.openAdd && !readOnlyMode) {
      setIsModalOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location.state, readOnlyMode]);

  useEffect(() => {
    const trimmed = areaExpr.trim();
    if (!trimmed) {
      setCalculatedArea(null);
      return;
    }
    try {
      const sanitized = trimmed.replace(/[^0-9+\-*/(). ]/g, '');
      if (!sanitized || /^[+\-*/.]/.test(sanitized) || /[+\-*/.]$/.test(sanitized) || /[+\-*/.]{2,}/.test(sanitized)) {
        setCalculatedArea(null);
        return;
      }
      const result = new Function(`"use strict"; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result) && isFinite(result)) {
        setCalculatedArea(Math.round(result * 1000) / 1000);
      } else {
        setCalculatedArea(null);
      }
    } catch {
      setCalculatedArea(null);
    }
  }, [areaExpr]);

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const selectAll = () => {
    if (selectedIds.size === crops.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(crops.map(c => c.id)));
  };

  const handleBulkDelete = () => {
    if (readOnlyMode) return;
    if (window.confirm(t('confirm_delete_bulk', { count: selectedIds.size }))) {
      selectedIds.forEach(id => onDelete(id));
      setSelectedIds(new Set());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnlyMode) return;
    if (calculatedArea === null || calculatedArea < 0) {
      alert(t('invalidCalculation'));
      return;
    }

    const finalUnit = isCustomUnitMode ? customUnit.trim() : formData.areaUnit;
    const cropData: Crop = {
      id: editingCrop?.id || Date.now().toString(),
      name: formData.name!,
      startDate: formData.startDate!,
      harvestDate: formData.harvestDate!,
      area: calculatedArea,
      originalAreaExpression: areaExpr,
      areaUnit: finalUnit || 'Unit',
      notes: formData.notes
    };

    if (editingCrop) onUpdate(cropData);
    else onAdd(cropData);
    closeModal();
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingCrop(null);
    setAreaExpr('');
    setCalculatedArea(null);
    setCustomUnit('');
    setIsCustomUnitMode(false);
    setFormData({ name: '', startDate: '', harvestDate: '', area: 0, areaUnit: defaultAreaUnit, notes: '' });
  };

  const openEdit = (crop: Crop) => {
    if (readOnlyMode) return;
    setEditingCrop(crop);
    setFormData(crop);
    setAreaExpr(crop.originalAreaExpression || crop.area.toString());
    const isCustom = !BASE_UNITS.includes(crop.areaUnit);
    setIsCustomUnitMode(isCustom);
    setCustomUnit(isCustom ? crop.areaUnit : '');
    setIsModalOpen(true);
  };

  // AI Health Check Logic
  const openAnalysis = (crop: Crop) => {
    setAnalyzingCrop(crop);
    setIsAnalysisModalOpen(true);
    setAnalysisResult(null);
    setDiagnosisImage(null);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDiagnosisImage({
          data: (reader.result as string).split(',')[1],
          mimeType: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const performAnalysis = async () => {
    if (!diagnosisImage || !analyzingCrop || isAnalyzing) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const inventory = state.products.map(p => ({
        name: p.name,
        type: p.type,
        details: p.aiResearch
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents: {
          parts: [
            { inlineData: { data: diagnosisImage.data, mimeType: diagnosisImage.mimeType } },
            { text: `
              Diagnose this ${analyzingCrop.name} crop. 
              1. Identify issues (diseases, deficiencies, pests).
              2. User inventory: ${JSON.stringify(inventory)}.
              3. If a match is found in inventory, recommend it with application steps.
              4. If not, recommend what to buy locally in ${state.settings.country || 'Pakistan'}.
              Respond in ${isUrdu ? 'Urdu' : 'English'}. Keep it point-wise and very professional.
            `}
          ]
        },
        config: { tools: [{ googleSearch: {} }] }
      });

      setAnalysisResult(response.text || "Could not analyze the image.");
    } catch (err) {
      setAnalysisResult("An error occurred during AI analysis.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const speakResult = (text: string) => {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = isUrdu ? 'ur-PK' : 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-reveal">
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
        <div className={isUrdu ? 'text-right' : ''}>
          <h1 className={`text-3xl font-black tracking-tight ${isUrdu ? 'urdu-font text-4xl pt-2' : ''}`}>
            {t('nav_add_crop')}
          </h1>
          <p className="text-gray-500 text-sm">{isUrdu ? 'اپنی فصلوں کی تفصیلات یہاں محفوظ کریں' : 'Track your active farming projects.'}</p>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          {!readOnlyMode && selectedIds.size > 0 && (
            <button 
              onClick={handleBulkDelete}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-rose-500 text-white px-6 py-4 rounded-full shadow-lg active:scale-95 transition-all font-black text-xs uppercase tracking-widest"
            >
              <Trash2 size={20} />
              {t('delete_selected')} ({selectedIds.size})
            </button>
          )}
          {!readOnlyMode && (
            <button 
              onClick={() => setIsModalOpen(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-brand-500 text-white px-6 py-4 rounded-full shadow-lg active:scale-95 transition-all hover:bg-brand-600 font-black text-xs uppercase tracking-widest"
            >
              <Plus size={20} />
              {t('add_crop_title')}
            </button>
          )}
        </div>
      </div>

      {crops.length > 0 && (
        <div className={`flex items-center gap-2 mb-2 no-print ${isUrdu ? 'flex-row-reverse' : ''}`}>
          <button onClick={selectAll} className="text-xs font-bold text-brand-600 flex items-center gap-1.5 hover:bg-brand-50 px-3 py-1.5 rounded-lg transition-all">
            {selectedIds.size === crops.length ? <CheckSquare size={16} /> : <Square size={16} />}
            {t('select_all')}
          </button>
          {selectedIds.size > 0 && (
            <span className="text-[10px] font-black uppercase text-gray-400 tracking-widest">
              {t('items_selected', { count: selectedIds.size })}
            </span>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {crops.length === 0 ? (
          <div className="col-span-full py-20 text-center card-premium border-2 border-dashed border-black/5 dark:border-white/5">
            <Sprout size={48} className="mx-auto text-gray-200 mb-4" />
            <p className="text-gray-400 font-bold">{t('no_crops')}</p>
          </div>
        ) : crops.slice().reverse().map((crop) => (
          <div 
            key={crop.id} 
            onClick={() => toggleSelect(crop.id)}
            className={`card-premium p-6 group transition-all cursor-pointer relative ${selectedIds.has(crop.id) ? 'ring-2 ring-brand-500 bg-brand-50/10' : ''}`}
          >
            <div className={`absolute top-4 ${isUrdu ? 'left-4' : 'right-4'} no-print`}>
              {selectedIds.has(crop.id) ? <CheckSquare size={18} className="text-brand-600" /> : <Square size={18} className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity" />}
            </div>
            <div className="flex justify-between items-start mb-6">
              <div className="flex items-center gap-4">
                <div className="size-12 bg-brand-50 dark:bg-brand-900/20 text-brand-600 rounded-2xl flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform">
                  <Sprout size={24} />
                </div>
                <div className={isUrdu ? 'text-right' : ''}>
                  <h3 className={`text-lg font-black truncate-text max-w-[180px] ${isUrdu ? 'urdu-font text-xl pt-1' : ''}`}>{crop.name || '...'}</h3>
                  <div className="flex items-center gap-1.5 text-[10px] font-black text-gray-400 uppercase tracking-wider">
                    <Ruler size={12} />
                    <span>{crop.area} {BASE_UNITS.includes(crop.areaUnit) ? t(crop.areaUnit.toLowerCase()) : crop.areaUnit}</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={(e) => { e.stopPropagation(); openAnalysis(crop); }}
                className="p-2.5 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 rounded-xl hover:scale-110 transition-all shadow-sm no-print"
                title="AI Health Check"
              >
                <Stethoscope size={20} />
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-2 pt-4 border-t dark:border-white/5">
              <div className="space-y-1">
                <p className="text-[8px] font-black text-gray-400 uppercase tracking-[0.2em]">{t('start_date')}</p>
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 dark:text-gray-400">
                  <CalendarDays size={14} />
                  <span>{crop.startDate}</span>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[8px] font-black text-gray-400 uppercase tracking-[0.2em]">{t('harvest_date')}</p>
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-600 dark:text-gray-400">
                  <CalendarDays size={14} />
                  <span>{crop.harvestDate}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-1 mt-4 pt-4 border-t dark:border-white/5 no-print" onClick={e => e.stopPropagation()}>
               {!readOnlyMode && (
                <>
                  <button onClick={() => openEdit(crop)} className="p-2.5 text-blue-500 hover:bg-blue-50 rounded-full transition-colors"><Edit2 size={16}/></button>
                  <button onClick={() => window.confirm(t('confirm_delete')) && onDelete(crop.id)} className="p-2.5 text-rose-500 hover:bg-rose-50 rounded-full transition-colors"><Trash2 size={16}/></button>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Analysis Modal */}
      {isAnalysisModalOpen && analyzingCrop && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in no-print">
          <div className="bg-white dark:bg-zinc-900 rounded-[3rem] w-full max-w-xl p-8 shadow-2xl border dark:border-zinc-800 animate-slide-up max-h-[90vh] overflow-y-auto">
            <div className={`flex justify-between items-center mb-8 ${isUrdu ? 'flex-row-reverse' : ''}`}>
              <div>
                <h2 className={`text-2xl font-black ${isUrdu ? 'urdu-font text-3xl' : ''}`}>{analyzingCrop.name} <span className="text-indigo-600">AI Diagnostic</span></h2>
                <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mt-1">Vision-powered health check</p>
              </div>
              <button onClick={() => setIsAnalysisModalOpen(false)} className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition-all"><X size={24}/></button>
            </div>

            <div className="space-y-6">
              {!analysisResult ? (
                <div className="space-y-6">
                  <div 
                    onClick={() => imageInputRef.current?.click()}
                    className={`h-64 rounded-[2.5rem] border-4 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center relative overflow-hidden ${diagnosisImage ? 'border-brand-500 bg-brand-50/5' : 'border-gray-100 dark:border-zinc-800 bg-gray-50/50 dark:bg-zinc-800/20 hover:border-indigo-400'}`}
                  >
                    {diagnosisImage ? (
                      <img src={`data:${diagnosisImage.mimeType};base64,${diagnosisImage.data}`} alt="Preview" className="w-full h-full object-cover" />
                    ) : (
                      <>
                        <div className="size-16 bg-white dark:bg-zinc-800 rounded-2xl flex items-center justify-center shadow-lg text-indigo-600 mb-4"><Camera size={32} /></div>
                        <p className={`text-sm font-black uppercase tracking-widest text-gray-400 ${isUrdu ? 'urdu-font' : ''}`}>{isUrdu ? 'تصویر اپ لوڈ کریں' : 'Upload Crop Image'}</p>
                      </>
                    )}
                    <input type="file" ref={imageInputRef} onChange={handleImageSelect} accept="image/*" className="hidden" />
                  </div>

                  <button 
                    onClick={performAnalysis}
                    disabled={!diagnosisImage || isAnalyzing}
                    className="w-full py-5 bg-indigo-600 text-white rounded-full font-black text-lg shadow-xl shadow-indigo-900/20 active:scale-95 disabled:opacity-50 transition-all flex items-center justify-center gap-3"
                  >
                    {isAnalyzing ? <Loader2 size={24} className="animate-spin" /> : <Sparkles size={24} />}
                    {isUrdu ? 'تجزیہ شروع کریں' : 'Run AI Analysis'}
                  </button>
                </div>
              ) : (
                <div className="animate-reveal space-y-6">
                  <div className="relative rounded-[2.5rem] overflow-hidden border-2 border-indigo-100 dark:border-zinc-800 shadow-lg h-48">
                    <img src={`data:${diagnosisImage?.mimeType};base64,${diagnosisImage?.data}`} alt="Selected crop" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                       <p className="text-white font-black text-lg truncate">{analyzingCrop.name} Specimen</p>
                    </div>
                  </div>

                  <div className="p-6 bg-indigo-50/50 dark:bg-zinc-950/50 rounded-[2rem] border border-indigo-100 dark:border-zinc-800 relative">
                    <div className={`flex justify-between items-start mb-4 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                      <div className={`flex items-center gap-2 text-indigo-600 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                        <Sparkles size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Diagnostic Report</span>
                      </div>
                      <button 
                        onClick={() => speakResult(analysisResult)}
                        className="p-2 rounded-xl bg-indigo-100 dark:bg-zinc-800 text-indigo-600 hover:bg-indigo-200 transition-all"
                      >
                        <Volume2 size={20} />
                      </button>
                    </div>
                    <div className={`text-sm font-medium leading-relaxed whitespace-pre-wrap dark:text-zinc-200 ${isUrdu ? 'urdu-font text-right text-lg' : ''}`}>
                      {analysisResult}
                    </div>
                  </div>

                  <button 
                    onClick={() => setAnalysisResult(null)}
                    className="w-full py-4 text-gray-400 font-black uppercase tracking-widest text-xs hover:text-indigo-600 transition-colors"
                  >
                    {isUrdu ? 'دوبارہ تصویر لیں' : 'Analyze Another Photo'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {isModalOpen && !readOnlyMode && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in no-print">
          <div className="bg-white dark:bg-zinc-900 rounded-[2.5rem] w-full max-w-md p-8 shadow-2xl border dark:border-zinc-800 animate-slide-up max-h-[95vh] overflow-y-auto">
            <div className={`flex justify-between items-center mb-8 ${isUrdu ? 'flex-row-reverse' : ''}`}>
              <h2 className={`text-2xl font-black ${isUrdu ? 'urdu-font text-3xl pt-2' : ''}`}>{editingCrop ? t('edit_crop') : t('add_crop_title')}</h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-full transition-colors"><X size={24}/></button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'urdu-font text-xs text-right' : ''}`}>{t('crop_name')}</label>
                <input required type="text" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} className={`w-full px-4 py-3.5 rounded-2xl border dark:bg-zinc-800 dark:border-zinc-700 font-bold outline-none focus:ring-2 focus:ring-brand-500 shadow-inner ${isUrdu ? 'text-right' : ''}`} placeholder="e.g. Wheat Season" />
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <DatePicker label={t('start_date')} value={formData.startDate || ''} onChange={val => setFormData({ ...formData, startDate: val })} language={language} required />
                <DatePicker label={t('harvest_date')} value={formData.harvestDate || ''} onChange={val => setFormData({ ...formData, harvestDate: val })} language={language} required />
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'urdu-font text-xs text-right' : ''}`}>{t('field_area')}</label>
                  <div className={`grid grid-cols-2 gap-2 ${isUrdu ? 'flex-row-reverse' : ''}`}>
                    <div className="relative">
                      <input required type="text" value={areaExpr} onChange={e => setAreaExpr(e.target.value)} placeholder="0.0" className={`w-full px-4 py-3.5 ${isUrdu ? 'pr-10 text-right' : 'pl-10'} rounded-2xl border dark:bg-zinc-800 font-bold outline-none focus:ring-2 focus:ring-brand-500 shadow-inner`} />
                      <Calculator size={16} className={`absolute ${isUrdu ? 'right-3.5' : 'left-3.5'} top-1/2 -translate-y-1/2 text-gray-400`} />
                    </div>
                    <select value={isCustomUnitMode ? 'Custom' : formData.areaUnit} onChange={e => e.target.value === 'Custom' ? setIsCustomUnitMode(true) : (setIsCustomUnitMode(false), setFormData({ ...formData, areaUnit: e.target.value }))} className={`px-4 py-3.5 rounded-2xl border dark:bg-zinc-800 font-bold outline-none bg-white dark:bg-zinc-900 ${isUrdu ? 'text-right' : ''}`}>
                      <option value="Acre">{t('acre')}</option>
                      <option value="Hectare">{t('hectare')}</option>
                      <option value="Custom">{t('cat_custom')}</option>
                    </select>
                  </div>
                </div>

                {isCustomUnitMode && (
                  <div className="space-y-2 animate-reveal">
                    <label className={`block text-[10px] font-black uppercase text-gray-400 tracking-widest ${isUrdu ? 'urdu-font text-xs text-right' : ''}`}>{t('custom_area_label')}</label>
                    <input required type="text" value={customUnit} onChange={e => setCustomUnit(e.target.value)} placeholder="Unit name..." className={`w-full px-4 py-3.5 rounded-2xl border dark:bg-zinc-800 font-bold outline-none ${isUrdu ? 'text-right' : ''}`} />
                  </div>
                )}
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

export default CropManager;