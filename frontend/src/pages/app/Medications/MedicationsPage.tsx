import { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import Fuse from 'fuse.js';
import Header from '../../../components/Header';
import MedicationCard from './MedicationCard';
import MedicationForm from './MedicationForm';
import MedicationModal from './MedicationModal';
import { useMedicationsStore } from '../../../store/medicationsStore';
import { recommendedKitItems, getDrugById, checkPairInteraction, prefetchDrugDetails } from '../../../services/medicationsApi';
import type { Medication, ItemCategory } from '../../../types/medications';
import styles from './Medications.module.css';

type TabKey = ItemCategory | 'all' | 'recommended';

const categoryTabs: { key: TabKey; labelKey: string }[] = [
  { key: 'all', labelKey: 'meds.allItems' },
  { key: 'medicines', labelKey: 'meds.medicines' },
  { key: 'bandages', labelKey: 'meds.bandages' },
  { key: 'antiseptics', labelKey: 'meds.antiseptics' },
  { key: 'devices', labelKey: 'meds.devices' },
  { key: 'rehabilitation', labelKey: 'meds.rehabilitation' },
  { key: 'correction', labelKey: 'meds.correction' },
  { key: 'contraception', labelKey: 'meds.contraception' },
  { key: 'recommended', labelKey: 'meds.recommendedKit' },
];

export default function MedicationsPage() {
  const { t } = useTranslation();
  const { medications, logIntake, removeMedication } = useMedicationsStore();

  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [formCategory, setFormCategory] = useState<ItemCategory>('medicines');
  const [editingMed, setEditingMed] = useState<Medication | null>(null);
  const [detailsMed, setDetailsMed] = useState<Medication | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Prefetch drug details for all medications that have drugDbId
  useEffect(() => {
    const ids = medications
      .filter((m) => m.drugDbId)
      .map((m) => m.drugDbId!);
    if (ids.length > 0) {
      prefetchDrugDetails(ids);
    }
  }, [medications]);

  const isRecommendedTab = activeTab === 'recommended';
  const activeCategory = isRecommendedTab ? 'all' : activeTab;

  // Filter by category
  const categoryMeds = activeCategory === 'all'
    ? medications
    : medications.filter((m) => m.category === activeCategory);

  // Fuzzy search
  const fuse = useMemo(
    () => new Fuse(categoryMeds, { keys: ['name', 'substance', 'dosage'], threshold: 0.3 }),
    [categoryMeds]
  );

  const filteredMeds = searchQuery
    ? fuse.search(searchQuery).map((r) => r.item)
    : categoryMeds;

  // Recommended kit check
  const kitStatus = useMemo(() => {
    const allNames = medications.map((m) => m.name.toLowerCase());
    return recommendedKitItems.map((item) => {
      const hasIt = item.keywords.some((kw) =>
        allNames.some((mn) => mn.includes(kw.toLowerCase()))
      );
      return { ...item, owned: hasIt };
    });
  }, [medications]);

  const ownedCount = kitStatus.filter((k) => k.owned).length;

  // Determine which medications were taken today
  const dangerousIds = useMemo(() => {
    const now = new Date();
    const todayStr = now.toDateString();
    const takenToday = medications.filter(
      (m) => m.category === 'medicines' && m.intakeLogs.some((log) => new Date(log.timestamp).toDateString() === todayStr)
    );
    if (takenToday.length === 0) return new Set<string>();

    const dangerous = new Set<string>();

    for (const taken of takenToday) {
      const takenDrug = taken.drugDbId ? getDrugById(taken.drugDbId) : undefined;

      for (const other of medications) {
        if (other.id === taken.id) continue;
        if (other.category !== 'medicines') continue;
        const otherDrug = other.drugDbId ? getDrugById(other.drugDbId) : undefined;
        const level = checkPairInteraction(takenDrug, otherDrug);
        if (level === 'critical' || level === 'medium') {
          dangerous.add(other.id);
        }
      }

      // Check if taking the same medication again would be overdose
      // (taken more than max daily doses)
      const takenDrug2 = taken.drugDbId ? getDrugById(taken.drugDbId) : undefined;
      if (takenDrug2) {
        const todayLogs = taken.intakeLogs.filter(
          (log) => new Date(log.timestamp).toDateString() === todayStr
        );
        // If taken 3+ times today, mark as danger (potential overdose)
        if (todayLogs.length >= 3) {
          dangerous.add(taken.id);
        }
      }
    }

    return dangerous;
  }, [medications]);

  const isMedicinesView = activeCategory === 'all' || activeCategory === 'medicines';

  const handleTakeNow = (med: Medication) => {
    logIntake(med.id);
  };

  const handleEdit = (med: Medication) => {
    setEditingMed(med);
    setFormCategory(med.category);
    setIsFormOpen(true);
  };

  const handleDelete = (id: string) => {
    removeMedication(id);
    setDeleteConfirm(null);
  };

  const handleAddNew = () => {
    setEditingMed(null);
    const cat = activeCategory === 'all' ? 'medicines' : activeCategory as ItemCategory;
    setFormCategory(cat);
    setIsFormOpen(true);
  };

  return (
    <>
      <Header
        showBack
        breadcrumbs={[
          { label: t('meds.breadcrumbHealth'), path: '/health' },
          { label: t('meds.breadcrumbMeds') },
        ]}
      />

      <div className={styles.page}>
        {/* Category tabs */}
        <div className={styles.categoryTabs}>
          {categoryTabs.map((tab) => (
            <button
              key={tab.key}
              className={`${styles.categoryTab} ${activeTab === tab.key ? styles.categoryTabActive : ''}`}
              onClick={() => { setActiveTab(tab.key); setSearchQuery(''); }}
            >
              {t(tab.labelKey)}
            </button>
          ))}
        </div>

        {/* Recommended Kit tab */}
        {isRecommendedTab ? (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>{t('meds.recommendedKit')}</h2>

            <div className={styles.kitProgress}>
              <div className={styles.kitProgressText}>
                {t('meds.kitProgress', { count: ownedCount, total: kitStatus.length })}
              </div>
              <div className={styles.progressBar}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${(ownedCount / kitStatus.length) * 100}%` }}
                />
              </div>
            </div>

            <div className={styles.kitList}>
              {kitStatus.map((item) => (
                <div
                  key={item.id}
                  className={`${styles.kitItem} ${item.owned ? styles.kitItemOwned : styles.kitItemMissing}`}
                >
                  <div className={`${styles.kitCheckbox} ${item.owned ? styles.kitChecked : ''}`}>
                    {item.owned && (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
                        <path d="m5 12 5 5L20 7" />
                      </svg>
                    )}
                  </div>
                  <span className={styles.kitItemName}>{item.nameUa}</span>
                </div>
              ))}
            </div>
          </section>
        ) : (
          /* Items list */
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                {isMedicinesView ? t('meds.myMeds') : t('meds.myItems')}
              </h2>
              <button className={styles.btnPrimary} onClick={handleAddNew}>
                {isMedicinesView ? t('meds.addMed') : t('meds.addItem')}
              </button>
            </div>

            <div className={styles.searchBar}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                className={styles.searchInput}
                placeholder={t('meds.searchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {filteredMeds.length === 0 && categoryMeds.length === 0 ? (
              <motion.div
                className={styles.emptyState}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div className={styles.emptyIcon}>
                  {isMedicinesView ? '💊' : '🏥'}
                </div>
                <h3>{isMedicinesView ? t('meds.emptyTitle') : t('meds.emptyItemsTitle')}</h3>
                <p>{isMedicinesView ? t('meds.emptyText') : t('meds.emptyItemsText')}</p>
                <button className={styles.btnPrimary} onClick={handleAddNew}>
                  {t('meds.emptyAdd')}
                </button>
              </motion.div>
            ) : filteredMeds.length === 0 ? (
              <p className={styles.noResults}>Нічого не знайдено</p>
            ) : (
              <motion.div className={styles.cardsGrid} layout>
                <AnimatePresence mode="popLayout">
                  {filteredMeds.map((med, index) => (
                    <motion.div
                      key={med.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                    >
                      <MedicationCard
                        medication={med}
                        isDangerous={dangerousIds.has(med.id)}
                        onDetails={() => setDetailsMed(med)}
                        onTakeNow={() => handleTakeNow(med)}
                        onEdit={() => handleEdit(med)}
                        onDelete={() => setDeleteConfirm(med.id)}
                      />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </motion.div>
            )}
          </section>
        )}
      </div>

      {/* Slide-in Form */}
      <MedicationForm
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingMed(null);
        }}
        editingMedication={editingMed}
        defaultCategory={formCategory}
      />

      {/* Detail Modal */}
      {detailsMed && (
        <MedicationModal
          medication={detailsMed}
          onClose={() => setDetailsMed(null)}
        />
      )}

      {/* Delete Confirmation */}
      <AnimatePresence>
        {deleteConfirm && (
          <>
            <motion.div
              className={styles.overlay}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDeleteConfirm(null)}
            />
            <motion.div
              className={styles.confirmDialog}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              <p>
                {t('meds.deleteConfirm')} "{medications.find((m) => m.id === deleteConfirm)?.name}"?
              </p>
              <div className={styles.confirmActions}>
                <button className={styles.btnOutline} onClick={() => setDeleteConfirm(null)}>
                  {t('meds.deleteNo')}
                </button>
                <button className={styles.btnDanger} onClick={() => handleDelete(deleteConfirm)}>
                  {t('meds.deleteYes')}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
