import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Bot, User, Loader2, Sparkles, Mic, Square, Volume2, ExternalLink, Camera, Image as ImageIcon, Trash2, Play, Pause } from 'lucide-react';
import { GoogleGenAI, Modality } from "@google/genai";
import { AppState, Language } from '../types';
import { useTranslation } from '../i18n';

interface Message {
  role: 'user' | 'model';
  text: string;
  isAudio?: boolean;
  hasImage?: boolean;
  groundingChunks?: any[];
  audioPlaying?: boolean;
  audioLoading?: boolean;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  state: AppState;
  language: Language;
}

const ChatBot: React.FC<Props> = ({ isOpen, onClose, state, language }) => {
  const { t } = useTranslation(language);
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: t('chat_welcome') }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  
  const [selectedImage, setSelectedImage] = useState<{ data: string, mimeType: string } | null>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  
  const isUrdu = language === 'ur';

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => setRecordingDuration(prev => prev + 1), 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      setRecordingDuration(0);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [isRecording]);

  const decodeBase64 = (base64: string) => {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  };

  const decodeAudioData = async (data: Uint8Array, ctx: AudioContext) => {
    const dataInt16 = new Int16Array(data.buffer);
    const buffer = ctx.createBuffer(1, dataInt16.length, 24000);
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < dataInt16.length; i++) {
      channelData[i] = dataInt16[i] / 32768.0;
    }
    return buffer;
  };

  const playRealisticVoice = async (text: string, index: number) => {
    if (!text || messages[index].audioLoading) return;
    
    setMessages(prev => prev.map((m, i) => i === index ? { ...m, audioLoading: true } : m));

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const cleanText = text.replace(/[*#_\[\]()]/g, '').trim();

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text: `Read this Urdu text clearly: ${cleanText}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
          }
        }
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
        }
        const ctx = audioContextRef.current;
        const audioBuffer = await decodeAudioData(decodeBase64(base64Audio), ctx);
        const source = ctx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(ctx.destination);
        
        setMessages(prev => prev.map((m, i) => i === index ? { ...m, audioLoading: false, audioPlaying: true } : m));
        source.onended = () => {
          setMessages(prev => prev.map((m, i) => i === index ? { ...m, audioPlaying: false } : m));
        };
        source.start();
      }
    } catch (e) {
      console.error("TTS Error:", e);
      setMessages(prev => prev.map((m, i) => i === index ? { ...m, audioLoading: false } : m));
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage({
          data: (reader.result as string).split(',')[1],
          mimeType: file.type
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSend = async (textOverride?: string, audioBase64?: string, audioMimeType?: string) => {
    const messageText = textOverride || input.trim();
    if (!messageText && !audioBase64 && !selectedImage || isLoading) return;

    const currentImage = selectedImage;
    if (!audioBase64) {
        setInput('');
        setSelectedImage(null);
    }
    
    setMessages(prev => [...prev, { role: 'user', text: messageText || "Analyzing image...", isAudio: !!audioBase64, hasImage: !!currentImage }]);
    setIsLoading(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const targetLangName = language === 'ur' ? 'Urdu' : 'English';

      const systemInstruction = `
        You are AgriAdvisor PRO. 
        MANDATORY RULES:
        1. Always respond in Urdu by default.
        2. DO NOT use ANY special characters, emojis, or icons (e.g., no 📝, 👥, 🌾).
        3. For every problem or question, use this structure:
           - Heading: (Problem Name)
           - Brief Explanation: (Concise explanation)
           - Heading: (Solution / حل)
           - Brief Explanation: (Actionable steps)
           - Heading: (Reason / وجہ)
           - Brief Explanation: (Scientific cause)
        4. Focus on ${state.settings.country || 'Pakistan'}.
      `;

      const contents: any[] = [];
      const parts: any[] = [];
      if (audioBase64) parts.push({ inlineData: { data: audioBase64, mimeType: audioMimeType || 'audio/webm' } });
      if (currentImage) parts.push({ inlineData: { data: currentImage.data, mimeType: currentImage.mimeType } });
      if (messageText) parts.push({ text: messageText });
      
      contents.push({ role: 'user', parts });

      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-preview',
        contents,
        config: { systemInstruction, tools: [{ googleSearch: {} }] }
      });

      const botText = response.text || "جواب موصول نہیں ہوا۔";
      setMessages(prev => [...prev, { role: 'model', text: botText, groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [] }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "سروس کے ساتھ مسئلہ ہے۔" }]);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110]" onClick={onClose} />
      <div className={`fixed top-0 bottom-0 w-full sm:w-[500px] bg-white dark:bg-zinc-900 shadow-2xl z-[120] flex flex-col transition-transform duration-500 transform ${isUrdu ? 'left-0' : 'right-0'} ${isOpen ? 'translate-x-0' : (isUrdu ? '-translate-x-full' : 'translate-x-full')} rounded-l-[2rem]`}>
        <div className="p-6 bg-gradient-to-br from-green-600 to-emerald-700 text-white flex items-center justify-between shadow-xl">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/20 backdrop-blur-md rounded-2xl"><Sparkles size={24} /></div>
            <h2 className={`font-black text-xl ${isUrdu ? 'urdu-font' : ''}`}>{t('chat_title')}</h2>
          </div>
          <button onClick={onClose} className="p-2.5 hover:bg-white/10 rounded-full border border-white/10"><X size={24} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-gray-50 dark:bg-zinc-950 scrollbar-hide">
          {messages.map((m, i) => (
            <div key={i} className={`flex items-start gap-4 ${m.role === 'user' ? (isUrdu ? 'flex-row' : 'flex-row-reverse') : (isUrdu ? 'flex-row-reverse' : 'flex-row')}`}>
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shadow-lg border-2 ${m.role === 'model' ? 'bg-green-600 border-green-500 text-white' : 'bg-white dark:bg-zinc-800 border-gray-100 text-gray-700'}`}>
                {m.role === 'model' ? <Bot size={20} /> : <User size={20} />}
              </div>
              <div className={`group relative max-w-[85%] space-y-3 px-5 py-4 rounded-3xl text-sm ${m.role === 'model' ? 'bg-white dark:bg-zinc-900 text-gray-800 dark:text-zinc-100 rounded-tl-none border dark:border-zinc-800' : 'bg-gradient-to-br from-green-600 to-emerald-600 text-white rounded-tr-none'} ${isUrdu ? 'urdu-font text-right' : ''}`}>
                <div className="whitespace-pre-wrap">{m.text}</div>
                {m.role === 'model' && (
                  <button onClick={() => playRealisticVoice(m.text, i)} className="absolute -bottom-4 right-2 p-1.5 bg-white dark:bg-zinc-800 rounded-lg border dark:border-zinc-700 opacity-0 group-hover:opacity-100 transition-all shadow-sm text-green-600">
                    {m.audioLoading ? <Loader2 size={12} className="animate-spin" /> : (m.audioPlaying ? <Pause size={12} /> : <Volume2 size={12} />)}
                  </button>
                )}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-6 bg-white dark:bg-zinc-900 border-t pb-safe relative">
          <div className={`flex items-center gap-3 ${isUrdu ? 'flex-row-reverse' : 'flex-row'}`}>
            <button onClick={() => imageInputRef.current?.click()} className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-zinc-800 text-gray-500 flex items-center justify-center"><Camera size={20} /><input type="file" ref={imageInputRef} onChange={handleImageSelect} accept="image/*" className="hidden" /></button>
            <div className={`flex-1 flex items-center gap-2 bg-gray-50 dark:bg-zinc-950 p-1 rounded-xl border ${isUrdu ? 'flex-row-reverse' : ''}`}>
              <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder={isUrdu ? 'سوال پوچھیں...' : 'Ask question...'} className={`flex-1 bg-transparent px-4 py-2.5 text-sm outline-none text-gray-700 dark:text-zinc-100 ${isUrdu ? 'urdu-font text-right' : ''}`} />
              <button onClick={() => handleSend()} className="w-10 h-10 bg-emerald-600 text-white rounded-lg flex items-center justify-center"><Send size={18} /></button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ChatBot;