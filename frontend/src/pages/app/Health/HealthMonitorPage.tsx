import { useState, useMemo } from 'react';
import Header from '../../../components/Header';
import { useHealthStore } from '../../../store/healthStore';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

const MOOD_EMOJIS: Record<number, string> = { 1: '😢', 2: '😕', 3: '😐', 4: '🙂', 5: '😄' };

function calcBMI(weight: number, heightCm: number): number {
  const h = heightCm / 100;
  return +(weight / (h * h)).toFixed(1);
}

function bmiCategory(bmi: number): { label: string; class: string } {
  if (bmi < 18.5) return { label: 'Недостатня вага', class: 'warning' };
  if (bmi < 25) return { label: 'Норма', class: 'positive' };
  if (bmi < 30) return { label: 'Надмірна вага', class: 'warning' };
  return { label: 'Ожиріння', class: 'negative' };
}

export default function HealthMonitorPage() {
  const {
    healthMetrics, vitamins,
    addHealthMetrics, removeHealthMetrics,
    addVitamin, removeVitamin,
  } = useHealthStore();

  const [showMetricsForm, setShowMetricsForm] = useState(false);
  const [showVitaminForm, setShowVitaminForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'metrics' | 'vitamins'>('metrics');
  const today = new Date().toISOString().split('T')[0];

  const [metricsForm, setMetricsForm] = useState({
    date: today, weight: '', height: '', systolic: '', diastolic: '',
    saturation: '', heartRate: '', mood: 3 as 1|2|3|4|5,
    chest: '', waist: '', hips: '', bicep: '', thigh: '', neck: '',
    notes: '',
  });

  const [vitaminForm, setVitaminForm] = useState({
    name: '', dosage: '', frequency: '', startDate: today, endDate: '', notes: '',
  });

  function handleAddMetrics() {
    addHealthMetrics({
      id: crypto.randomUUID(),
      date: metricsForm.date,
      weight: metricsForm.weight ? +metricsForm.weight : undefined,
      height: metricsForm.height ? +metricsForm.height : undefined,
      systolic: metricsForm.systolic ? +metricsForm.systolic : undefined,
      diastolic: metricsForm.diastolic ? +metricsForm.diastolic : undefined,
      saturation: metricsForm.saturation ? +metricsForm.saturation : undefined,
      heartRate: metricsForm.heartRate ? +metricsForm.heartRate : undefined,
      mood: metricsForm.mood,
      chest: metricsForm.chest ? +metricsForm.chest : undefined,
      waist: metricsForm.waist ? +metricsForm.waist : undefined,
      hips: metricsForm.hips ? +metricsForm.hips : undefined,
      bicep: metricsForm.bicep ? +metricsForm.bicep : undefined,
      thigh: metricsForm.thigh ? +metricsForm.thigh : undefined,
      neck: metricsForm.neck ? +metricsForm.neck : undefined,
      notes: metricsForm.notes || undefined,
    });
    setShowMetricsForm(false);
  }

  function handleAddVitamin() {
    addVitamin({
      id: crypto.randomUUID(),
      name: vitaminForm.name,
      dosage: vitaminForm.dosage,
      frequency: vitaminForm.frequency,
      startDate: vitaminForm.startDate,
      endDate: vitaminForm.endDate || undefined,
      notes: vitaminForm.notes || undefined,
    });
    setShowVitaminForm(false);
    setVitaminForm({ name: '', dosage: '', frequency: '', startDate: today, endDate: '', notes: '' });
  }

  const sortedMetrics = useMemo(
    () => [...healthMetrics].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [healthMetrics]
  );

  const latest = sortedMetrics[0];
  const latestWeight = sortedMetrics.find((m) => m.weight)?.weight;
  const latestHeight = sortedMetrics.find((m) => m.height)?.height;
  const bmi = latestWeight && latestHeight ? calcBMI(latestWeight, latestHeight) : null;
  const bmiCat = bmi ? bmiCategory(bmi) : null;

  return (
    <>
      <Header title="Моніторинг здоров'я" breadcrumbs={[{ label: "Здоров'я", to: '/health' }, { label: 'Моніторинг' }]} />
      <div className={styles.page}>
        <HealthTabs active="body" />

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Вага</div>
            <div className={styles.statValue}>{latestWeight ? `${latestWeight} кг` : '—'}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Зріст</div>
            <div className={styles.statValue}>{latestHeight ? `${latestHeight} см` : '—'}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>ІМТ</div>
            <div className={styles.statValue}>{bmi ?? '—'}</div>
            {bmiCat && (
              <div className={`${styles.statChange} ${styles[bmiCat.class]}`}>{bmiCat.label}</div>
            )}
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Настрій</div>
            <div className={styles.statValue}>{latest?.mood ? MOOD_EMOJIS[latest.mood] : '—'}</div>
          </div>
        </div>

        {/* Latest readings */}
        {latest && (
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Останні показники</h3>
              <span className={styles.listDate}>{new Date(latest.date).toLocaleDateString('uk')}</span>
            </div>
            <div className={styles.metricRow}>
              <span className={styles.metricLabel}>Тиск</span>
              <span className={styles.metricValue}>
                {latest.systolic && latest.diastolic ? `${latest.systolic}/${latest.diastolic} мм рт.ст.` : '—'}
              </span>
            </div>
            <div className={styles.metricRow}>
              <span className={styles.metricLabel}>Сатурація</span>
              <span className={styles.metricValue}>{latest.saturation ? `${latest.saturation}%` : '—'}</span>
            </div>
            <div className={styles.metricRow}>
              <span className={styles.metricLabel}>Пульс</span>
              <span className={styles.metricValue}>{latest.heartRate ? `${latest.heartRate} уд/хв` : '—'}</span>
            </div>
            {(latest.chest || latest.waist || latest.hips || latest.bicep || latest.thigh || latest.neck) && (
              <>
                <div style={{ borderTop: '1px solid var(--color-border)', margin: '8px 0', paddingTop: 8 }}>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--color-text-secondary)' }}>Обхвати тіла</span>
                </div>
                {latest.chest && <div className={styles.metricRow}><span className={styles.metricLabel}>Грудей</span><span className={styles.metricValue}>{latest.chest} см</span></div>}
                {latest.waist && <div className={styles.metricRow}><span className={styles.metricLabel}>Талії</span><span className={styles.metricValue}>{latest.waist} см</span></div>}
                {latest.hips && <div className={styles.metricRow}><span className={styles.metricLabel}>Стегон</span><span className={styles.metricValue}>{latest.hips} см</span></div>}
                {latest.bicep && <div className={styles.metricRow}><span className={styles.metricLabel}>Біцепс</span><span className={styles.metricValue}>{latest.bicep} см</span></div>}
                {latest.thigh && <div className={styles.metricRow}><span className={styles.metricLabel}>Стегно</span><span className={styles.metricValue}>{latest.thigh} см</span></div>}
                {latest.neck && <div className={styles.metricRow}><span className={styles.metricLabel}>Шия</span><span className={styles.metricValue}>{latest.neck} см</span></div>}
              </>
            )}
          </div>
        )}

        <div className={styles.filterBar}>
          <button className={`${styles.filterChip} ${activeTab === 'metrics' ? styles.filterChipActive : ''}`}
            onClick={() => setActiveTab('metrics')}>Показники</button>
          <button className={`${styles.filterChip} ${activeTab === 'vitamins' ? styles.filterChipActive : ''}`}
            onClick={() => setActiveTab('vitamins')}>Вітаміни / Мінерали</button>
        </div>

        {activeTab === 'metrics' && (
          <>
            <button className={styles.addButton} onClick={() => setShowMetricsForm(true)} style={{ marginBottom: 20 }}>
              + Додати вимірювання
            </button>

            {sortedMetrics.length === 0 ? (
              <div className={styles.card}>
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>📊</div>
                  <div className={styles.emptyTitle}>Немає вимірювань</div>
                  <div className={styles.emptyText}>Додайте перше вимірювання</div>
                </div>
              </div>
            ) : (
              <div className={styles.listGroup}>
                {sortedMetrics.map((m) => (
                  <div key={m.id} className={styles.listItem}>
                    <div className={styles.listIcon}>{m.mood ? MOOD_EMOJIS[m.mood] : '📊'}</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{new Date(m.date).toLocaleDateString('uk')}</div>
                      <div className={styles.listSubtitle}>
                        {[
                          m.weight && `${m.weight} кг`,
                          m.systolic && m.diastolic && `${m.systolic}/${m.diastolic}`,
                          m.saturation && `SpO2: ${m.saturation}%`,
                          m.heartRate && `${m.heartRate} уд/хв`,
                          m.chest && `Гр: ${m.chest}`,
                          m.waist && `Тал: ${m.waist}`,
                          m.hips && `Ст: ${m.hips}`,
                        ].filter(Boolean).join(' | ') || 'Без показників'}
                      </div>
                    </div>
                    <button className={styles.deleteButton} onClick={() => removeHealthMetrics(m.id)}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'vitamins' && (
          <>
            <button className={styles.addButton} onClick={() => setShowVitaminForm(true)} style={{ marginBottom: 20 }}>
              + Додати вітамін/мінерал
            </button>

            {vitamins.length === 0 ? (
              <div className={styles.card}>
                <div className={styles.emptyState}>
                  <div className={styles.emptyIcon}>💊</div>
                  <div className={styles.emptyTitle}>Немає записів</div>
                  <div className={styles.emptyText}>Додайте вітаміни чи мінерали, які ви приймаєте</div>
                </div>
              </div>
            ) : (
              <div className={styles.listGroup}>
                {vitamins.map((v) => (
                  <div key={v.id} className={styles.listItem}>
                    <div className={styles.listIcon}>💊</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{v.name}</div>
                      <div className={styles.listSubtitle}>
                        {v.dosage} | {v.frequency}
                      </div>
                      <div className={styles.listSubtitle}>
                        З {new Date(v.startDate).toLocaleDateString('uk')}
                        {v.endDate && ` до ${new Date(v.endDate).toLocaleDateString('uk')}`}
                      </div>
                    </div>
                    <button className={styles.deleteButton} onClick={() => removeVitamin(v.id)}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Metrics form */}
        {showMetricsForm && (
          <div className={styles.formOverlay} onClick={() => setShowMetricsForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати вимірювання</h3>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Дата</label>
                <input type="date" className={styles.formInput} value={metricsForm.date}
                  onChange={(e) => setMetricsForm({ ...metricsForm, date: e.target.value })} />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Вага (кг)</label>
                  <input type="number" step="0.1" className={styles.formInput} value={metricsForm.weight}
                    onChange={(e) => setMetricsForm({ ...metricsForm, weight: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Зріст (см)</label>
                  <input type="number" className={styles.formInput} value={metricsForm.height}
                    onChange={(e) => setMetricsForm({ ...metricsForm, height: e.target.value })} />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Тиск систолічний</label>
                  <input type="number" className={styles.formInput} value={metricsForm.systolic}
                    onChange={(e) => setMetricsForm({ ...metricsForm, systolic: e.target.value })} placeholder="120" />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Тиск діастолічний</label>
                  <input type="number" className={styles.formInput} value={metricsForm.diastolic}
                    onChange={(e) => setMetricsForm({ ...metricsForm, diastolic: e.target.value })} placeholder="80" />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Сатурація (%)</label>
                  <input type="number" className={styles.formInput} value={metricsForm.saturation}
                    onChange={(e) => setMetricsForm({ ...metricsForm, saturation: e.target.value })} placeholder="98" />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Пульс (уд/хв)</label>
                  <input type="number" className={styles.formInput} value={metricsForm.heartRate}
                    onChange={(e) => setMetricsForm({ ...metricsForm, heartRate: e.target.value })} placeholder="72" />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Настрій</label>
                <div className={styles.moodSelector}>
                  {([1, 2, 3, 4, 5] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`${styles.moodOption} ${metricsForm.mood === m ? styles.moodSelected : ''}`}
                      onClick={() => setMetricsForm({ ...metricsForm, mood: m })}
                    >
                      {MOOD_EMOJIS[m]}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ borderTop: '1px solid var(--color-border)', margin: '12px 0', paddingTop: 12 }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Обхвати тіла (см)</span>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Грудей</label>
                  <input type="number" step="0.1" className={styles.formInput} value={metricsForm.chest}
                    onChange={(e) => setMetricsForm({ ...metricsForm, chest: e.target.value })} placeholder="90" />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Талії</label>
                  <input type="number" step="0.1" className={styles.formInput} value={metricsForm.waist}
                    onChange={(e) => setMetricsForm({ ...metricsForm, waist: e.target.value })} placeholder="70" />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Стегон</label>
                  <input type="number" step="0.1" className={styles.formInput} value={metricsForm.hips}
                    onChange={(e) => setMetricsForm({ ...metricsForm, hips: e.target.value })} placeholder="95" />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Біцепс</label>
                  <input type="number" step="0.1" className={styles.formInput} value={metricsForm.bicep}
                    onChange={(e) => setMetricsForm({ ...metricsForm, bicep: e.target.value })} placeholder="30" />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Стегно</label>
                  <input type="number" step="0.1" className={styles.formInput} value={metricsForm.thigh}
                    onChange={(e) => setMetricsForm({ ...metricsForm, thigh: e.target.value })} placeholder="55" />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Шия</label>
                  <input type="number" step="0.1" className={styles.formInput} value={metricsForm.neck}
                    onChange={(e) => setMetricsForm({ ...metricsForm, neck: e.target.value })} placeholder="35" />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Нотатки</label>
                <textarea className={styles.formTextarea} value={metricsForm.notes}
                  onChange={(e) => setMetricsForm({ ...metricsForm, notes: e.target.value })} />
              </div>
              <div className={styles.formActions}>
                <button className={styles.cancelButton} onClick={() => setShowMetricsForm(false)}>Скасувати</button>
                <button className={styles.addButton} onClick={handleAddMetrics}>Зберегти</button>
              </div>
            </div>
          </div>
        )}

        {/* Vitamin form */}
        {showVitaminForm && (
          <div className={styles.formOverlay} onClick={() => setShowVitaminForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати вітамін/мінерал</h3>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Назва</label>
                <input className={styles.formInput} value={vitaminForm.name}
                  onChange={(e) => setVitaminForm({ ...vitaminForm, name: e.target.value })}
                  placeholder="Вітамін D, Магній..." />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Дозування</label>
                  <input className={styles.formInput} value={vitaminForm.dosage}
                    onChange={(e) => setVitaminForm({ ...vitaminForm, dosage: e.target.value })}
                    placeholder="2000 МО" />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Частота</label>
                  <input className={styles.formInput} value={vitaminForm.frequency}
                    onChange={(e) => setVitaminForm({ ...vitaminForm, frequency: e.target.value })}
                    placeholder="1 раз на день" />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Початок прийому</label>
                  <input type="date" className={styles.formInput} value={vitaminForm.startDate}
                    onChange={(e) => setVitaminForm({ ...vitaminForm, startDate: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Кінець прийому</label>
                  <input type="date" className={styles.formInput} value={vitaminForm.endDate}
                    onChange={(e) => setVitaminForm({ ...vitaminForm, endDate: e.target.value })} />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Нотатки</label>
                <textarea className={styles.formTextarea} value={vitaminForm.notes}
                  onChange={(e) => setVitaminForm({ ...vitaminForm, notes: e.target.value })} />
              </div>
              <div className={styles.formActions}>
                <button className={styles.cancelButton} onClick={() => setShowVitaminForm(false)}>Скасувати</button>
                <button className={styles.addButton} onClick={handleAddVitamin}>Зберегти</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
