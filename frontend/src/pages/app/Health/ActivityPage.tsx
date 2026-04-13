import { useState, useMemo } from 'react';
import Header from '../../../components/Header';
import { useHealthStore } from '../../../store/healthStore';
import type { ActivityType } from '../../../types/health';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

const ACTIVITY_LABELS: Record<ActivityType, string> = {
  walking: 'Прогулянка',
  running: 'Біг',
  cycling: 'Велосипед',
  swimming: 'Плавання',
  gym: 'Тренажерний зал',
  yoga: 'Йога',
  exercise: 'Зарядка',
  other: 'Інше',
};

const ACTIVITY_ICONS: Record<ActivityType, string> = {
  walking: '🚶',
  running: '🏃',
  cycling: '🚴',
  swimming: '🏊',
  gym: '🏋️',
  yoga: '🧘',
  exercise: '💪',
  other: '⚡',
};

export default function ActivityPage() {
  const { activities, addActivity, removeActivity } = useHealthStore();
  const [showForm, setShowForm] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    date: today, type: 'walking' as ActivityType, name: '',
    duration: '30', calories: '', steps: '', distance: '', notes: '',
  });

  function handleAdd() {
    addActivity({
      id: crypto.randomUUID(),
      date: form.date,
      type: form.type,
      name: form.name || ACTIVITY_LABELS[form.type],
      duration: +form.duration,
      calories: form.calories ? +form.calories : undefined,
      steps: form.steps ? +form.steps : undefined,
      distance: form.distance ? +form.distance : undefined,
      notes: form.notes || undefined,
    });
    setShowForm(false);
    setForm({ date: today, type: 'walking', name: '', duration: '30', calories: '', steps: '', distance: '', notes: '' });
  }

  const sorted = useMemo(
    () => [...activities].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [activities]
  );

  const todayActivities = sorted.filter((a) => a.date === today);
  const todaySteps = todayActivities.reduce((sum, a) => sum + (a.steps || 0), 0);
  const todayCalories = todayActivities.reduce((sum, a) => sum + (a.calories || 0), 0);
  const todayDuration = todayActivities.reduce((sum, a) => sum + a.duration, 0);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekActivities = sorted.filter((a) => new Date(a.date) >= weekAgo);
  const weekDuration = weekActivities.reduce((sum, a) => sum + a.duration, 0);

  return (
    <>
      <Header title="Активність" breadcrumbs={[{ label: "Здоров'я", to: '/health' }, { label: 'Активність' }]} />
      <div className={styles.page}>
        <HealthTabs active="sport" />

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Кроки сьогодні</div>
            <div className={styles.statValue}>{todaySteps > 0 ? todaySteps.toLocaleString('uk') : '—'}</div>
            {todaySteps > 0 && (
              <div className={styles.progressBar}>
                <div className={styles.progressFill} style={{ width: `${Math.min(100, (todaySteps / 10000) * 100)}%` }} />
              </div>
            )}
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Калорії сьогодні</div>
            <div className={styles.statValue}>{todayCalories > 0 ? `${todayCalories} ккал` : '—'}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Час активності сьогодні</div>
            <div className={styles.statValue}>
              {todayDuration > 0 ? `${Math.floor(todayDuration / 60)}г ${todayDuration % 60}хв` : '—'}
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>За тиждень</div>
            <div className={styles.statValue}>
              {weekDuration > 0 ? `${Math.floor(weekDuration / 60)}г ${weekDuration % 60}хв` : '—'}
            </div>
            <div className={styles.statChange}>{weekActivities.length} тренувань</div>
          </div>
        </div>

        <button className={styles.addButton} onClick={() => setShowForm(true)} style={{ marginBottom: 20 }}>
          + Додати активність
        </button>

        {sorted.length === 0 ? (
          <div className={styles.card}>
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🏃</div>
              <div className={styles.emptyTitle}>Немає записів активності</div>
              <div className={styles.emptyText}>Додайте тренування, прогулянку або зарядку</div>
            </div>
          </div>
        ) : (
          <div className={styles.listGroup}>
            {sorted.map((a) => (
              <div key={a.id} className={styles.listItem}>
                <div className={styles.listIcon}>{ACTIVITY_ICONS[a.type]}</div>
                <div className={styles.listInfo}>
                  <div className={styles.listTitle}>{a.name}</div>
                  <div className={styles.listSubtitle}>
                    {new Date(a.date).toLocaleDateString('uk')} | {a.duration} хв
                    {a.calories && ` | ${a.calories} ккал`}
                    {a.steps && ` | ${a.steps.toLocaleString('uk')} кроків`}
                    {a.distance && ` | ${a.distance} км`}
                  </div>
                  {a.notes && <div className={styles.listSubtitle}>📝 {a.notes}</div>}
                </div>
                <button className={styles.deleteButton} onClick={() => removeActivity(a.id)}>✕</button>
              </div>
            ))}
          </div>
        )}

        {showForm && (
          <div className={styles.formOverlay} onClick={() => setShowForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати активність</h3>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Дата</label>
                  <input type="date" className={styles.formInput} value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Тип</label>
                  <select className={styles.formSelect} value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as ActivityType })}>
                    {Object.entries(ACTIVITY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Назва</label>
                <input className={styles.formInput} value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder={ACTIVITY_LABELS[form.type]} />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Тривалість (хв)</label>
                  <input type="number" className={styles.formInput} value={form.duration}
                    onChange={(e) => setForm({ ...form, duration: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Калорії</label>
                  <input type="number" className={styles.formInput} value={form.calories}
                    onChange={(e) => setForm({ ...form, calories: e.target.value })} />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Кроки</label>
                  <input type="number" className={styles.formInput} value={form.steps}
                    onChange={(e) => setForm({ ...form, steps: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Дистанція (км)</label>
                  <input type="number" step="0.1" className={styles.formInput} value={form.distance}
                    onChange={(e) => setForm({ ...form, distance: e.target.value })} />
                </div>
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
