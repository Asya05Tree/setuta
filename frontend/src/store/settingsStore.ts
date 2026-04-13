import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import i18n from '../i18n';

export type ThemeMode = 'light' | 'dark';

export const lightAccentColors = [
  '#E8A0A0', // pastel red
  '#E8A0C8', // pastel pink
  '#E8B890', // pastel orange
  '#E8D8B8', // pastel cream
  '#E8E0A0', // pastel yellow
  '#B8E0A0', // pastel lime
  '#A0D8A8', // pastel green
  '#A0D8C8', // pastel teal
  '#A0C8E8', // pastel blue
  '#8FA8E0', // pastel navy
  '#C0A0E0', // pastel violet
];

export const darkAccentColors = [
  '#C08080', // muted pastel red
  '#C080A8', // muted pastel pink
  '#C09878', // muted pastel orange
  '#C0B090', // muted pastel cream
  '#C0B878', // muted pastel yellow
  '#90B878', // muted pastel lime
  '#80B888', // muted pastel green
  '#80B8A8', // muted pastel teal
  '#80A8C8', // muted pastel blue
  '#7888C0', // muted pastel navy
  '#A080C0', // muted pastel violet
];

interface SettingsState {
  theme: ThemeMode;
  accentColor: string;
  language: 'uk' | 'en';
  hasPets: boolean;
  hasRenovation: boolean;
  hasVehicle: boolean;
  setTheme: (theme: ThemeMode) => void;
  setAccentColor: (color: string) => void;
  setLanguage: (lang: 'uk' | 'en') => void;
  setHasPets: (v: boolean) => void;
  setHasRenovation: (v: boolean) => void;
  setHasVehicle: (v: boolean) => void;
}

function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function applyTheme(theme: ThemeMode) {
  document.documentElement.setAttribute('data-theme', theme);
}

export function applyAccentColor(color: string, theme?: ThemeMode) {
  const currentTheme = theme || document.documentElement.getAttribute('data-theme') as ThemeMode || 'light';

  const r = parseInt(color.slice(1, 3), 16);
  const g = parseInt(color.slice(3, 5), 16);
  const b = parseInt(color.slice(5, 7), 16);

  const root = document.documentElement.style;

  root.setProperty('--color-accent', color);
  root.setProperty('--sidebar-active', `rgba(${r}, ${g}, ${b}, 0.25)`);

  if (currentTheme === 'light') {
    // Soft pastel backgrounds — gentle tint of accent
    root.setProperty('--color-bg', `rgb(${lerp(r, 253, 0.92)}, ${lerp(g, 251, 0.92)}, ${lerp(b, 250, 0.92)})`);
    root.setProperty('--color-surface', `rgb(${lerp(r, 255, 0.94)}, ${lerp(g, 255, 0.94)}, ${lerp(b, 254, 0.94)})`);
    root.setProperty('--color-accent-light', `rgba(${r}, ${g}, ${b}, 0.10)`);
    root.setProperty('--color-accent-border', `rgba(${r}, ${g}, ${b}, 0.22)`);
    root.setProperty('--color-border', `rgb(${lerp(r, 238, 0.78)}, ${lerp(g, 234, 0.78)}, ${lerp(b, 230, 0.78)})`);

    // Sidebar: pastel light background tinted by accent
    root.setProperty('--sidebar-bg', `rgb(${lerp(r, 245, 0.70)}, ${lerp(g, 240, 0.70)}, ${lerp(b, 248, 0.70)})`);
    root.setProperty('--sidebar-hover', `rgba(${r}, ${g}, ${b}, 0.12)`);
    root.setProperty('--sidebar-text', `rgba(60, 50, 80, 0.65)`);
    root.setProperty('--sidebar-text-active', `rgb(${lerp(r, 30, 0.40)}, ${lerp(g, 25, 0.40)}, ${lerp(b, 40, 0.40)})`);
    root.setProperty('--sidebar-border', `rgba(${r}, ${g}, ${b}, 0.20)`);

    // Sidebar scrollbar (light: accent tinted)
    root.setProperty('--sidebar-scrollbar-track', `rgba(${r}, ${g}, ${b}, 0.08)`);
    root.setProperty('--sidebar-scrollbar-thumb', `rgba(${r}, ${g}, ${b}, 0.25)`);
    root.setProperty('--sidebar-scrollbar-thumb-hover', `rgba(${r}, ${g}, ${b}, 0.40)`);
    root.setProperty('--sidebar-scrollbar-border', `rgba(${r}, ${g}, ${b}, 0.20)`);
  } else {
    // Dark theme: gentle accent-tinted backgrounds (softer, more pastel)
    root.setProperty('--color-bg', `rgb(${lerp(r, 20, 0.88)}, ${lerp(g, 18, 0.88)}, ${lerp(b, 28, 0.88)})`);
    root.setProperty('--color-surface', `rgb(${lerp(r, 32, 0.82)}, ${lerp(g, 30, 0.82)}, ${lerp(b, 44, 0.82)})`);
    root.setProperty('--color-accent-light', `rgba(${r}, ${g}, ${b}, 0.10)`);
    root.setProperty('--color-accent-border', `rgba(${r}, ${g}, ${b}, 0.22)`);
    root.setProperty('--color-border', `rgb(${lerp(r, 55, 0.75)}, ${lerp(g, 52, 0.75)}, ${lerp(b, 65, 0.75)})`);

    // Sidebar: soft muted dark
    root.setProperty('--sidebar-bg', `rgb(${lerp(r, 24, 0.85)}, ${lerp(g, 22, 0.85)}, ${lerp(b, 34, 0.85)})`);
    root.setProperty('--sidebar-hover', `rgba(255, 255, 255, 0.08)`);
    root.setProperty('--sidebar-text', `rgba(255, 255, 255, 0.6)`);
    root.setProperty('--sidebar-text-active', '#FFFFFF');
    root.setProperty('--sidebar-border', `rgba(255, 255, 255, 0.1)`);

    // Sidebar scrollbar (dark: dark inside, accent border)
    root.setProperty('--sidebar-scrollbar-track', `rgba(0, 0, 0, 0.20)`);
    root.setProperty('--sidebar-scrollbar-thumb', `rgba(${r}, ${g}, ${b}, 0.35)`);
    root.setProperty('--sidebar-scrollbar-thumb-hover', `rgba(${r}, ${g}, ${b}, 0.55)`);
    root.setProperty('--sidebar-scrollbar-border', `rgba(${r}, ${g}, ${b}, 0.30)`);
  }
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      accentColor: '#C0A0E0',
      language: 'uk',
      hasPets: false,
      hasRenovation: false,
      hasVehicle: false,
      setTheme: (theme) => {
        applyTheme(theme);
        applyAccentColor(get().accentColor, theme);
        set({ theme });
      },
      setAccentColor: (color) => {
        applyAccentColor(color, get().theme);
        set({ accentColor: color });
      },
      setLanguage: (lang) => {
        i18n.changeLanguage(lang);
        localStorage.setItem('setuta_language', lang);
        set({ language: lang });
      },
      setHasPets: (v) => set({ hasPets: v }),
      setHasRenovation: (v) => set({ hasRenovation: v }),
      setHasVehicle: (v) => set({ hasVehicle: v }),
    }),
    {
      name: 'setuta_settings',
    }
  )
);
