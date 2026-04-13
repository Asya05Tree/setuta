import { useState } from 'react';
import Header from '../../../components/Header';
import { useHealthStore } from '../../../store/healthStore';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

export default function VaccinationsPage() {
  const { vaccinations, addVaccination, removeVaccination } = useHealthStore();
  const [showForm, setShowForm] = useState(false);
  const today = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    name: '', date: today, dose: '', clinic: '', nextDate: '', notes: '',
  });

  function handleAdd() {
    addVaccination({
      id: crypto.randomUUID(),
      name: form.name,
      date: form.date,
      dose: form.dose || undefined,
      clinic: form.clinic || undefined,
      nextDate: form.nextDate || undefined,
      notes: form.notes || undefined,
    });
    setShowForm(false);
    setForm({ name: '', date: today, dose: '', clinic: '', nextDate: '', notes: '' });
  }

  const sorted = [...vaccinations].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const upcoming = sorted.filter((v) => v.nextDate && new Date(v.nextDate) >= new Date());

  return (
    <>
      <Header title="Щеплення" breadcrumbs={[{ label: "Здоров'я", to: '/health' }, { label: 'Щеплення' }]} />
      <div className={styles.page}>
        <HealthTabs active="vaccinations" />

        <div className={styles.statsRow} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього щеплень</div>
            <div className={styles.statValue}>{vaccinations.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Очікувані ревакцинації</div>
            <div className={styles.statValue}>{upcoming.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Останнє щеплення</div>
            <div className={styles.statValue}>
              {sorted.length > 0 ? new Date(sorted[0].date).toLocaleDateString('uk') : '—'}
            </div>
          </div>
        </div>

        <button className={styles.addButton} onClick={() => setShowForm(true)} style={{ marginBottom: 20 }}>
          + Додати щеплення
        </button>

        {sorted.length === 0 ? (
          <div className={styles.card}>
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>💉</div>
              <div className={styles.emptyTitle}>Немає записів щеплень</div>
              <div className={styles.emptyText}>Додайте інформацію про ваші щеплення</div>
            </div>
          </div>
        ) : (
          <>
            {upcoming.length > 0 && (
              <div className={styles.card}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.cardTitle}>Очікувані ревакцинації</h3>
                </div>
                <div className={styles.listGroup}>
                  {upcoming.map((v) => (
                    <div key={`next-${v.id}`} className={styles.listItem}>
                      <div className={styles.listIcon}>📅</div>
                      <div className={styles.listInfo}>
                        <div className={styles.listTitle}>{v.name}</div>
                        <div className={styles.listSubtitle}>
                          Наступне: {new Date(v.nextDate!).toLocaleDateString('uk')}
                        </div>
                      </div>
                      <span className={`${styles.tag} ${styles.tagWarning}`}>Очікується</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>Всі щеплення</h3>
              </div>
              <div className={styles.listGroup}>
                {sorted.map((v) => (
                  <div key={v.id} className={styles.listItem}>
                    <div className={styles.listIcon}>💉</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{v.name}</div>
                      <div className={styles.listSubtitle}>
                        {new Date(v.date).toLocaleDateString('uk')}
                        {v.dose && ` | Доза: ${v.dose}`}
                        {v.clinic && ` | ${v.clinic}`}
                      </div>
                      {v.nextDate && (
                        <div className={styles.listSubtitle}>
                          Наступне: {new Date(v.nextDate).toLocaleDateString('uk')}
                        </div>
                      )}
                      {v.notes && <div className={styles.listSubtitle}>📝 {v.notes}</div>}
                    </div>
                    <button className={styles.deleteButton} onClick={() => removeVaccination(v.id)}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {showForm && (
          <div className={styles.formOverlay} onClick={() => setShowForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати щеплення</h3>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Назва вакцини</label>
                <input className={styles.formInput} value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="БЦЖ, Pfizer COVID-19..." />
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Дата</label>
                  <input type="date" className={styles.formInput} value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Доза</label>
                  <input className={styles.formInput} value={form.dose}
                    onChange={(e) => setForm({ ...form, dose: e.target.value })}
                    placeholder="1-ша, 2-га, бустер..." />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Клініка</label>
                <input className={styles.formInput} value={form.clinic}
                  onChange={(e) => setForm({ ...form, clinic: e.target.value })} />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Дата наступного щеплення</label>
                <input type="date" className={styles.formInput} value={form.nextDate}
                  onChange={(e) => setForm({ ...form, nextDate: e.target.value })} />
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
