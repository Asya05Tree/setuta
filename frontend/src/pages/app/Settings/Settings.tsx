import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import Header from '../../../components/Header';
import { useSettingsStore, lightAccentColors, darkAccentColors } from '../../../store/settingsStore';
import { useSafetyStore } from '../../../store/safetyStore';
import { API_BASE } from '../../../services/medicationsApi';
import styles from './Settings.module.css';

const drugSources = [
  { key: 'compendium', labelKey: 'settings.sourceCompendium', descKey: 'settings.sourceCompendiumDesc' },
  { key: 'tabletki', labelKey: 'settings.sourceTabletki', descKey: 'settings.sourceTabletkiDesc' },
  { key: 'drlz', labelKey: 'settings.sourceDrlz', descKey: 'settings.sourceDrlzDesc' },
] as const;

export default function Settings() {
  const { t } = useTranslation();
  const {
    theme, accentColor, language, hasPets, hasRenovation, hasVehicle,
    setTheme, setAccentColor, setLanguage, setHasPets, setHasRenovation, setHasVehicle,
  } = useSettingsStore();
  const {
    emergencyContacts, addEmergencyContact, removeEmergencyContact,
  } = useSafetyStore();
  const [showAddContact, setShowAddContact] = useState(false);
  const [newContact, setNewContact] = useState({ name: '', phone: '' });
  const [sourceCounts, setSourceCounts] = useState<Record<string, number | null>>({
    compendium: null,
    tabletki: null,
    drlz: null,
  });
  const [busySource, setBusySource] = useState<string | null>(null);
  const navigate = useNavigate();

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
                {(theme === 'dark' ? darkAccentColors : lightAccentColors).map((color) => (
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

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>Наявність домашніх тварин</span>
                <span className={styles.settingDescription}>Увімкніть, якщо у вас є домашні тварини</span>
              </div>
              <label className={styles.toggle}>
                <input type="checkbox" checked={hasPets} onChange={(e) => setHasPets(e.target.checked)} />
                <span className={styles.toggleSlider}></span>
              </label>
            </div>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>Наявність ремонту</span>
                <span className={styles.settingDescription}>Увімкніть, якщо у вас йде ремонт</span>
              </div>
              <label className={styles.toggle}>
                <input type="checkbox" checked={hasRenovation} onChange={(e) => setHasRenovation(e.target.checked)} />
                <span className={styles.toggleSlider}></span>
              </label>
            </div>

            <div className={styles.setting}>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>Транспортний засіб</span>
                <span className={styles.settingDescription}>Увімкніть для управління транспортними засобами</span>
              </div>
              <label className={styles.toggle}>
                <input type="checkbox" checked={hasVehicle} onChange={(e) => setHasVehicle(e.target.checked)} />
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
            <div className={styles.sectionHeaderRow}>
              <h2 className={styles.sectionTitle}>{t('settings.emergencyContacts', 'Екстрені контакти')}</h2>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={() => setShowAddContact(!showAddContact)}
              >
                + Додати
              </button>
            </div>
            <p className={styles.sectionHint}>
              Контакти для екстреного зв&apos;язку (відображаються в розділі Безпека)
            </p>

            {showAddContact && (
              <div className={styles.contactForm}>
                <input
                  className={styles.contactInput}
                  placeholder="Ім'я"
                  value={newContact.name}
                  onChange={e => setNewContact({ ...newContact, name: e.target.value })}
                />
                <input
                  className={styles.contactInput}
                  placeholder="Телефон"
                  value={newContact.phone}
                  onChange={e => setNewContact({ ...newContact, phone: e.target.value })}
                />
                <button
                  type="button"
                  className={styles.contactSaveBtn}
                  onClick={() => {
                    if (newContact.name.trim() && newContact.phone.trim()) {
                      addEmergencyContact({ id: Date.now().toString(), ...newContact });
                      setNewContact({ name: '', phone: '' });
                      setShowAddContact(false);
                    }
                  }}
                >
                  Зберегти
                </button>
              </div>
            )}

            {emergencyContacts.length === 0 ? (
              <p className={styles.sectionHint}>Немає контактів</p>
            ) : (
              emergencyContacts.map(contact => (
                <div key={contact.id} className={styles.contactRow}>
                  <div className={styles.contactAvatar}>{contact.name[0]}</div>
                  <div className={styles.settingInfo}>
                    <span className={styles.settingLabel}>{contact.name}</span>
                    <span className={styles.settingDescription}>{contact.phone}</span>
                  </div>
                  <a href={`tel:${contact.phone.replace(/\s/g, '')}`} className={styles.contactCallBtn}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                    </svg>
                  </a>
                  <button
                    type="button"
                    className={styles.contactDeleteBtn}
                    onClick={() => removeEmergencyContact(contact.id)}
                  >
                    &times;
                  </button>
                </div>
              ))
            )}
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Спільні простори</h2>

            <div
              className={styles.sharedSpaceCard}
              onClick={() => navigate('/partner')}
            >
              <div className={styles.sharedSpaceIcon}>💑</div>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>Партнер</span>
                <span className={styles.settingDescription}>
                  Спільний календар, кухня, дім та гаманець з партнером
                </span>
              </div>
              <svg className={styles.sharedSpaceArrow} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </div>

            <div
              className={styles.sharedSpaceCard}
              onClick={() => navigate('/family')}
            >
              <div className={styles.sharedSpaceIcon}>👨‍👩‍👧‍👦</div>
              <div className={styles.settingInfo}>
                <span className={styles.settingLabel}>Сім'я</span>
                <span className={styles.settingDescription}>
                  Сімейний простір для спільного управління домом та бюджетом
                </span>
              </div>
              <svg className={styles.sharedSpaceArrow} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m9 18 6-6-6-6"/>
              </svg>
            </div>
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
