import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Header from '../../../components/Header';
import { useSettingsStore } from '../../../store/settingsStore';
import { API_BASE } from '../../../services/medicationsApi';
import styles from './Settings.module.css';

const drugSources = [
  { key: 'compendium', labelKey: 'settings.sourceCompendium', descKey: 'settings.sourceCompendiumDesc' },
  { key: 'tabletki', labelKey: 'settings.sourceTabletki', descKey: 'settings.sourceTabletkiDesc' },
  { key: 'drlz', labelKey: 'settings.sourceDrlz', descKey: 'settings.sourceDrlzDesc' },
] as const;

const accentColors = [
  '#7C5CFF', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#EC4899',
  '#8B5CF6', '#06B6D4', '#F97316', '#14B8A6',
];

export default function Settings() {
  const { t } = useTranslation();
  const { theme, accentColor, language, setTheme, setAccentColor, setLanguage } = useSettingsStore();
  const [sourceCounts, setSourceCounts] = useState<Record<string, number | null>>({
    compendium: null,
    tabletki: null,
    drlz: null,
  });
  const [busySource, setBusySource] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    drugSources.forEach(async ({ key }) => {
      try {
        const res = await fetch(`${API_BASE}/drugs/export/${key}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        const count = Array.isArray(data) ? data.length : 0;
        setSourceCounts((prev) => ({ ...prev, [key]: count }));
      } catch {
        if (!cancelled) setSourceCounts((prev) => ({ ...prev, [key]: 0 }));
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleViewJson = (source: string) => {
    window.open(`${API_BASE}/drugs/export/${source}`, '_blank', 'noopener,noreferrer');
  };

  const handleReimport = async (source: string) => {
    setBusySource(source);
    try {
      const res = await fetch(`${API_BASE}/drugs/import/${source}`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || 'failed');
      alert(t('settings.reimportStarted', { source }));
    } catch {
      alert(t('settings.actionFailed'));
    } finally {
      setBusySource(null);
    }
  };

  const handleExport = async (source: string) => {
    setBusySource(source);
    try {
      const res = await fetch(`${API_BASE}/drugs/export/${source}`, { method: 'POST' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error('failed');
      alert(t('settings.exportDone', { count: data?.count ?? '?', source }));
    } catch {
      alert(t('settings.actionFailed'));
    } finally {
      setBusySource(null);
    }
  };

  return (
    <>
      <Header title={t('settings.title')} showBack />
      <div className={styles.page}>
        <div className={styles.sections}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('settings.appearance')}</h2>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>{t('settings.theme')}</span>
                <span className={styles.settingDescription}>{t('settings.themeDesc')}</span>
              </div>
              <div className={styles.themeToggle}>
                <button
                  className={`${styles.themeBtn} ${theme === 'light' ? styles.active : ''}`}
                  onClick={() => setTheme('light')}
                >
                  {t('settings.light')}
                </button>
                <button
                  className={`${styles.themeBtn} ${theme === 'dark' ? styles.active : ''}`}
                  onClick={() => setTheme('dark')}
                >
                  {t('settings.dark')}
                </button>
              </div>
            </div>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>{t('settings.accentColor')}</span>
                <span className={styles.settingDescription}>{t('settings.accentColorDesc')}</span>
              </div>
              <div className={styles.colorPicker}>
                {accentColors.map((color) => (
                  <div
                    key={color}
                    className={`${styles.colorOption} ${accentColor === color ? styles.active : ''}`}
                    style={{ background: color }}
                    onClick={() => setAccentColor(color)}
                  />
                ))}
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('settings.languageRegion')}</h2>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>{t('settings.language')}</span>
                <span className={styles.settingDescription}>{t('settings.languageDesc')}</span>
              </div>
              <select
                className={styles.select}
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'uk' | 'en')}
              >
                <option value="uk">Українська</option>
                <option value="en">English</option>
              </select>
            </div>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>{t('settings.currency')}</span>
                <span className={styles.settingDescription}>{t('settings.currencyDesc')}</span>
              </div>
              <select className={styles.select}>
                <option value="UAH">UAH (₴)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('settings.notifications')}</h2>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>{t('settings.pushNotifications')}</span>
                <span className={styles.settingDescription}>{t('settings.pushDesc')}</span>
              </div>
              <label className={styles.toggle}>
                <input type="checkbox" defaultChecked />
                <span className={styles.toggleSlider}></span>
              </label>
            </div>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>{t('settings.emailNotifications')}</span>
                <span className={styles.settingDescription}>{t('settings.emailDesc')}</span>
              </div>
              <label className={styles.toggle}>
                <input type="checkbox" />
                <span className={styles.toggleSlider}></span>
              </label>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('settings.modules')}</h2>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>{t('settings.studyModule')}</span>
                <span className={styles.settingDescription}>{t('settings.studyDesc')}</span>
              </div>
              <label className={styles.toggle}>
                <input type="checkbox" defaultChecked />
                <span className={styles.toggleSlider}></span>
              </label>
            </div>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>{t('settings.cycleModule')}</span>
                <span className={styles.settingDescription}>{t('settings.cycleDesc')}</span>
              </div>
              <label className={styles.toggle}>
                <input type="checkbox" />
                <span className={styles.toggleSlider}></span>
              </label>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('settings.drugSources')}</h2>
            <p className={styles.sectionHint}>{t('settings.drugSourcesDesc')}</p>

            {drugSources.map(({ key, labelKey, descKey }) => {
              const count = sourceCounts[key];
              const isBusy = busySource === key;
              return (
                <div key={key} className={styles.sourceCard}>
                  <div className={styles.sourceHeader}>
                    <div className={styles.settingInfo}>
                      <span className={styles.settingLabel}>{t(labelKey)}</span>
                      <span className={styles.settingDescription}>{t(descKey)}</span>
                    </div>
                    <span className={styles.sourceCount}>
                      {t('settings.totalDrugsLabel')}{' '}
                      <strong>{count === null ? t('settings.loadingStats') : count}</strong>
                    </span>
                  </div>
                  <div className={styles.sourceActions}>
                    <button
                      type="button"
                      className={styles.linkBtn}
                      onClick={() => handleViewJson(key)}
                    >
                      {t('settings.viewJson')}
                    </button>
                    <button
                      type="button"
                      className={styles.linkBtn}
                      onClick={() => handleExport(key)}
                      disabled={isBusy}
                    >
                      {t('settings.exportToFile')}
                    </button>
                    <button
                      type="button"
                      className={styles.linkBtn}
                      onClick={() => handleReimport(key)}
                      disabled={isBusy}
                    >
                      {t('settings.reimport')}
                    </button>
                  </div>
                </div>
              );
            })}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('settings.security')}</h2>

            <button className={styles.actionBtn}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect width="18" height="11" x="3" y="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
              {t('settings.changePassword')}
            </button>

            <button className={styles.dangerBtn}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 6h18"/>
                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/>
                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
              </svg>
              {t('settings.deleteAccount')}
            </button>
          </section>
        </div>
      </div>
    </>
  );
}
