import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { HomeItem } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

type Section = 'hygiene' | 'makeup' | 'chemicals';

const sectionLabels: Record<Section, string> = {
  hygiene: 'Гігієнічні засоби',
  makeup: 'Макіяж',
  chemicals: 'Хімічні засоби',
};

const sectionIcons: Record<Section, string> = {
  hygiene: '🧴',
  makeup: '💄',
  chemicals: '🧹',
};

export default function BathroomRoom() {
  const [tab, setTab] = useState<Section>('hygiene');
  const {
    bathroomHygiene,
    bathroomMakeup,
    bathroomChemicals,
    addBathroomItem,
    removeBathroomItem,
  } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formQty, setFormQty] = useState(1);
  const [formUnit, setFormUnit] = useState('шт');
  const [formNotes, setFormNotes] = useState('');

  const getItems = (): HomeItem[] => {
    if (tab === 'hygiene') return bathroomHygiene;
    if (tab === 'makeup') return bathroomMakeup;
    return bathroomChemicals;
  };

  const handleAdd = () => {
    if (!formName.trim()) return;
    const item: HomeItem = {
      id: crypto.randomUUID(),
      name: formName.trim(),
      quantity: formQty,
      unit: formUnit,
      category: tab,
      notes: formNotes.trim(),
      createdAt: new Date().toISOString(),
    };
    addBathroomItem(tab, item);
    setFormName('');
    setFormQty(1);
    setFormNotes('');
    setShowForm(false);
  };

  const items = getItems();

  return (
    <>
      <Header title="Ванна" />
      <div className={styles.page}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/inventory" style={{ color: 'var(--color-accent)', fontSize: '0.875rem' }}>
            &larr; Дім
          </Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Гігієна</div>
            <div className={styles.statValue}>{bathroomHygiene.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Макіяж</div>
            <div className={styles.statValue}>{bathroomMakeup.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Хімія</div>
            <div className={styles.statValue}>{bathroomChemicals.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього</div>
            <div className={styles.statValue}>
              {bathroomHygiene.length + bathroomMakeup.length + bathroomChemicals.length}
            </div>
          </div>
        </div>

        <div className={styles.tabs}>
          {(['hygiene', 'makeup', 'chemicals'] as Section[]).map((s) => (
            <button
              key={s}
              className={`${styles.tab} ${tab === s ? styles.tabActive : ''}`}
              onClick={() => { setTab(s); setShowForm(false); }}
            >
              {sectionIcons[s]} {sectionLabels[s]}
            </button>
          ))}
        </div>

        <button
          className={styles.addButton}
          onClick={() => setShowForm(!showForm)}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          Додати до "{sectionLabels[tab]}"
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
              <input type="text" placeholder="Назва" value={formName} onChange={(e) => setFormName(e.target.value)} className={styles.filterSelect} />
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="number" placeholder="К-сть" value={formQty} onChange={(e) => setFormQty(Number(e.target.value))} className={styles.filterSelect} style={{ flex: 1 }} min={1} />
                <input type="text" placeholder="Од." value={formUnit} onChange={(e) => setFormUnit(e.target.value)} className={styles.filterSelect} style={{ width: 80 }} />
              </div>
              <input type="text" placeholder="Примітки" value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className={styles.filterSelect} />
            </div>
            <button className={styles.addButton} onClick={handleAdd} style={{ marginTop: 12 }}>
              Додати
            </button>
          </div>
        )}

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>{sectionLabels[tab]}</h3>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              {items.length} шт
            </span>
          </div>
          <div className={styles.transactionList}>
            {items.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                Поки що порожньо
              </p>
            ) : (
              items.map((item) => (
                <div key={item.id} className={styles.transaction}>
                  <div className={styles.txIcon}>{sectionIcons[tab]}</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{item.name}</div>
                    {item.notes && <div className={styles.txSubtitle}>{item.notes}</div>}
                  </div>
                  <div className={styles.txRight}>
                    <div className={styles.txAmount}>{item.quantity} {item.unit}</div>
                    <button
                      onClick={() => removeBathroomItem(tab, item.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem', padding: '4px 0' }}
                    >
                      Видалити
                    </button>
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
