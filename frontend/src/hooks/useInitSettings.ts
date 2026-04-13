import { useEffect } from 'react';
import { useSettingsStore } from '../store/settingsStore';
import { applyAccentColor } from '../store/settingsStore';

export function useInitSettings() {
  const { theme, accentColor } = useSettingsStore();

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    applyAccentColor(accentColor, theme);
  }, [theme, accentColor]);
}
