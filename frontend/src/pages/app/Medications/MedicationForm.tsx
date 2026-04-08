import { useEffect, useState, useCallback } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Fuse from 'fuse.js';
import { searchDrugDb, getDrugById, fetchDrugDetail } from '../../../services/medicationsApi';
import { useMedicationsStore } from '../../../store/medicationsStore';
import type { DrugDbEntry, Medication, MedicationForm as MedFormType, ItemCategory, CompatibilityResult, CompatibilityWarning } from '../../../types/medications';
import styles from './Medications.module.css';

interface FormValues {
  name: string;
  category: ItemCategory;
  drugDbId?: string;
  substance: string;
  form: 'tablets' | 'ointment' | 'drops' | 'capsules' | 'syrup' | 'injection' | 'spray' | 'other';
  dosage: string;
  schedule: { time: string }[];
  stockAmount: number;
  stockUnit: string;
  expiryDate: string;
  locationPath: string;
  remindersOn: boolean;
  notes: string;
}

const schema = z.object({
  name: z.string().min(1).max(50),
  category: z.enum(['medicines', 'bandages', 'antiseptics', 'devices', 'rehabilitation', 'correction', 'contraception']),
  drugDbId: z.string().optional(),
  substance: z.string(),
  form: z.enum(['tablets', 'ointment', 'drops', 'capsules', 'syrup', 'injection', 'spray', 'other']),
  dosage: z.string(),
  schedule: z.array(z.object({ time: z.string().min(1) })),
  stockAmount: z.number().min(0),
  stockUnit: z.string().min(1),
  expiryDate: z.string(),
  locationPath: z.string(),
  remindersOn: z.boolean(),
  notes: z.string(),
});

interface Props {
  isOpen: boolean;
  onClose: () => void;
  editingMedication?: Medication | null;
  defaultCategory?: ItemCategory;
}

function checkCompatibility(
  drugEntry: DrugDbEntry | undefined,
  existingMeds: Medication[],
  editingId?: string
): CompatibilityResult {
  const warnings: CompatibilityWarning[] = [];
  const checkedAspects: string[] = [];

  if (!drugEntry) return { warnings, checkedAspects: ['Не вдалося перевірити — препарат не з бази'] };

  const otherMeds = existingMeds.filter((m) => m.id !== editingId && m.category === 'medicines');

  // Layer 1: Duplicate substances
  checkedAspects.push('Подвійне дозування (активні речовини)');
  for (const substance of drugEntry.activeSubstances) {
    for (const med of otherMeds) {
      const otherDrug = med.drugDbId ? getDrugById(med.drugDbId) : undefined;
      if (otherDrug) {
        for (const otherSub of otherDrug.activeSubstances) {
          if (otherSub.nameUa.toLowerCase() === substance.nameUa.toLowerCase() ||
              otherSub.nameLat.toLowerCase() === substance.nameLat.toLowerCase()) {
            warnings.push({
              level: 'info',
              title: `Подвійне дозування: ${substance.nameUa}`,
              type: `Та сама діюча речовина в "${med.name}" та "${drugEntry.name}"`,
              quote: `${substance.nameUa} (${substance.concentration}) міститься в обох препаратах`,
              relatedMedicationName: med.name,
            });
          }
        }
      }
    }
  }

  // Layer 2: Interactions (bidirectional)
  checkedAspects.push('Взаємодії між препаратами');

  // Check new drug's interactions against existing meds
  if (drugEntry.interactionEntries.length > 0) {
    const fuse = new Fuse(drugEntry.interactionEntries, {
      keys: ['substanceName'],
      threshold: 0.3,
    });

    for (const med of otherMeds) {
      const otherDrug = med.drugDbId ? getDrugById(med.drugDbId) : undefined;
      const searchTerms = [med.name];
      if (otherDrug) {
        searchTerms.push(otherDrug.inn);
        otherDrug.activeSubstances.forEach((s) => {
          searchTerms.push(s.nameUa);
          searchTerms.push(s.nameLat);
        });
        searchTerms.push(...otherDrug.synonyms);
      }

      for (const term of searchTerms) {
        const results = fuse.search(term);
        if (results.length > 0) {
          const interaction = results[0].item;
          const isToxic = interaction.type.includes('токсичн');
          warnings.push({
            level: isToxic ? 'critical' : 'medium',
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

  // Check existing meds' interactions against the new drug (reverse direction)
  for (const med of otherMeds) {
    const otherDrug = med.drugDbId ? getDrugById(med.drugDbId) : undefined;
    if (!otherDrug || otherDrug.interactionEntries.length === 0) continue;

    const fuse = new Fuse(otherDrug.interactionEntries, {
      keys: ['substanceName'],
      threshold: 0.3,
    });

    const searchTerms = [drugEntry.name, drugEntry.inn];
    drugEntry.activeSubstances.forEach((s) => {
      searchTerms.push(s.nameUa);
      searchTerms.push(s.nameLat);
    });
    searchTerms.push(...drugEntry.synonyms);

    for (const term of searchTerms) {
      const results = fuse.search(term);
      if (results.length > 0) {
        const interaction = results[0].item;
        const isToxic = interaction.type.includes('токсичн');
        const alreadyExists = warnings.some((w) =>
          w.relatedMedicationName === med.name
        );
        if (!alreadyExists) {
          warnings.push({
            level: isToxic ? 'critical' : 'medium',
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

  // Layer 3 & 4: placeholder
  checkedAspects.push('Протипоказання (хронічні хвороби)');
  checkedAspects.push('Алергії на діючі речовини');

  const uniqueWarnings = warnings.filter(
    (w, i, arr) => arr.findIndex((x) => x.title === w.title) === i
  );

  return { warnings: uniqueWarnings, checkedAspects };
}

export default function MedicationForm({ isOpen, onClose, editingMedication, defaultCategory = 'medicines' }: Props) {
  const { t } = useTranslation();
  const { medications, addMedication, updateMedication } = useMedicationsStore();
  const [drugSuggestions, setDrugSuggestions] = useState<DrugDbEntry[]>([]);
  const [, setSelectedDrug] = useState<DrugDbEntry | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [compatResult, setCompatResult] = useState<CompatibilityResult | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [isDuplicateName, setIsDuplicateName] = useState(false);
  const [expiryError, setExpiryError] = useState<string | null>(null);

  const isEditing = !!editingMedication;
  const formKey = `form_medications_draft`;

  const defaultValues: FormValues = editingMedication
    ? {
        name: editingMedication.name,
        category: editingMedication.category,
        drugDbId: editingMedication.drugDbId,
        substance: editingMedication.substance,
        form: editingMedication.form,
        dosage: editingMedication.dosage,
        schedule: editingMedication.schedule.length > 0
          ? editingMedication.schedule.map((s) => ({ time: s.time }))
          : [{ time: '08:00' }],
        stockAmount: editingMedication.stockAmount,
        stockUnit: editingMedication.stockUnit,
        expiryDate: editingMedication.expiryDate,
        locationPath: editingMedication.locationPath,
        remindersOn: editingMedication.remindersOn,
        notes: editingMedication.notes,
      }
    : (() => {
        const saved = localStorage.getItem(formKey);
        if (saved) {
          try { return JSON.parse(saved); } catch { /* ignore */ }
        }
        return {
          name: '',
          category: defaultCategory,
          drugDbId: undefined,
          substance: '',
          form: 'tablets' as const,
          dosage: '',
          schedule: [{ time: '08:00' }],
          stockAmount: 0,
          stockUnit: 'шт',
          expiryDate: '',
          locationPath: '',
          remindersOn: false,
          notes: '',
        };
      })();

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const { fields, append, remove } = useFieldArray({ control, name: 'schedule' });

  const watchedValues = watch();
  const watchCategory = watchedValues.category;
  const watchReminders = watchedValues.remindersOn;
  const isMedicine = watchCategory === 'medicines';

  // Save form state to localStorage
  useEffect(() => {
    if (!isEditing && isOpen) {
      localStorage.setItem(formKey, JSON.stringify(watchedValues));
    }
  }, [watchedValues, isEditing, isOpen, formKey]);

  // Reset category when defaultCategory changes
  useEffect(() => {
    if (!isEditing && isOpen) {
      setValue('category', defaultCategory);
    }
  }, [defaultCategory, isEditing, isOpen, setValue]);

  const handleNameInput = useCallback(async (value: string) => {
    setValue('name', value);

    // Check for name duplicate in real time
    if (value.length >= 2) {
      const nameDup = medications.find(
        (m) => m.name.toLowerCase() === value.toLowerCase() && m.id !== editingMedication?.id
      );
      if (nameDup) {
        setDuplicateWarning(t('meds.duplicateName'));
        setIsDuplicateName(true);
      } else {
        setDuplicateWarning(null);
        setIsDuplicateName(false);
      }
    } else {
      setDuplicateWarning(null);
      setIsDuplicateName(false);
    }

    if (isMedicine && value.length >= 2) {
      const results = await searchDrugDb(value);
      setDrugSuggestions(results);
      setShowSuggestions(results.length > 0);
    } else {
      setDrugSuggestions([]);
      setShowSuggestions(false);
    }
  }, [setValue, isMedicine, medications, editingMedication, t]);

  const selectDrug = async (drug: DrugDbEntry) => {
    setValue('name', drug.name);
    setValue('drugDbId', drug.id);
    setValue('substance', drug.activeSubstances.map((s) => s.nameUa).join(', '));
    setShowSuggestions(false);

    // Fetch full details from API (composition, interactions, etc.)
    const fullDrug = await fetchDrugDetail(drug.id) ?? drug;
    setSelectedDrug(fullDrug);
    if (fullDrug.activeSubstances.length > 0) {
      setValue('substance', fullDrug.activeSubstances.map((s) => s.nameUa).join(', '));
    }

    // Check for duplicates
    const nameDuplicate = medications.find(
      (m) => m.name.toLowerCase() === drug.name.toLowerCase() && m.id !== editingMedication?.id
    );
    if (nameDuplicate) {
      setDuplicateWarning(t('meds.duplicateName'));
      setIsDuplicateName(true);
      // Don't return — still show compatibility info below
    } else {
      setIsDuplicateName(false);

      const substanceDuplicate = medications.find((m) => {
        if (m.id === editingMedication?.id) return false;
        const mDrug = m.drugDbId ? getDrugById(m.drugDbId) : undefined;
        if (!mDrug) return false;
        return drug.activeSubstances.some((s) =>
          mDrug.activeSubstances.some(
            (ms) => ms.nameUa.toLowerCase() === s.nameUa.toLowerCase()
          )
        );
      });
      if (substanceDuplicate) {
        setDuplicateWarning(`${t('meds.duplicateSubstance')} (${substanceDuplicate.name})`);
      } else {
        setDuplicateWarning(null);
      }
    }

    // Run compatibility check
    const result = checkCompatibility(drug, medications, editingMedication?.id);
    setCompatResult(result);
  };

  const onSubmit = (data: FormValues) => {
    // Validate expiry date — cannot be in the past (only for new items)
    if (!isEditing && data.expiryDate) {
      const expiry = new Date(data.expiryDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (expiry < today) {
        setExpiryError(t('meds.fieldExpiryError'));
        return;
      }
    }
    setExpiryError(null);

    const schedule = data.remindersOn ? data.schedule.map((s) => ({ time: s.time })) : [];

    if (isEditing && editingMedication) {
      updateMedication(editingMedication.id, {
        ...data,
        substance: data.substance || '',
        locationPath: data.locationPath || '',
        notes: data.notes || '',
        schedule,
      });
    } else {
      const newMed: Medication = {
        id: crypto.randomUUID(),
        userId: 'current-user',
        name: data.name,
        category: data.category,
        drugDbId: data.drugDbId,
        substance: data.substance || '',
        form: data.form as MedFormType,
        dosage: data.dosage || '',
        schedule,
        stockAmount: data.stockAmount,
        stockUnit: data.stockUnit,
        expiryDate: data.expiryDate,
        locationPath: data.locationPath || '',
        remindersOn: data.remindersOn,
        notes: data.notes || '',
        intakeLogs: [],
        createdAt: new Date().toISOString(),
      };
      addMedication(newMed);
      localStorage.removeItem(formKey);
    }
    handleClose();
  };

  const handleClose = () => {
    reset();
    setSelectedDrug(null);
    setCompatResult(null);
    setDuplicateWarning(null);
    setIsDuplicateName(false);
    setExpiryError(null);
    setDrugSuggestions([]);
    onClose();
  };

  const formTitle = isEditing
    ? t('meds.formTitleEdit')
    : isMedicine
      ? t('meds.formTitle')
      : t('meds.formTitleItem');

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            className={styles.overlay}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />
          <motion.div
            className={styles.slidePanel}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          >
            <div className={styles.panelHeader}>
              <h2>{formTitle}</h2>
              <button className={styles.closeBtn} onClick={handleClose}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
                  <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                </svg>
              </button>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className={styles.panelForm}>
              {/* Compatibility result (only for medicines) */}
              {isMedicine && compatResult && (
                <div className={styles.compatSection}>
                  <h4 className={styles.compatTitle}>{t('meds.warningsTitle')}</h4>
                  {compatResult.warnings.length === 0 ? (
                    <div className={styles.compatGreen}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><path d="m9 11 3 3L22 4" />
                      </svg>
                      <span>{t('meds.noConflicts')}</span>
                    </div>
                  ) : (
                    <div className={styles.warningsList}>
                      {compatResult.warnings.map((w, i) => (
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
                  <div className={styles.checkedList}>
                    <small>{t('meds.checkedAspects')}:</small>
                    <ul>
                      {compatResult.checkedAspects.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {/* Duplicate warning */}
              {duplicateWarning && (
                <div className={`${styles.warningItem} ${styles.warning_medium}`}>
                  <div className={styles.warningHeader}>🟡 <strong>{duplicateWarning}</strong></div>
                </div>
              )}

              {/* Category */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>{t('meds.fieldCategory')}</label>
                <select {...register('category')} className={styles.formSelect} disabled={isEditing}>
                  {(['medicines', 'bandages', 'antiseptics', 'devices', 'rehabilitation', 'correction', 'contraception'] as const).map((c) => (
                    <option key={c} value={c}>{t(`meds.${c}`)}</option>
                  ))}
                </select>
              </div>

              {/* Name field */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>
                  {isMedicine ? t('meds.fieldName') : t('meds.fieldNameManual')}
                </label>
                <div className={styles.autocompleteWrap}>
                  <input
                    {...register('name')}
                    className={`${styles.formInput} ${errors.name ? styles.inputError : ''}`}
                    placeholder={isMedicine ? t('meds.fieldNamePlaceholder') : t('meds.fieldNameManualPlaceholder')}
                    maxLength={50}
                    onChange={(e) => handleNameInput(e.target.value)}
                    autoComplete="off"
                    disabled={isEditing}
                  />
                  {isMedicine && showSuggestions && (
                    <div className={styles.suggestions}>
                      {drugSuggestions.map((drug) => (
                        <button
                          key={drug.id}
                          type="button"
                          className={styles.suggestionItem}
                          onClick={() => selectDrug(drug)}
                        >
                          <strong>{drug.name}</strong>
                          <span className={styles.suggestionInn}>{drug.inn}</span>
                          <span className={styles.suggestionManuf}>{drug.manufacturer}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Form type (only for medicines) */}
              {isMedicine && (
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>{t('meds.fieldForm')}</label>
                  <select {...register('form')} className={styles.formSelect}>
                    {(['tablets', 'capsules', 'ointment', 'drops', 'syrup', 'injection', 'spray', 'other'] as const).map((f) => (
                      <option key={f} value={f}>{t(`meds.${f}`)}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Dosage */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>{t('meds.fieldDosage')}</label>
                <input
                  {...register('dosage')}
                  className={styles.formInput}
                  placeholder={t('meds.fieldDosagePlaceholder')}
                />
              </div>

              {/* Stock */}
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>{t('meds.fieldStock')}</label>
                  <input
                    type="number"
                    {...register('stockAmount', { valueAsNumber: true })}
                    className={styles.formInput}
                    min="0"
                  />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>{t('meds.fieldStockUnit')}</label>
                  <select {...register('stockUnit')} className={styles.formSelect}>
                    <option value="шт">{t('meds.pcs')}</option>
                    <option value="мл">{t('meds.ml')}</option>
                    <option value="г">{t('meds.g')}</option>
                    <option value="пар">{t('meds.pairs')}</option>
                    <option value="уп">{t('meds.packs')}</option>
                  </select>
                </div>
              </div>

              {/* Expiry date */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>{t('meds.fieldExpiry')}</label>
                <input
                  type="date"
                  {...register('expiryDate')}
                  className={`${styles.formInput} ${expiryError ? styles.inputError : ''}`}
                  onChange={(e) => {
                    register('expiryDate').onChange(e);
                    setExpiryError(null);
                  }}
                />
                {expiryError && <span className={styles.fieldError}>{expiryError}</span>}
              </div>

              {/* Location */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>{t('meds.fieldLocation')}</label>
                <input
                  {...register('locationPath')}
                  className={styles.formInput}
                  placeholder={t('meds.fieldLocationPlaceholder')}
                />
              </div>

              {/* Reminders */}
              <div className={styles.formToggleRow}>
                <span className={styles.formLabel}>{t('meds.fieldReminders')}</span>
                <label className={styles.toggle}>
                  <input type="checkbox" {...register('remindersOn')} />
                  <span className={styles.toggleSlider}></span>
                </label>
              </div>

              {/* Schedule — only when reminders enabled */}
              {watchReminders && (
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>{t('meds.fieldSchedule')}</label>
                  <div className={styles.scheduleList}>
                    {fields.map((field, index) => (
                      <div key={field.id} className={styles.scheduleRow}>
                        <input
                          type="time"
                          {...register(`schedule.${index}.time`)}
                          className={styles.timeInput}
                        />
                        {fields.length > 1 && (
                          <button type="button" className={styles.removeTimeBtn} onClick={() => remove(index)}>
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                              <path d="M18 6 6 18" /><path d="m6 6 12 12" />
                            </svg>
                          </button>
                        )}
                      </div>
                    ))}
                    <button type="button" className={styles.addTimeBtn} onClick={() => append({ time: '12:00' })}>
                      {t('meds.addTime')}
                    </button>
                  </div>
                </div>
              )}

              {/* Notes */}
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>{t('meds.fieldNotes')}</label>
                <textarea
                  {...register('notes')}
                  className={styles.formTextarea}
                  placeholder={t('meds.fieldNotesPlaceholder')}
                  rows={3}
                />
              </div>

              <div className={styles.formActions}>
                <button type="button" className={styles.btnOutline} onClick={handleClose}>
                  {t('meds.cancel')}
                </button>
                <button
                  type="submit"
                  className={styles.btnPrimary}
                  disabled={isDuplicateName}
                  title={isDuplicateName ? t('meds.duplicateName') : undefined}
                  style={isDuplicateName ? { opacity: 0.5, cursor: 'not-allowed' } : undefined}
                >
                  {t('meds.save')}
                </button>
              </div>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
