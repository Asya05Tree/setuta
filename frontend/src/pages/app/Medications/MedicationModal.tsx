import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Fuse from 'fuse.js';
import type { Medication, CompatibilityWarning } from '../../../types/medications';
import { getDrugById } from '../../../services/medicationsApi';
import { useMedicationsStore } from '../../../store/medicationsStore';
import styles from './Medications.module.css';

interface Props {
  medication: Medication | null;
  onClose: () => void;
}

type Tab = 'warnings' | 'instruction' | 'intake';

export default function MedicationModal({ medication, onClose }: Props) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<Tab>('warnings');
  const { medications } = useMedicationsStore();

  const isMedicine = medication?.category === 'medicines';
  const drugEntry = medication?.drugDbId ? getDrugById(medication.drugDbId) : undefined;

  // Bidirectional compatibility warnings
  const compatWarnings = useMemo<CompatibilityWarning[]>(() => {
    if (!drugEntry || !medication) return [];
    const warnings: CompatibilityWarning[] = [];
    const otherMeds = medications.filter((m) => m.id !== medication.id && m.category === 'medicines');

    // Duplicate substances
    for (const substance of drugEntry.activeSubstances) {
      for (const med of otherMeds) {
        const otherDrug = med.drugDbId ? getDrugById(med.drugDbId) : undefined;
        if (otherDrug) {
          for (const otherSub of otherDrug.activeSubstances) {
            if (otherSub.nameUa.toLowerCase() === substance.nameUa.toLowerCase()) {
              warnings.push({
                level: 'info',
                title: `Подвійне дозування: ${substance.nameUa}`,
                type: `Та сама діюча речовина в "${med.name}"`,
                quote: `${substance.nameUa} міститься в обох препаратах`,
                relatedMedicationName: med.name,
              });
            }
          }
        }
      }
    }

    // Forward: this drug's interactions vs other meds
    if (drugEntry.interactionEntries.length > 0) {
      const fuse = new Fuse(drugEntry.interactionEntries, {
        keys: ['substanceName'],
        threshold: 0.3,
      });
      for (const med of otherMeds) {
        const otherDrug = med.drugDbId ? getDrugById(med.drugDbId) : undefined;
        const terms = [med.name];
        if (otherDrug) {
          terms.push(otherDrug.inn);
          otherDrug.activeSubstances.forEach((s) => terms.push(s.nameUa, s.nameLat));
          terms.push(...otherDrug.synonyms);
        }
        for (const term of terms) {
          const results = fuse.search(term);
          if (results.length > 0) {
            const interaction = results[0].item;
            warnings.push({
              level: interaction.type.includes('токсичн') ? 'critical' : 'medium',
              title: `${drugEntry.name} → ${med.name}`,
              type: interaction.type,
              quote: interaction.quote,
              relatedMedicationName: med.name,
            });
            break;
          }
        }
      }
    }

    // Reverse: other meds' interactions vs this drug
    for (const med of otherMeds) {
      const otherDrug = med.drugDbId ? getDrugById(med.drugDbId) : undefined;
      if (!otherDrug || otherDrug.interactionEntries.length === 0) continue;

      const fuse = new Fuse(otherDrug.interactionEntries, {
        keys: ['substanceName'],
        threshold: 0.3,
      });

      const terms = [drugEntry.name, drugEntry.inn];
      drugEntry.activeSubstances.forEach((s) => terms.push(s.nameUa, s.nameLat));
      terms.push(...drugEntry.synonyms);

      for (const term of terms) {
        const results = fuse.search(term);
        if (results.length > 0) {
          const interaction = results[0].item;
          const alreadyExists = warnings.some((w) => w.relatedMedicationName === med.name);
          if (!alreadyExists) {
            warnings.push({
              level: interaction.type.includes('токсичн') ? 'critical' : 'medium',
              title: `${med.name} → ${drugEntry.name}`,
              type: interaction.type,
              quote: interaction.quote,
              relatedMedicationName: med.name,
            });
          }
          break;
        }
      }
    }

    return warnings.filter((w, i, arr) => arr.findIndex((x) => x.title === w.title) === i);
  }, [drugEntry, medication, medications]);

  const weekDays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

  const intakeByDay = useMemo(() => {
    if (!medication) return {};
    const result: Record<string, string[]> = {};
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const date = new Date(now);
      date.setDate(now.getDate() - i);
      const key = date.toDateString();
      result[key] = medication.intakeLogs
        .filter((log) => new Date(log.timestamp).toDateString() === key)
        .map((log) => new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }
    return result;
  }, [medication]);

  if (!medication) return null;

  // Build tabs based on category
  const tabs: { key: Tab; label: string }[] = [];
  if (isMedicine) {
    tabs.push({ key: 'warnings', label: t('meds.warningsTitle') });
    tabs.push({ key: 'instruction', label: t('meds.modalInstruction') });
    tabs.push({ key: 'intake', label: t('meds.modalIntake') });
  }

  // For non-medicines, no tabs — just show basic info
  if (!isMedicine) {
    return (
      <AnimatePresence>
        <motion.div
          className={styles.overlay}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        />
        <motion.div
          className={styles.modal}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.2 }}
        >
          <div className={styles.modalHeader}>
            <h2>{medication.name}</h2>
            <button className={styles.closeBtn} onClick={onClose}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                <path d="M18 6 6 18" /><path d="m6 6 12 12" />
              </svg>
            </button>
          </div>
          <div className={styles.modalBody}>
            <div className={styles.tabContent}>
              <div className={styles.instructionSection}>
                <h4>{t(`meds.${medication.category}`)}</h4>
              </div>
              {medication.dosage && (
                <div className={styles.instructionSection}>
                  <h4>{t('meds.dosage')}</h4>
                  <p>{medication.dosage}</p>
                </div>
              )}
              {medication.locationPath && (
                <div className={styles.instructionSection}>
                  <h4>{t('meds.location')}</h4>
                  <p>{medication.locationPath}</p>
                </div>
              )}
              {medication.notes && (
                <div className={styles.instructionSection}>
                  <h4>{t('meds.fieldNotes')}</h4>
                  <p>{medication.notes}</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        className={styles.overlay}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className={styles.modal}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.2 }}
      >
        <div className={styles.modalHeader}>
          <h2>{medication.name}</h2>
          <button className={styles.closeBtn} onClick={onClose}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <path d="M18 6 6 18" /><path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        <div className={styles.modalTabs}>
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`${styles.modalTab} ${activeTab === tab.key ? styles.modalTabActive : ''}`}
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.key === 'warnings' && compatWarnings.length > 0 && (
                <span className={styles.warningBadge}>{compatWarnings.length}</span>
              )}
              {tab.label}
            </button>
          ))}
        </div>

        <div className={styles.modalBody}>
          {/* Warnings tab (unified) */}
          {activeTab === 'warnings' && (
            <div className={styles.tabContent}>
              {compatWarnings.length === 0 ? (
                <div className={styles.compatGreen}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m9 11 3 3L22 4" />
                  </svg>
                  <div>
                    <strong>{t('meds.noConflicts')}</strong>
                    <p>{t('meds.checkedAspects')}:</p>
                    <ul>
                      <li>Подвійне дозування</li>
                      <li>Взаємодії між препаратами</li>
                      <li>Протипоказання</li>
                      <li>Алергії</li>
                    </ul>
                  </div>
                </div>
              ) : (
                <div className={styles.warningsList}>
                  {compatWarnings.map((w, i) => (
                    <div key={i} className={`${styles.warningItem} ${styles[`warning_${w.level}`]}`}>
                      <div className={styles.warningHeader}>
                        {w.level === 'critical' && '🔴'}
                        {w.level === 'medium' && '🟡'}
                        {w.level === 'info' && '🔵'}
                        <strong>{w.title}</strong>
                      </div>
                      <div className={styles.warningType}>{w.type}</div>
                      <div className={styles.warningQuote}>"{w.quote}"</div>
                      {w.level === 'critical' && (
                        <div className={styles.warningAction}>{t('meds.doNotCombine')}</div>
                      )}
                      {w.level === 'medium' && (
                        <div className={styles.warningAction}>{t('meds.consultDoctor')}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Instruction tab */}
          {activeTab === 'instruction' && drugEntry && (
            <div className={styles.tabContent}>
              <div className={styles.instructionSection}>
                <h4>{t('meds.composition')}</h4>
                <p>{drugEntry.composition}</p>
              </div>
              <div className={styles.instructionSection}>
                <h4>{t('meds.indications')}</h4>
                <p>{drugEntry.indications}</p>
              </div>
              <div className={styles.instructionSection}>
                <h4>{t('meds.contraindications')}</h4>
                <p>{drugEntry.contraindications}</p>
              </div>
              <div className={styles.instructionSection}>
                <h4>{t('meds.usageMethod')}</h4>
                <p>{drugEntry.usage}</p>
              </div>
              <div className={styles.instructionSection}>
                <h4>{t('meds.sideEffects')}</h4>
                <p>{drugEntry.sideEffects}</p>
              </div>
              <div className={styles.instructionSection}>
                <h4>{t('meds.interactionsLabel')}</h4>
                <p>{drugEntry.interactions}</p>
              </div>
              <div className={styles.instructionSection}>
                <h4>{t('meds.overdoseLabel')}</h4>
                <p>{drugEntry.overdose}</p>
              </div>
              <div className={styles.instructionSection}>
                <h4>{t('meds.storageConditions')}</h4>
                <p>{drugEntry.storage}</p>
              </div>
            </div>
          )}
          {activeTab === 'instruction' && !drugEntry && (
            <div className={styles.tabContent}>
              <p className={styles.emptyTab}>Препарат не знайдено в базі даних. Інструкція недоступна.</p>
            </div>
          )}

          {/* Intake tab */}
          {activeTab === 'intake' && (
            <div className={styles.tabContent}>
              {medication.schedule.length > 0 && (
                <>
                  <h4>{t('meds.weekSchedule')}</h4>
                  <div className={styles.weekGrid}>
                    {Object.entries(intakeByDay).map(([dateStr, logs]) => {
                      const date = new Date(dateStr);
                      const dayIndex = (date.getDay() + 6) % 7;
                      return (
                        <div key={dateStr} className={styles.dayColumn}>
                          <div className={styles.dayLabel}>{t(`meds.${weekDays[dayIndex]}`)}</div>
                          <div className={styles.dayDate}>{date.getDate()}.{String(date.getMonth() + 1).padStart(2, '0')}</div>
                          {medication.schedule.map((slot, si) => {
                            const taken = logs.some((l) => l === slot.time);
                            return (
                              <div key={si} className={`${styles.scheduleSlot} ${taken ? styles.slotTaken : styles.slotMissed}`}>
                                {slot.time}
                              </div>
                            );
                          })}
                          {logs.filter((l) => !medication.schedule.some((s) => s.time === l)).map((l, li) => (
                            <div key={`extra-${li}`} className={`${styles.scheduleSlot} ${styles.slotTaken}`}>{l}</div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              <h4 className={styles.logTitle}>{t('meds.intakeLog')}</h4>
              {medication.intakeLogs.length === 0 ? (
                <p className={styles.emptyTab}>{t('meds.noLogs')}</p>
              ) : (
                <div className={styles.logList}>
                  {[...medication.intakeLogs].reverse().slice(0, 20).map((log) => (
                    <div key={log.id} className={styles.logItem}>
                      <span>{new Date(log.timestamp).toLocaleDateString()}</span>
                      <span>{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
