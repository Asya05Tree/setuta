import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { Tool } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

const conditionLabels: Record<Tool['condition'], string> = {
  good: 'Добрий',
  fair: 'Задовільний',
  poor: 'Поганий',
};

const conditionColors: Record<Tool['condition'], string> = {
  good: 'var(--color-success)',
  fair: 'var(--color-warning)',
  poor: 'var(--color-danger)',
};

const toolCategories = [
  'Ручний', 'Електро', 'Вимірювальний', 'Садовий', 'Сантехніка', 'Інше',
];

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.8125rem',
  color: 'var(--color-text-secondary)',
  marginBottom: 4,
};

export default function ToolsRoom() {
  const { tools, addTool, updateTool, removeTool } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Ручний');
  const [quantity, setQuantity] = useState(1);
  const [condition, setCondition] = useState<Tool['condition']>('good');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setName(''); setCategory('Ручний'); setQuantity(1);
    setCondition('good'); setLocation(''); setNotes('');
    setEditingId(null); setShowForm(false);
  };

  const handleEdit = (item: Tool) => {
    setName(item.name); setCategory(item.category); setQuantity(item.quantity);
    setCondition(item.condition); setLocation(item.location); setNotes(item.notes);
    setEditingId(item.id); setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    const data = {
      name: name.trim(), category, quantity,
      condition, location: location.trim(), notes: notes.trim(),
    };
    if (editingId) {
      updateTool(editingId, data);
    } else {
      addTool({ id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() });
    }
    resetForm();
  };

  const totalItems = tools.reduce((sum, t) => sum + t.quantity, 0);

  return (
    <>
      <Header title="Інструменти" />
      <div className={styles.page}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/inventory" style={{ color: 'var(--color-accent)', fontSize: '0.875rem' }}>
            &larr; Дім
          </Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Типів</div>
            <div className={styles.statValue}>{tools.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього штук</div>
            <div className={styles.statValue}>{totalItems}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Категорій</div>
            <div className={styles.statValue}>
              {new Set(tools.map((t) => t.category)).size}
            </div>
          </div>
        </div>

        <button
          className={styles.addButton}
          onClick={() => { resetForm(); setShowForm(!showForm); }}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {showForm ? 'Скасувати' : 'Додати інструмент'}
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати' : 'Новий інструмент'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Назва *</label>
                <input type="text" placeholder="Молоток" value={name} onChange={(e) => setName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Категорія</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }}>
                  {toolCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Кількість</label>
                <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Стан</label>
                <select value={condition} onChange={(e) => setCondition(e.target.value as Tool['condition'])} className={styles.filterSelect} style={{ width: '100%' }}>
                  <option value="good">Добрий</option>
                  <option value="fair">Задовільний</option>
                  <option value="poor">Поганий</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Де зберігається</label>
                <input type="text" placeholder="Балкон" value={location} onChange={(e) => setLocation(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Примітки</label>
                <textarea placeholder="Додатково..." value={notes} onChange={(e) => setNotes(e.target.value)} className={styles.filterSelect} style={{ width: '100%', minHeight: 50, resize: 'vertical' }} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <button className={styles.addButton} onClick={handleSubmit}>{editingId ? 'Зберегти' : 'Додати'}</button>
              <button onClick={resetForm} style={{ padding: '14px 24px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--color-text)', fontWeight: 600 }}>Скасувати</button>
            </div>
          </div>
        )}

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Інструменти</h3>
          </div>
          <div className={styles.transactionList}>
            {tools.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                Додайте перший інструмент!
              </p>
            ) : (
              tools.map((item) => (
                <div key={item.id} className={styles.transaction}>
                  <div className={styles.txIcon} style={{ fontSize: '1.25rem' }}>🔧</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>
                      {item.name}
                      {item.quantity > 1 && <span style={{ fontWeight: 400, color: 'var(--color-text-secondary)', marginLeft: 6 }}>x{item.quantity}</span>}
                    </div>
                    <div className={styles.txSubtitle}>
                      {item.category}
                      {' | '}
                      <span style={{ color: conditionColors[item.condition] }}>{conditionLabels[item.condition]}</span>
                      {item.location && ` | ${item.location}`}
                    </div>
                  </div>
                  <div className={styles.txRight}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => handleEdit(item)} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Змінити</button>
                      <button onClick={() => removeTool(item.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Видалити</button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
