import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import i18n from '../i18n';

export type ThemeMode = 'light' | 'dark';

interface SettingsState {
  theme: ThemeMode;
  accentColor: string;
  language: 'uk' | 'en';
  setTheme: (theme: ThemeMode) => void;
  setAccentColor: (color: string) => void;
  setLanguage: (lang: 'uk' | 'en') => void;
}

function applyTheme(theme: ThemeMode) {
  document.documentElement.setAttribute('data-theme', theme);
}

function applyAccentColor(color: string) {
  document.documentElement.style.setProperty('--color-accent', color);
  // Generate light variant
  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);
  document.documentElement.style.setProperty('--color-accent-light', `rgba(${r}, ${g}, ${b}, 0.1)`);
  document.documentElement.style.setProperty('--color-accent-border', `rgba(${r}, ${g}, ${b}, 0.3)`);
  // Sidebar active uses accent too
  document.documentElement.style.setProperty('--sidebar-active', `rgba(${r}, ${g}, ${b}, 0.2)`);
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      theme: 'light',
      accentColor: '#7C5CFF',
      language: 'uk',
      setTheme: (theme) => {
        applyTheme(theme);
        set({ theme });
      },
      setAccentColor: (color) => {
        applyAccentColor(color);
        set({ accentColor: color });
      },
      setLanguage: (lang) => {
        i18n.changeLanguage(lang);
        localStorage.setItem('setuta_language', lang);
        set({ language: lang });
      },
    }),
    {
      name: 'setuta_settings',
    }
  )
);
