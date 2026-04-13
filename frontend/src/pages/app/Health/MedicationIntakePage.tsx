import { useState, useMemo } from 'react';
import Header from '../../../components/Header';
import { useHealthStore } from '../../../store/healthStore';
import { useMedicationsStore } from '../../../store/medicationsStore';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

export default function MedicationIntakePage() {
  const { medicationIntakes, addMedicationIntake, removeMedicationIntake } = useHealthStore();
  const { medications } = useMedicationsStore();
  const [showForm, setShowForm] = useState(false);
  const today = new Date().toISOString().split('T')[0];
  const now = new Date().toTimeString().slice(0, 5);

  const [form, setForm] = useState({
    medicationName: '', date: today, time: now,
    dosage: '', quantity: '1', unit: 'таблетка', fromKit: false, notes: '',
  });

  function handleAdd() {
    addMedicationIntake({
      id: crypto.randomUUID(),
      medicationName: form.medicationName,
      date: form.date,
      time: form.time,
      dosage: form.dosage,
      quantity: +form.quantity,
      unit: form.unit,
      fromKit: form.fromKit,
      notes: form.notes || undefined,
    });
    setShowForm(false);
    setForm({ medicationName: '', date: today, time: now, dosage: '', quantity: '1', unit: 'таблетка', fromKit: false, notes: '' });
  }

  const sorted = useMemo(
    () => [...medicationIntakes].sort((a, b) => {
      const dateCompare = new Date(b.date).getTime() - new Date(a.date).getTime();
      if (dateCompare !== 0) return dateCompare;
      return b.time.localeCompare(a.time);
    }),
    [medicationIntakes]
  );

  const todayIntakes = sorted.filter((r) => r.date === today);

  // Group by date
  const grouped = useMemo(() => {
    const map = new Map<string, typeof sorted>();
    for (const r of sorted) {
      const list = map.get(r.date) || [];
      list.push(r);
      map.set(r.date, list);
    }
    return Array.from(map.entries());
  }, [sorted]);

  return (
    <>
      <Header title="Прийом ліків" breadcrumbs={[{ label: "Здоров'я", to: '/health' }, { label: 'Прийом ліків' }]} />
      <div className={styles.page}>
        <HealthTabs active="intake" />

        <div className={styles.statsRow} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Прийнято сьогодні</div>
            <div className={styles.statValue}>{todayIntakes.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього записів</div>
            <div className={styles.statValue}>{medicationIntakes.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>З аптечки</div>
            <div className={styles.statValue}>{medicationIntakes.filter((r) => r.fromKit).length}</div>
          </div>
        </div>

        <button className={styles.addButton} onClick={() => setShowForm(true)} style={{ marginBottom: 20 }}>
          + Записати прийом
        </button>

        {sorted.length === 0 ? (
          <div className={styles.card}>
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>💊</div>
              <div className={styles.emptyTitle}>Немає записів прийому</div>
              <div className={styles.emptyText}>Записуйте прийом ліків та вітамінів для відстеження</div>
            </div>
          </div>
        ) : (
          grouped.map(([date, records]) => (
            <div key={date} className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>{new Date(date).toLocaleDateString('uk', { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
                <span className={styles.listDate}>{records.length} прийомів</span>
              </div>
              <div className={styles.listGroup}>
                {records.map((r) => (
                  <div key={r.id} className={styles.listItem}>
                    <div className={styles.listIcon}>{r.fromKit ? '🏥' : '💊'}</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{r.medicationName}</div>
                      <div className={styles.listSubtitle}>
                        {r.time} | {r.quantity} {r.unit}
                        {r.dosage && ` | ${r.dosage}`}
                      </div>
                      {r.fromKit && <span className={`${styles.tag} ${styles.tagInfo}`}>З аптечки</span>}
                      {r.notes && <div className={styles.listSubtitle}>📝 {r.notes}</div>}
                    </div>
                    <button className={styles.deleteButton} onClick={() => removeMedicationIntake(r.id)}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}

        {showForm && (
          <div className={styles.formOverlay} onClick={() => setShowForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Записати прийом</h3>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Назва ліку/вітаміну</label>
                <input className={styles.formInput} value={form.medicationName}
                  onChange={(e) => setForm({ ...form, medicationName: e.target.value })}
                  list="med-suggestions"
                  placeholder="Парацетамол, Вітамін D..." />
                {medications.length > 0 && (
                  <datalist id="med-suggestions">
                    {medications.map((m) => (
                      <option key={m.id} value={m.name} />
                    ))}
                  </datalist>
                )}
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Дата</label>
                  <input type="date" className={styles.formInput} value={form.date}
                    onChange={(e) => setForm({ ...form, date: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Час</label>
                  <input type="time" className={styles.formInput} value={form.time}
                    onChange={(e) => setForm({ ...form, time: e.target.value })} />
                </div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Кількість</label>
                  <input type="number" className={styles.formInput} value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Одиниця</label>
                  <select className={styles.formSelect} value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}>
                    <option value="таблетка">Таблетка</option>
                    <option value="капсула">Капсула</option>
                    <option value="краплі">Краплі</option>
                    <option value="мл">мл</option>
                    <option value="мг">мг</option>
                    <option value="ложка">Ложка</option>
                    <option value="ін'єкція">Ін'єкція</option>
                    <option value="інше">Інше</option>
                  </select>
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Дозування</label>
                <input className={styles.formInput} value={form.dosage}
                  onChange={(e) => setForm({ ...form, dosage: e.target.value })}
                  placeholder="500 мг, 2000 МО..." />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.checkboxLabel}>
                  <input type="checkbox" checked={form.fromKit}
                    onChange={(e) => setForm({ ...form, fromKit: e.target.checked })} />
                  З аптечки
                </label>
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
