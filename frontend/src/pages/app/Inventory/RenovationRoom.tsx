import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { HomeItem } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

const sections = [
  { key: 'materials', label: 'Матеріали' },
  { key: 'tasks', label: 'Завдання' },
  { key: 'expenses', label: 'Витрати' },
] as const;

type Section = typeof sections[number]['key'];

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '0.8125rem',
  color: 'var(--color-text-secondary)', marginBottom: 4,
};

export default function RenovationRoom() {
  const { renovation, addRenovationItem, removeRenovationItem } = useHomeStore();

  const [activeSection, setActiveSection] = useState<Section>('materials');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [unit, setUnit] = useState('шт');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setName(''); setQuantity(1); setUnit('шт'); setNotes(''); setShowForm(false);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    const item: HomeItem = {
      id: crypto.randomUUID(),
      name: name.trim(),
      quantity,
      unit,
      category: activeSection,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
    };
    addRenovationItem(activeSection, item);
    resetForm();
  };

  const getItems = (section: Section): HomeItem[] => {
    return (renovation[section] || []) as HomeItem[];
  };

  const totalItems = sections.reduce((sum, s) => sum + getItems(s.key).length, 0);
  const currentItems = getItems(activeSection);

  return (
    <>
      <Header title="Ремонт" />
      <div className={styles.page}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/inventory" style={{ color: 'var(--color-accent)', fontSize: '0.875rem' }}>
            &larr; Дім
          </Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього записів</div>
            <div className={styles.statValue}>{totalItems}</div>
          </div>
          {sections.map((s) => (
            <div key={s.key} className={styles.statCard}>
              <div className={styles.statLabel}>{s.label}</div>
              <div className={styles.statValue}>{getItems(s.key).length}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          {sections.map((s) => (
            <button
              key={s.key}
              onClick={() => { setActiveSection(s.key); resetForm(); }}
              style={{
                padding: '8px 14px', borderRadius: 'var(--radius-md)',
                fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer',
                background: activeSection === s.key ? 'var(--color-accent)' : 'var(--color-surface)',
                color: activeSection === s.key ? 'white' : 'var(--color-text)',
                border: activeSection === s.key ? 'none' : '1px solid var(--color-border)',
              }}
            >
              {s.label} ({getItems(s.key).length})
            </button>
          ))}
        </div>

        <button
          className={styles.addButton}
          onClick={() => setShowForm(!showForm)}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
          {showForm ? 'Скасувати' : 'Додати'}
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              Додати до: {sections.find((s) => s.key === activeSection)?.label}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Назва *</label>
                <input type="text" placeholder={activeSection === 'materials' ? 'Фарба біла' : activeSection === 'tasks' ? 'Покласти плитку' : 'Майстер'} value={name} onChange={(e) => setName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Кількість</label>
                <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Одиниця</label>
                <select value={unit} onChange={(e) => setUnit(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }}>
                  <option value="шт">шт</option>
                  <option value="кг">кг</option>
                  <option value="л">л</option>
                  <option value="м">м</option>
                  <option value="м²">м²</option>
                  <option value="грн">грн</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Примітки</label>
                <textarea placeholder="Додатково..." value={notes} onChange={(e) => setNotes(e.target.value)} className={styles.filterSelect} style={{ width: '100%', minHeight: 40, resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <button className={styles.addButton} onClick={handleSubmit}>Додати</button>
              <button onClick={resetForm} style={{ padding: '14px 24px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--color-text)', fontWeight: 600 }}>Скасувати</button>
            </div>
          </div>
        )}

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>{sections.find((s) => s.key === activeSection)?.label}</h3>
          </div>
          <div className={styles.transactionList}>
            {currentItems.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                Порожньо. Додайте перший запис!
              </p>
            ) : (
              currentItems.map((item) => (
                <div key={item.id} className={styles.transaction}>
                  <div className={styles.txIcon}>{activeSection === 'materials' ? '🧱' : activeSection === 'tasks' ? '📋' : '💰'}</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>
                      {item.name}
                      {item.quantity > 1 && <span style={{ fontWeight: 400, color: 'var(--color-text-secondary)', marginLeft: 6 }}>{item.quantity} {item.unit}</span>}
                    </div>
                    {item.notes && <div className={styles.txSubtitle}>{item.notes}</div>}
                  </div>
                  <button onClick={() => removeRenovationItem(activeSection, item.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem' }}>Видалити</button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
