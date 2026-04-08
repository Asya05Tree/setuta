import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import type { Medication } from '../../../types/medications';
import styles from './Medications.module.css';

interface Props {
  medication: Medication;
  isDangerous?: boolean;
  onDetails: () => void;
  onTakeNow: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const formColorMap: Record<string, string> = {
  tablets: '#7C5CFF',
  capsules: '#3B82F6',
  ointment: '#F59E0B',
  drops: '#10B981',
  syrup: '#EC4899',
  injection: '#EF4444',
  spray: '#06B6D4',
  other: '#8B5CF6',
};

export default function MedicationCard({ medication, isDangerous, onDetails, onTakeNow, onEdit, onDelete }: Props) {
  const { t } = useTranslation();

  const isMedicine = medication.category === 'medicines';

  const hasExpiry = !!medication.expiryDate;
  const expiryDate = hasExpiry ? new Date(medication.expiryDate) : null;
  const now = new Date();
  const daysUntilExpiry = expiryDate
    ? Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
    : Infinity;
  const isExpired = daysUntilExpiry < 0;
  const isExpiringSoon = daysUntilExpiry >= 0 && daysUntilExpiry <= 30;

  const maxStock = 30;
  const stockPercent = Math.min(100, (medication.stockAmount / maxStock) * 100);
  const isLowStock = medication.stockAmount <= 5;

  const todayLogs = medication.intakeLogs.filter((log) => {
    const logDate = new Date(log.timestamp);
    return logDate.toDateString() === now.toDateString();
  });

  const hasSchedule = medication.schedule.length > 0;

  return (
    <motion.div
      className={`${styles.card} ${isDangerous ? styles.cardDanger : ''}`}
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.3 }}
    >
      <div className={styles.cardTop}>
        <h3 className={styles.cardName}>{medication.name}</h3>
        <div className={styles.cardActions}>
          <button className={styles.cardActionBtn} onClick={onEdit} title={t('meds.edit')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
            </svg>
          </button>
          <button className={`${styles.cardActionBtn} ${styles.cardActionDanger}`} onClick={onDelete} title={t('meds.delete')}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
              <path d="M3 6h18" /><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" /><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
          </button>
        </div>
      </div>

      <div className={styles.badgeRow}>
        {isMedicine && (
          <span className={styles.formBadge} style={{ background: `${formColorMap[medication.form] || formColorMap.other}20`, color: formColorMap[medication.form] || formColorMap.other }}>
            {t(`meds.${medication.form}`)}
          </span>
        )}
        {!isMedicine && (
          <span className={styles.categoryBadge}>
            {t(`meds.${medication.category}`)}
          </span>
        )}
      </div>

      {isDangerous && (
        <div className={styles.cardDangerLabel}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          {t('meds.dangerWarning')}
        </div>
      )}

      {medication.dosage && (
        <div className={styles.cardRow}>
          <span className={styles.cardLabel}>{t('meds.dosage')}</span>
          <span className={styles.cardValue}>{medication.dosage}</span>
        </div>
      )}

      {hasSchedule && (
        <div className={styles.cardRow}>
          <span className={styles.cardLabel}>{t('meds.schedule')}</span>
          <span className={styles.cardValue}>{medication.schedule.map((s) => s.time).join(', ')}</span>
        </div>
      )}

      <div className={styles.cardRow}>
        <span className={styles.cardLabel}>{t('meds.stock')}</span>
        <div className={styles.stockInfo}>
          <span className={`${styles.cardValue} ${isLowStock ? styles.textDanger : ''}`}>
            {medication.stockAmount} {medication.stockUnit}
          </span>
          <div className={styles.progressBar}>
            <div
              className={`${styles.progressFill} ${isLowStock ? styles.progressDanger : ''}`}
              style={{ width: `${stockPercent}%` }}
            />
          </div>
        </div>
      </div>

      {hasExpiry && expiryDate && (
        <div className={styles.cardRow}>
          <span className={styles.cardLabel}>{t('meds.expiry')}</span>
          <span className={`${styles.cardValue} ${isExpired ? styles.textDanger : isExpiringSoon ? styles.textWarning : ''}`}>
            {expiryDate.toLocaleDateString()}
            {isExpired && ` — ${t('meds.expired')}`}
            {isExpiringSoon && !isExpired && ` — ${t('meds.expiresSoon')}`}
          </span>
        </div>
      )}

      {medication.locationPath && (
        <div className={styles.cardRow}>
          <span className={styles.cardLabel}>{t('meds.location')}</span>
          <span className={styles.cardValueMono}>{medication.locationPath}</span>
        </div>
      )}

      {todayLogs.length > 0 && (
        <div className={styles.takenBadge}>
          {t('meds.taken')}: {todayLogs.length}x
        </div>
      )}

      <div className={styles.cardButtons}>
        <button className={styles.btnOutline} onClick={onDetails}>
          {t('meds.details')}
        </button>
        {isMedicine && (
          <button className={styles.btnPrimary} onClick={onTakeNow}>
            {t('meds.takeNow')}
          </button>
        )}
      </div>
    </motion.div>
  );
}
