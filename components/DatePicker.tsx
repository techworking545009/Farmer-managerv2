
import React, { useState, useRef, useEffect } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, CalendarDays } from 'lucide-react';
import { Language } from '../types';
import { useTranslation } from '../i18n';

interface Props {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  language: Language;
  min?: string;
  max?: string;
  required?: boolean;
}

type ViewMode = 'days' | 'months' | 'years';

const DatePicker: React.FC<Props> = ({ value, onChange, label, language, min, max, required }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('days');
  const { t } = useTranslation(language);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const selectedDate = value ? new Date(value) : new Date();
  const [viewDate, setViewDate] = useState(new Date(selectedDate));

  const [yearPageStart, setYearPageStart] = useState(Math.floor(viewDate.getFullYear() / 12) * 12);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setViewMode('days');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

  const formatDate = (date: Date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  };

  const handleDateSelect = (day: number) => {
    const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    onChange(formatDate(newDate));
    setIsOpen(false);
  };

  const changeMonth = (offset: number) => {
    setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + offset, 1));
  };

  const selectMonth = (m: number) => {
    setViewDate(new Date(viewDate.getFullYear(), m, 1));
    setViewMode('days');
  };

  const selectYear = (y: number) => {
    setViewDate(new Date(y, viewDate.getMonth(), 1));
    setViewMode('months');
  };

  const isSelected = (day: number) => {
    if (!value) return false;
    const d = new Date(value);
    return d.getDate() === day && d.getMonth() === viewDate.getMonth() && d.getFullYear() === viewDate.getFullYear();
  };

  const isUrdu = language === 'ur';
  const monthNames = t('months');
  const dayNames = t('days');

  const daysCount = daysInMonth(viewDate.getFullYear(), viewDate.getMonth());
  const startDay = firstDayOfMonth(viewDate.getFullYear(), viewDate.getMonth());
  const days = Array.from({ length: daysCount }, (_, i) => i + 1);
  const padding = Array.from({ length: startDay }, (_, i) => i);

  const years = Array.from({ length: 12 }, (_, i) => yearPageStart + i);

  return (
    <div className="relative" ref={containerRef}>
      {label && (
        <label className={`block text-xs font-bold uppercase text-gray-400 dark:text-zinc-500 mb-1.5 ${isUrdu ? 'urdu-font' : ''}`}>
          {label} {required && <span className="text-red-500 ml-0.5">*</span>}
        </label>
      )}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 bg-white dark:bg-zinc-800 border border-gray-200 dark:border-zinc-700 rounded-xl focus:ring-2 focus:ring-green-500 outline-none text-left transition-all hover:border-green-400 group"
      >
        <span className="text-gray-700 dark:text-zinc-200 font-medium">{value || 'Select Date'}</span>
        <CalendarIcon size={18} className="text-gray-400 dark:text-zinc-500 group-hover:text-green-500 transition-colors" />
      </button>

      {isOpen && (
        <div className={`absolute z-[100] mt-2 p-5 bg-white dark:bg-zinc-900 border border-gray-100 dark:border-zinc-700 rounded-2xl shadow-2xl w-[300px] animate-in fade-in slide-in-from-top-2 duration-200 ${isUrdu ? 'right-0' : 'left-0'}`}>
          
          <div className="flex items-center justify-between mb-4">
            <button 
              type="button" 
              onClick={() => {
                if (viewMode === 'days') changeMonth(-1);
                else if (viewMode === 'years') setYearPageStart(yearPageStart - 12);
              }} 
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              {isUrdu ? <ChevronRight size={18} className="dark:text-zinc-400" /> : <ChevronLeft size={18} className="dark:text-zinc-400" />}
            </button>

            <div className="flex items-center gap-1">
              <button 
                type="button"
                onClick={() => setViewMode(viewMode === 'months' ? 'days' : 'months')}
                className={`font-black text-gray-800 dark:text-zinc-100 hover:text-green-600 dark:hover:text-green-400 transition-colors ${isUrdu ? 'urdu-font' : ''}`}
              >
                {monthNames[viewDate.getMonth()]}
              </button>
              <button 
                type="button"
                onClick={() => {
                  setViewMode(viewMode === 'years' ? 'days' : 'years');
                  setYearPageStart(Math.floor(viewDate.getFullYear() / 12) * 12);
                }}
                className={`font-black text-gray-800 dark:text-zinc-100 hover:text-green-600 dark:hover:text-green-400 transition-colors ${isUrdu ? 'urdu-font' : ''}`}
              >
                {viewDate.getFullYear()}
              </button>
            </div>

            <button 
              type="button" 
              onClick={() => {
                if (viewMode === 'days') changeMonth(1);
                else if (viewMode === 'years') setYearPageStart(yearPageStart + 12);
              }} 
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-zinc-800 rounded-lg transition-colors"
            >
              {isUrdu ? <ChevronLeft size={18} className="dark:text-zinc-400" /> : <ChevronRight size={18} className="dark:text-zinc-400" />}
            </button>
          </div>

          {viewMode === 'days' && (
            <>
              <div className="grid grid-cols-7 gap-1 mb-2">
                {dayNames.map((day: string) => (
                  <div key={day} className={`text-center text-[10px] font-black text-gray-300 dark:text-zinc-600 uppercase ${isUrdu ? 'urdu-font' : ''}`}>
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1">
                {padding.map(i => <div key={`pad-${i}`} />)}
                {days.map(day => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleDateSelect(day)}
                    className={`h-8 w-8 flex items-center justify-center rounded-xl text-sm transition-all ${
                      isSelected(day)
                        ? 'bg-[#2E7D32] dark:bg-green-600 text-white font-bold shadow-lg shadow-green-900/20'
                        : 'text-gray-600 dark:text-zinc-300 hover:bg-green-50 dark:hover:bg-green-900/40 hover:text-[#2E7D32] dark:hover:text-green-400'
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </>
          )}

          {viewMode === 'months' && (
            <div className="grid grid-cols-3 gap-2">
              {monthNames.map((m: string, i: number) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => selectMonth(i)}
                  className={`py-3 text-xs font-bold rounded-xl transition-all ${
                    viewDate.getMonth() === i
                      ? 'bg-[#2E7D32] dark:bg-green-600 text-white'
                      : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800'
                  } ${isUrdu ? 'urdu-font text-sm' : ''}`}
                >
                  {m.substring(0, 3)}
                </button>
              ))}
            </div>
          )}

          {viewMode === 'years' && (
            <div className="grid grid-cols-3 gap-2">
              {years.map(y => (
                <button
                  key={y}
                  type="button"
                  onClick={() => selectYear(y)}
                  className={`py-3 text-xs font-bold rounded-xl transition-all ${
                    viewDate.getFullYear() === y
                      ? 'bg-[#2E7D32] dark:bg-green-600 text-white'
                      : 'text-gray-600 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          )}

          <div className="mt-5 pt-4 border-t dark:border-zinc-800 flex gap-2">
            <button
              type="button"
              onClick={() => {
                const today = new Date();
                onChange(formatDate(today));
                setViewDate(today);
                setIsOpen(false);
              }}
              className={`flex-1 text-[10px] font-black uppercase tracking-widest py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors ${isUrdu ? 'urdu-font normal-case tracking-normal' : ''}`}
            >
              {t('today')}
            </button>
            <button
              type="button"
              onClick={() => {
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                onChange(formatDate(yesterday));
                setViewDate(yesterday);
                setIsOpen(false);
              }}
              className={`flex-1 text-[10px] font-black uppercase tracking-widest py-2 rounded-xl bg-gray-50 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400 hover:bg-gray-100 dark:hover:bg-zinc-700 transition-colors ${isUrdu ? 'urdu-font normal-case tracking-normal' : ''}`}
            >
              {t('yesterday')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DatePicker;
