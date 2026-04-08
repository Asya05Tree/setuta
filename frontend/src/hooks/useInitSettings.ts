import { useEffect } from 'react';
import { useSettingsStore } from '../store/settingsStore';

export function useInitSettings() {
  const { theme, accentColor } = useSettingsStore();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const r = parseInt(accentColor.slice(1, 3), 16);
    const g = parseInt(accentColor.slice(3, 5), 16);
    const b = parseInt(accentColor.slice(5, 7), 16);
    document.documentElement.style.setProperty('--color-accent', accentColor);
    document.documentElement.style.setProperty('--color-accent-light', `rgba(${r}, ${g}, ${b}, 0.1)`);
    document.documentElement.style.setProperty('--color-accent-border', `rgba(${r}, ${g}, ${b}, 0.3)`);
    document.documentElement.style.setProperty('--sidebar-active', `rgba(${r}, ${g}, ${b}, 0.2)`);
  }, [accentColor]);
}
