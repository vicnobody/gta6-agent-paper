import React, { createContext, useContext, useEffect, useState } from 'react';

export type Lang = 'zh' | 'en';
export type Theme = 'light' | 'dark';

interface AppContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  theme: Theme;
  toggleTheme: () => void;
  t: (zh: string, en: string) => string;
}

const AppContext = createContext<AppContextValue>({
  lang: 'zh',
  setLang: () => {},
  theme: 'light',
  toggleTheme: () => {},
  t: (zh) => zh,
});

function detectInitialLang(): Lang {
  if (typeof window === 'undefined') return 'zh';
  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang');
  if (queryLang === 'en' || queryLang === 'zh') return queryLang;
  if (queryLang === 'kr' || queryLang === 'ko' || queryLang === 'jp' || queryLang === 'ja') return 'en';
  try {
    const saved = localStorage.getItem('gta6-paper-lang');
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // ignore storage errors
  }
  return 'zh';
}

function detectInitialTheme(defaultTheme: Theme, storageKey: string): Theme {
  if (typeof window === 'undefined') return defaultTheme;
  try {
    const saved = localStorage.getItem(storageKey);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return defaultTheme;
}

export const AppProvider: React.FC<{
  children: React.ReactNode;
  defaultTheme?: Theme;
  themeStorageKey?: string;
  syncUrl?: boolean;
}> = ({ children, defaultTheme = 'light', themeStorageKey = 'gta6-paper-theme', syncUrl = true }) => {
  const [lang, setLangState] = useState<Lang>(detectInitialLang);
  const [theme, setTheme] = useState<Theme>(() => detectInitialTheme(defaultTheme, themeStorageKey));

  const setLang = (next: Lang) => {
    setLangState(next);
    if (syncUrl) {
      try {
        localStorage.setItem('gta6-paper-lang', next);
        const url = new URL(window.location.href);
        url.searchParams.set('lang', next);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore
      }
      document.documentElement.lang = next === 'zh' ? 'zh-Hant' : 'en';
    }
  };

  useEffect(() => {
    if (syncUrl) {
      document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    }
  }, [lang, syncUrl]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(themeStorageKey, theme);
    } catch {
      // ignore
    }
  }, [theme, themeStorageKey]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);

  return (
    <AppContext.Provider value={{ lang, setLang, theme, toggleTheme, t }}>
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  return useContext(AppContext);
}
