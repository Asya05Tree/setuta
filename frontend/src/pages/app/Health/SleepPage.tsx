import { useState } from 'react';
import Header from '../../../components/Header';
import { useHealthStore } from '../../../store/healthStore';
import type { SleepQuality } from '../../../types/health';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

const QUALITY_LABELS: Record<SleepQuality, string> = {
  excellent: 'Відмінна',
  good: 'Хороша',
  fair: 'Нормальна',
  poor: 'Погана',
  terrible: 'Жахлива',
};

const QUALITY_LEVELS: SleepQuality[] = ['terrible', 'poor', 'fair', 'good', 'excellent'];

function calcDuration(bedTime: string, wakeTime: string): string {
  const [bh, bm] = bedTime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  let totalMin = (wh * 60 + wm) - (bh * 60 + bm);
  if (totalMin < 0) totalMin += 24 * 60;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}г ${m}хв`;
}

function calcMinutes(bedTime: string, wakeTime: string): number {
  const [bh, bm] = bedTime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  let totalMin = (wh * 60 + wm) - (bh * 60 + bm);
  if (totalMin < 0) totalMin += 24 * 60;
  return totalMin;
}

export default function SleepPage() {
  const { sleepRecords, addSleepRecord, removeSleepRecord } = useHealthStore();
  const [showForm, setShowForm] = useState(false);
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    date: today,
    bedTime: '23:00',
    wakeTime: '07:00',
    quality: 'good' as SleepQuality,
    dream: '',
    notes: '',
  });

  function handleAdd() {
    addSleepRecord({
      id: crypto.randomUUID(),
      date: form.date,
      bedTime: form.bedTime,
      wakeTime: form.wakeTime,
      quality: form.quality,
      dream: form.dream || undefined,
      notes: form.notes || undefined,
    });
    setShowForm(false);
    setForm({ date: today, bedTime: '23:00', wakeTime: '07:00', quality: 'good', dream: '', notes: '' });
  }

  const sorted = [...sleepRecords].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const avgMinutes = sorted.length > 0
    ? Math.round(sorted.reduce((sum, r) => sum + calcMinutes(r.bedTime, r.wakeTime), 0) / sorted.length)
    : 0;
  const avgH = Math.floor(avgMinutes / 60);
  const avgM = avgMinutes % 60;

  const todayRecord = sorted.find((r) => r.date === today);

  return (
    <>
      <Header title="Сон" breadcrumbs={[{ label: "Здоров'я", to: '/health' }, { label: 'Сон' }]} />
      <div className={styles.page}>
        <HealthTabs active="sleep" />

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Сон сьогодні</div>
            <div className={styles.statValue}>
              {todayRecord ? calcDuration(todayRecord.bedTime, todayRecord.wakeTime) : '—'}
            </div>
            {todayRecord && (
              <div className={`${styles.statChange} ${styles.positive}`}>
                {QUALITY_LABELS[todayRecord.quality]}
              </div>
            )}
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Середній сон</div>
            <div className={styles.statValue}>{sorted.length > 0 ? `${avgH}г ${avgM}хв` : '—'}</div>
            <div className={styles.statChange}>{sorted.length} записів</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Найкращий сон</div>
            <div className={styles.statValue}>
              {sorted.length > 0
                ? calcDuration(
                    sorted.reduce((best, r) => calcMinutes(r.bedTime, r.wakeTime) > calcMinutes(best.bedTime, best.wakeTime) ? r : best).bedTime,
                    sorted.reduce((best, r) => calcMinutes(r.bedTime, r.wakeTime) > calcMinutes(best.bedTime, best.wakeTime) ? r : best).wakeTime,
                  )
                : '—'}
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Записів з мріями</div>
            <div className={styles.statValue}>{sorted.filter((r) => r.dream).length}</div>
          </div>
        </div>

        <button className={styles.addButton} onClick={() => setShowForm(true)} style={{ marginBottom: 20 }}>
          + Додати запис сну
        </button>

        {sorted.length === 0 ? (
          <div className={styles.card}>
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>😴</div>
              <div className={styles.emptyTitle}>Немає записів сну</div>
              <div className={styles.emptyText}>Додайте перший запис для відстеження якості сну</div>
            </div>
          </div>
        ) : (
          <div className={styles.listGroup}>
            {sorted.map((rec) => {
              const qualityIdx = QUALITY_LEVELS.indexOf(rec.quality);
              return (
                <div key={rec.id} className={styles.listItem}>
                  <div className={styles.listIcon}>🌙</div>
                  <div className={styles.listInfo}>
                    <div className={styles.listTitle}>
                      {new Date(rec.date).toLocaleDateString('uk')} — {calcDuration(rec.bedTime, rec.wakeTime)}
                    </div>
                    <div className={styles.listSubtitle}>
                      {rec.bedTime} → {rec.wakeTime} | {QUALITY_LABELS[rec.quality]}
                    </div>
                    <div className={styles.qualityBar}>
                      {QUALITY_LEVELS.map((_, i) => (
                        <div key={i} className={`${styles.qualitySegment} ${i <= qualityIdx ? styles.qualityFilled : ''}`} />
                      ))}
                    </div>
                    {rec.dream && (
                      <div className={styles.listSubtitle} style={{ marginTop: 4 }}>
                        💭 {rec.dream}
                      </div>
                    )}
                  </div>
                  <button className={styles.deleteButton} onClick={() => removeSleepRecord(rec.id)}>✕</button>
                </div>
              );
            })}
          </div>
        )}

        {showForm && (
          <div className={styles.formOverlay} onClick={() => setShowForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати запис сну</h3>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Дата</label>
                <input type="date" className={styles.formInput} value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Ліг/лягла</label>
                  <input type="time" className={styles.formInput} value={form.bedTime}
                    onChange={(e) => setForm({ ...form, bedTime: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Прокинувся/лась</label>
                  <input type="time" className={styles.formInput} value={form.wakeTime}
                    onChange={(e) => setForm({ ...form, wakeTime: e.target.value })} />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Якість сну</label>
                <select className={styles.formSelect} value={form.quality}
                  onChange={(e) => setForm({ ...form, quality: e.target.value as SleepQuality })}>
                  {QUALITY_LEVELS.map((q) => (
                    <option key={q} value={q}>{QUALITY_LABELS[q]}</option>
                  ))}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Що снилося</label>
                <textarea className={styles.formTextarea} value={form.dream}
                  onChange={(e) => setForm({ ...form, dream: e.target.value })}
                  placeholder="Опишіть сон..." />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Нотатки</label>
                <textarea className={styles.formTextarea} value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className={styles.formActions}>
                <button className={styles.cancelButton} onClick={() => setShowForm(false)}>Скасувати</button>
                <button className={styles.addButton} onClick={handleAdd}>Зберегти</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
