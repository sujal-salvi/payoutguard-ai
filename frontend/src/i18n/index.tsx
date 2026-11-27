import React, { createContext, useContext, useState, useEffect } from 'react';
import en from './en.json';
import hi from './hi.json';
import mr from './mr.json';

export type SupportedLang = 'en' | 'hi' | 'mr';

const translations: Record<SupportedLang, Record<string, string>> = { en, hi, mr };

interface LangContextType {
  lang: SupportedLang;
  setLang: (lang: SupportedLang) => void;
}

const LangContext = createContext<LangContextType>({
  lang: 'en',
  setLang: () => {},
});

export const LangProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<SupportedLang>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('app_lang');
      if (saved === 'en' || saved === 'hi' || saved === 'mr') {
        return saved;
      }
    }
    return 'en';
  });

  const setLang = (newLang: SupportedLang) => {
    setLangState(newLang);
    if (typeof window !== 'undefined') {
      localStorage.setItem('app_lang', newLang);
      document.documentElement.lang = newLang;
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  return (
    <LangContext.Provider value={{ lang, setLang }}>
      {children}
    </LangContext.Provider>
  );
};

export const useLang = () => useContext(LangContext);

export type TranslateFunction = ((key: string, fallback?: string) => string) & {
  t: (key: string, fallback?: string) => string;
  lang: SupportedLang;
  setLang: (lang: SupportedLang) => void;
};

export const useT = (): TranslateFunction => {
  const { lang, setLang } = useLang();
  const dict = translations[lang] || translations.en;
  const t = (key: string, fallback?: string): string => {
    return dict[key] ?? fallback ?? key;
  };
  const fn: any = (key: string, fallback?: string) => t(key, fallback);
  fn.t = t;
  fn.lang = lang;
  fn.setLang = setLang;
  return fn as TranslateFunction;
};

export const LangToggle: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { lang, setLang } = useLang();
  const languages: { code: SupportedLang; label: string; title: string }[] = [
    { code: 'en', label: 'EN', title: 'English' },
    { code: 'hi', label: 'हिन्दी', title: 'Hindi (हिंदी)' },
    { code: 'mr', label: 'मराठी', title: 'Marathi (मराठी)' },
  ];

  return (
    <div
      className={`inline-flex items-center rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 text-xs font-semibold shadow-2xs ${className}`}
      title="Choose Language / भाषा चुनें / भाषा निवडा"
    >
      {languages.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          title={l.title}
          className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
            lang === l.code
              ? 'bg-white text-slate-900 font-bold shadow-xs border border-slate-200/60'
              : 'text-slate-500 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
};
