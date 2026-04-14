import { useState, useRef } from 'react';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { WardrobeItem } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '0.8125rem',
  color: 'var(--color-text-secondary)', marginBottom: 4,
};

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

export default function WardrobeCareRoom() {
  const { wardrobeItems, addWardrobeItem, updateWardrobeItem, removeWardrobeItem } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [photo, setPhoto] = useState('');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setName(''); setPhoto(''); setNotes('');
    setEditingId(null); setShowForm(false);
  };

  const careItems = wardrobeItems.filter((i) => i.category === 'care');

  const handleEdit = (item: WardrobeItem) => {
    setName(item.name); setPhoto(item.photo); setNotes(item.notes);
    setEditingId(item.id); setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    const data: Omit<WardrobeItem, 'id' | 'createdAt'> = {
      name: name.trim(), category: 'care', season: 'universal', weather: 'any',
      size: '', material: '', color: '',
      photo, notes: notes.trim(),
    };
    if (editingId) {
      updateWardrobeItem(editingId, data);
    } else {
      addWardrobeItem({ id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() });
    }
    resetForm();
  };

  const handlePhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) setPhoto(await fileToBase64(file));
  };

  return (
    <>
      <Header
        title="Догляд за одягом"
        breadcrumbs={[
          { label: 'Головна', path: '/home' },
          { label: 'Дім', path: '/inventory' },
          { label: 'Вітальня', path: '/inventory/living-room' },
          { label: 'Догляд за одягом' },
        ]}
      />
      <div className={styles.page}>
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Засобів догляду</div>
            <div className={styles.statValue}>{careItems.length}</div>
          </div>
        </div>

        <button
          className={styles.addButton}
          onClick={() => { resetForm(); setShowForm(!showForm); }}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
          {showForm ? 'Скасувати' : 'Додати'}
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати' : 'Додати засіб догляду'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Назва *</label>
                <input type="text" placeholder="Щітка для одягу" value={name} onChange={(e) => setName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Фото</label>
                <input ref={fileRef} type="file" accept="image/*" onChange={handlePhoto} className={styles.filterSelect} style={{ width: '100%' }} />
                {photo && (
                  <img src={photo} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-md)', marginTop: 8 }} />
                )}
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Примітки</label>
                <textarea placeholder="Додатково..." value={notes} onChange={(e) => setNotes(e.target.value)} className={styles.filterSelect} style={{ width: '100%', minHeight: 40, resize: 'vertical' }} />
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
            <h3 className={styles.cardTitle}>🧴 Догляд за гардеробом</h3>
          </div>
          <div className={styles.transactionList}>
            {careItems.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                Порожньо. Додайте перший засіб догляду!
              </p>
            ) : (
              careItems.map((item) => (
                <div key={item.id} className={styles.transaction} style={{ alignItems: 'flex-start' }}>
                  {item.photo ? (
                    <img src={item.photo} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 'var(--radius-md)', flexShrink: 0 }} />
                  ) : (
                    <div className={styles.txIcon}>🧴</div>
                  )}
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{item.name}</div>
                    {item.notes && <div className={styles.txSubtitle}>{item.notes}</div>}
                  </div>
                  <div className={styles.txRight}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => handleEdit(item)} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.75rem' }}>Змінити</button>
                      <button onClick={() => removeWardrobeItem(item.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem' }}>Видалити</button>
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
