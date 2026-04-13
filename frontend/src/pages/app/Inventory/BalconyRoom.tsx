import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { Plant } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

export default function BalconyRoom() {
  const { plants, addPlant, updatePlant, removePlant } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [filterLocation, setFilterLocation] = useState<string>('all');

  const [name, setName] = useState('');
  const [species, setSpecies] = useState('');
  const [wateringSchedule, setWateringSchedule] = useState('');
  const [lastWatered, setLastWatered] = useState('');
  const [location, setLocation] = useState('Дім');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setName('');
    setSpecies('');
    setWateringSchedule('');
    setLastWatered('');
    setLocation('Дім');
    setNotes('');
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (plant: Plant) => {
    setName(plant.name);
    setSpecies(plant.species);
    setWateringSchedule(plant.wateringSchedule);
    setLastWatered(plant.lastWatered ? plant.lastWatered.split('T')[0] : '');
    setLocation(plant.location);
    setNotes(plant.notes);
    setEditingId(plant.id);
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;

    if (editingId) {
      updatePlant(editingId, {
        name: name.trim(),
        species: species.trim(),
        wateringSchedule: wateringSchedule.trim(),
        lastWatered: lastWatered ? new Date(lastWatered).toISOString() : '',
        location: location.trim(),
        notes: notes.trim(),
      });
    } else {
      const plant: Plant = {
        id: crypto.randomUUID(),
        name: name.trim(),
        species: species.trim(),
        wateringSchedule: wateringSchedule.trim(),
        lastWatered: lastWatered ? new Date(lastWatered).toISOString() : '',
        location: location.trim(),
        notes: notes.trim(),
        createdAt: new Date().toISOString(),
      };
      addPlant(plant);
    }
    resetForm();
  };

  return (
    <>
      <Header title="Балкон" />
      <div className={styles.page}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/inventory" style={{ color: 'var(--color-accent)', fontSize: '0.875rem' }}>
            &larr; Дім
          </Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Рослин</div>
            <div className={styles.statValue}>{plants.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Дім</div>
            <div className={styles.statValue}>{plants.filter((p) => p.location === 'Дім').length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Балкон</div>
            <div className={styles.statValue}>{plants.filter((p) => p.location === 'Балкон').length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Останній полив</div>
            <div className={styles.statValue} style={{ fontSize: '1.1rem' }}>
              {plants.length > 0 && plants.some((p) => p.lastWatered)
                ? new Date(
                    Math.max(
                      ...plants
                        .filter((p) => p.lastWatered)
                        .map((p) => new Date(p.lastWatered).getTime())
                    )
                  ).toLocaleDateString('uk')
                : '-'}
            </div>
          </div>
        </div>

        <div className={styles.filterBar}>
          <select
            value={filterLocation}
            onChange={(e) => setFilterLocation(e.target.value)}
            className={styles.filterSelect}
          >
            <option value="all">Всі локації</option>
            <option value="Дім">Дім</option>
            <option value="Балкон">Балкон</option>
            <option value="Кухня">Кухня</option>
            <option value="Спальня">Спальня</option>
            <option value="Ванна">Ванна</option>
          </select>
        </div>

        <button
          className={styles.addButton}
          onClick={() => { resetForm(); setShowForm(!showForm); }}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {showForm ? 'Скасувати' : 'Додати рослину'}
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати рослину' : 'Нова рослина'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>Назва *</label>
                <input type="text" placeholder="Наприклад: Фікус" value={name} onChange={(e) => setName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>Вид</label>
                <input type="text" placeholder="Наприклад: Ficus benjamina" value={species} onChange={(e) => setSpecies(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>Графік поливу</label>
                <input type="text" placeholder="Наприклад: кожні 3 дні" value={wateringSchedule} onChange={(e) => setWateringSchedule(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>Останній полив</label>
                <input type="date" value={lastWatered} onChange={(e) => setLastWatered(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>Розташування</label>
                <select value={location} onChange={(e) => setLocation(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }}>
                  <option value="Дім">Дім</option>
                  <option value="Балкон">Балкон</option>
                  <option value="Кухня">Кухня</option>
                  <option value="Спальня">Спальня</option>
                  <option value="Ванна">Ванна</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>Примітки</label>
                <textarea placeholder="Додаткова інформація..." value={notes} onChange={(e) => setNotes(e.target.value)} className={styles.filterSelect} style={{ width: '100%', minHeight: 60, resize: 'vertical' }} />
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
            <h3 className={styles.cardTitle}>
              Рослини{filterLocation !== 'all' ? ` (${filterLocation})` : ''}
            </h3>
          </div>
          <div className={styles.transactionList}>
            {plants.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                Додайте першу рослину!
              </p>
            ) : (
              plants.filter((p) => filterLocation === 'all' || p.location === filterLocation).map((plant) => (
                <div key={plant.id} className={styles.transaction}>
                  <div className={styles.txIcon}>🌱</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{plant.name}</div>
                    <div className={styles.txSubtitle}>
                      {[plant.species, plant.location, plant.wateringSchedule].filter(Boolean).join(' | ')}
                    </div>
                  </div>
                  <div className={styles.txRight}>
                    {plant.lastWatered && (
                      <div className={styles.txAmount}>
                        Полив: {new Date(plant.lastWatered).toLocaleDateString('uk')}
                      </div>
                    )}
                    <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                      <button onClick={() => handleEdit(plant)} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Змінити</button>
                      <button onClick={() => removePlant(plant.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Видалити</button>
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
