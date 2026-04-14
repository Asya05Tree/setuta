import { useState, useRef } from 'react';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { WardrobeItem, Outfit, WardrobeCategory, WardrobeSeason, WardrobeWeather } from '../../../types/home';
import { wardrobeSeasonLabels, wardrobeWeatherLabels, wardrobeCategoryLabels } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

const categories: WardrobeCategory[] = ['clothing', 'shoes', 'accessories'];
const seasons: WardrobeSeason[] = ['winter', 'spring', 'summer', 'autumn', 'demi', 'universal'];
const weathers: WardrobeWeather[] = ['cold', 'cool', 'warm', 'hot', 'rain', 'any'];

const categoryIcons: Record<WardrobeCategory, string> = {
  clothing: '👕', shoes: '👟', accessories: '👜', care: '🧴',
};

type Tab = 'items' | 'outfits';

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

export default function HallwayRoom() {
  const { wardrobeItems, addWardrobeItem, updateWardrobeItem, removeWardrobeItem, outfits, addOutfit, removeOutfit } = useHomeStore();

  const [tab, setTab] = useState<Tab>('items');
  const [activeCategory, setActiveCategory] = useState<WardrobeCategory>('clothing');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Item form state
  const [name, setName] = useState('');
  const [season, setSeason] = useState<WardrobeSeason>('universal');
  const [weather, setWeather] = useState<WardrobeWeather>('any');
  const [size, setSize] = useState('');
  const [material, setMaterial] = useState('');
  const [color, setColor] = useState('');
  const [photo, setPhoto] = useState('');
  const [notes, setNotes] = useState('');

  // Outfit form state
  const [showOutfitForm, setShowOutfitForm] = useState(false);
  const [outfitName, setOutfitName] = useState('');
  const [outfitSeason, setOutfitSeason] = useState<WardrobeSeason>('universal');
  const [outfitNotes, setOutfitNotes] = useState('');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  const resetForm = () => {
    setName(''); setSeason('universal'); setWeather('any'); setSize('');
    setMaterial(''); setColor(''); setPhoto(''); setNotes('');
    setEditingId(null); setShowForm(false);
  };

  const handleEdit = (item: WardrobeItem) => {
    setName(item.name); setSeason(item.season); setWeather(item.weather);
    setSize(item.size); setMaterial(item.material); setColor(item.color);
    setPhoto(item.photo); setNotes(item.notes); setActiveCategory(item.category);
    setEditingId(item.id); setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    const data: Omit<WardrobeItem, 'id' | 'createdAt'> = {
      name: name.trim(), category: activeCategory, season, weather,
      size: size.trim(), material: material.trim(), color: color.trim(),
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

  const handleOutfitSubmit = () => {
    if (!outfitName.trim() || selectedItemIds.length === 0) return;
    addOutfit({
      id: crypto.randomUUID(),
      name: outfitName.trim(),
      itemIds: selectedItemIds,
      season: outfitSeason,
      notes: outfitNotes.trim(),
      createdAt: new Date().toISOString(),
    });
    setOutfitName(''); setOutfitSeason('universal'); setOutfitNotes('');
    setSelectedItemIds([]); setShowOutfitForm(false);
  };

  const toggleItemForOutfit = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const filteredItems = wardrobeItems.filter((i) => i.category === activeCategory);
  const wearableItems = wardrobeItems.filter((i) => i.category !== 'care');

  const totalByCategory = (cat: WardrobeCategory) => wardrobeItems.filter((i) => i.category === cat).length;

  return (
    <>
      <Header
        title="Гардероб"
        breadcrumbs={[
          { label: 'Головна', path: '/home' },
          { label: 'Дім', path: '/inventory' },
          { label: 'Вітальня', path: '/inventory/living-room' },
          { label: 'Гардероб' },
        ]}
      />
      <div className={styles.page}>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього речей</div>
            <div className={styles.statValue}>{wardrobeItems.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Образів</div>
            <div className={styles.statValue}>{outfits.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Одяг</div>
            <div className={styles.statValue}>{totalByCategory('clothing')}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Взуття</div>
            <div className={styles.statValue}>{totalByCategory('shoes')}</div>
          </div>
        </div>

        {/* Main tabs: Items / Outfits */}
        <div className={styles.tabs} style={{ marginBottom: 16 }}>
          <button className={`${styles.tab} ${tab === 'items' ? styles.tabActive : ''}`} onClick={() => setTab('items')}>Речі</button>
          <button className={`${styles.tab} ${tab === 'outfits' ? styles.tabActive : ''}`} onClick={() => setTab('outfits')}>Образи</button>
        </div>

        {tab === 'items' && (
          <>
            {/* Category tabs */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => { setActiveCategory(cat); resetForm(); }}
                  style={{
                    padding: '8px 14px', borderRadius: 'var(--radius-md)',
                    fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer',
                    background: activeCategory === cat ? 'var(--color-accent)' : 'var(--color-surface)',
                    color: activeCategory === cat ? 'white' : 'var(--color-text)',
                    border: activeCategory === cat ? 'none' : '1px solid var(--color-border)',
                  }}
                >
                  {categoryIcons[cat]} {wardrobeCategoryLabels[cat]} ({totalByCategory(cat)})
                </button>
              ))}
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
                  {editingId ? 'Редагувати' : `Додати: ${wardrobeCategoryLabels[activeCategory]}`}
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Назва *</label>
                    <input type="text" placeholder="Куртка зимова" value={name} onChange={(e) => setName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                  </div>
                  {activeCategory !== 'care' && (
                    <>
                      <div>
                        <label style={labelStyle}>Пора року</label>
                        <select value={season} onChange={(e) => setSeason(e.target.value as WardrobeSeason)} className={styles.filterSelect} style={{ width: '100%' }}>
                          {seasons.map((s) => <option key={s} value={s}>{wardrobeSeasonLabels[s]}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Погода</label>
                        <select value={weather} onChange={(e) => setWeather(e.target.value as WardrobeWeather)} className={styles.filterSelect} style={{ width: '100%' }}>
                          {weathers.map((w) => <option key={w} value={w}>{wardrobeWeatherLabels[w]}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={labelStyle}>Розмір</label>
                        <input type="text" placeholder="M / 42 / 28" value={size} onChange={(e) => setSize(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                      </div>
                      <div>
                        <label style={labelStyle}>Матеріал</label>
                        <input type="text" placeholder="Бавовна, шовк..." value={material} onChange={(e) => setMaterial(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                      </div>
                      <div>
                        <label style={labelStyle}>Колір</label>
                        <input type="text" placeholder="Чорний" value={color} onChange={(e) => setColor(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                      </div>
                    </>
                  )}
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
                <h3 className={styles.cardTitle}>{categoryIcons[activeCategory]} {wardrobeCategoryLabels[activeCategory]}</h3>
              </div>
              <div className={styles.transactionList}>
                {filteredItems.length === 0 ? (
                  <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                    Порожньо. Додайте першу річ!
                  </p>
                ) : (
                  filteredItems.map((item) => (
                    <div key={item.id} className={styles.transaction} style={{ alignItems: 'flex-start' }}>
                      {item.photo ? (
                        <img src={item.photo} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 'var(--radius-md)', flexShrink: 0 }} />
                      ) : (
                        <div className={styles.txIcon}>{categoryIcons[item.category]}</div>
                      )}
                      <div className={styles.txInfo}>
                        <div className={styles.txTitle}>{item.name}</div>
                        <div className={styles.txSubtitle}>
                          {item.category !== 'care' && (
                            <>
                              {wardrobeSeasonLabels[item.season]}
                              {item.size && ` | ${item.size}`}
                              {item.material && ` | ${item.material}`}
                              {item.color && ` | ${item.color}`}
                            </>
                          )}
                          {item.notes && <> | {item.notes}</>}
                        </div>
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
          </>
        )}

        {tab === 'outfits' && (
          <>
            <button
              className={styles.addButton}
              onClick={() => setShowOutfitForm(!showOutfitForm)}
              style={{ marginBottom: 20 }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
              {showOutfitForm ? 'Скасувати' : 'Створити образ'}
            </button>

            {showOutfitForm && (
              <div className={styles.card} style={{ marginBottom: 20 }}>
                <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>Новий образ</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Назва образу *</label>
                    <input type="text" placeholder="Весняний casual" value={outfitName} onChange={(e) => setOutfitName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                  </div>
                  <div>
                    <label style={labelStyle}>Пора року</label>
                    <select value={outfitSeason} onChange={(e) => setOutfitSeason(e.target.value as WardrobeSeason)} className={styles.filterSelect} style={{ width: '100%' }}>
                      {seasons.map((s) => <option key={s} value={s}>{wardrobeSeasonLabels[s]}</option>)}
                    </select>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Примітки</label>
                    <textarea placeholder="Для якого випадку..." value={outfitNotes} onChange={(e) => setOutfitNotes(e.target.value)} className={styles.filterSelect} style={{ width: '100%', minHeight: 40, resize: 'vertical' }} />
                  </div>
                </div>

                <div style={{ marginTop: 16 }}>
                  <label style={{ ...labelStyle, marginBottom: 8 }}>Оберіть речі для образу ({selectedItemIds.length} обрано):</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
                    {wearableItems.map((item) => {
                      const selected = selectedItemIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => toggleItemForOutfit(item.id)}
                          style={{
                            padding: 10, borderRadius: 'var(--radius-md)', cursor: 'pointer',
                            border: `2px solid ${selected ? 'var(--color-accent)' : 'var(--color-border)'}`,
                            background: selected ? 'var(--color-accent-light)' : 'var(--color-bg)',
                            display: 'flex', alignItems: 'center', gap: 8,
                          }}
                        >
                          {item.photo ? (
                            <img src={item.photo} alt="" style={{ width: 32, height: 32, objectFit: 'cover', borderRadius: 4 }} />
                          ) : (
                            <span>{categoryIcons[item.category]}</span>
                          )}
                          <div style={{ fontSize: '0.8125rem', fontWeight: 500 }}>{item.name}</div>
                        </div>
                      );
                    })}
                    {wearableItems.length === 0 && (
                      <p style={{ color: 'var(--color-text-secondary)', gridColumn: '1/-1', textAlign: 'center', padding: 16 }}>
                        Спочатку додайте речі в гардероб
                      </p>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                  <button className={styles.addButton} onClick={handleOutfitSubmit}>Створити образ</button>
                  <button onClick={() => { setShowOutfitForm(false); setSelectedItemIds([]); }} style={{ padding: '14px 24px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--color-text)', fontWeight: 600 }}>Скасувати</button>
                </div>
              </div>
            )}

            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>Мої образи</h3>
              </div>
              <div className={styles.transactionList}>
                {outfits.length === 0 ? (
                  <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                    Створіть перший образ з наявних речей!
                  </p>
                ) : (
                  outfits.map((outfit) => {
                    const items = outfit.itemIds.map((id) => wardrobeItems.find((w) => w.id === id)).filter(Boolean) as WardrobeItem[];
                    return (
                      <div key={outfit.id} className={styles.transaction} style={{ flexDirection: 'column', alignItems: 'stretch', gap: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div className={styles.txTitle}>{outfit.name}</div>
                            <div className={styles.txSubtitle}>{wardrobeSeasonLabels[outfit.season]} {outfit.notes && `| ${outfit.notes}`}</div>
                          </div>
                          <button onClick={() => removeOutfit(outfit.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem' }}>Видалити</button>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {items.map((item) => (
                            <div key={item.id} style={{
                              padding: '6px 10px', background: 'var(--color-bg)', borderRadius: 'var(--radius-sm)',
                              border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', gap: 6,
                              fontSize: '0.8125rem',
                            }}>
                              {item.photo ? (
                                <img src={item.photo} alt="" style={{ width: 24, height: 24, objectFit: 'cover', borderRadius: 4 }} />
                              ) : (
                                <span>{categoryIcons[item.category]}</span>
                              )}
                              {item.name}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}
