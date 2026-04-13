import { useState } from 'react';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { Pet, PetVaccination } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

const speciesIcons: Record<string, string> = {
  'Кіт': '🐱', 'Собака': '🐕', 'Папуга': '🦜', "Хом'як": '🐹',
  'Кролик': '🐰', 'Рибки': '🐠', 'Черепаха': '🐢', 'Інше': '🐾',
};
const speciesOptions = Object.keys(speciesIcons);

const labelStyle: React.CSSProperties = {
  display: 'block', fontSize: '0.8125rem',
  color: 'var(--color-text-secondary)', marginBottom: 4,
};

type PetTab = 'health' | 'food' | 'documents';

export default function Pets() {
  const { pets, addPet, updatePet, removePet } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedPet, setExpandedPet] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<PetTab>('health');

  // Base form
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Кіт');
  const [breed, setBreed] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [gender, setGender] = useState('');
  const [color, setColor] = useState('');
  const [notes, setNotes] = useState('');

  // Vaccination form (inline add)
  const [vacName, setVacName] = useState('');
  const [vacDate, setVacDate] = useState('');
  const [vacNext, setVacNext] = useState('');
  const [vacNotes, setVacNotes] = useState('');

  // Health inline
  const [editWeight, setEditWeight] = useState('');
  const [editLastVet, setEditLastVet] = useState('');
  const [editHealthNotes, setEditHealthNotes] = useState('');

  // Food inline
  const [editFeedSched, setEditFeedSched] = useState('');
  const [editFoodType, setEditFoodType] = useState('');
  const [editFoodNotes, setEditFoodNotes] = useState('');

  // Documents inline
  const [editMicrochip, setEditMicrochip] = useState('');
  const [editPassport, setEditPassport] = useState('');
  const [editDocNotes, setEditDocNotes] = useState('');

  const resetForm = () => {
    setName(''); setSpecies('Кіт'); setBreed(''); setBirthDate('');
    setGender(''); setColor(''); setNotes('');
    setEditingId(null); setShowForm(false);
  };

  const handleEdit = (pet: Pet) => {
    setName(pet.name); setSpecies(pet.species); setBreed(pet.breed);
    setBirthDate(pet.birthDate ? pet.birthDate.split('T')[0] : '');
    setGender(pet.gender || ''); setColor(pet.color || '');
    setNotes(pet.notes);
    setEditingId(pet.id); setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    const data: Omit<Pet, 'id' | 'createdAt'> = {
      name: name.trim(), species, breed: breed.trim(),
      birthDate: birthDate ? new Date(birthDate).toISOString() : '',
      gender: gender.trim(), color: color.trim(),
      weight: '', vaccinations: [], lastVetVisit: '', healthNotes: '',
      feedingSchedule: '', foodType: '', foodNotes: '',
      microchip: '', passport: '', documentNotes: '',
      notes: notes.trim(),
    };
    if (editingId) {
      // Keep existing sub-fields when editing base info
      const existing = pets.find((p) => p.id === editingId);
      updatePet(editingId, {
        name: data.name, species: data.species, breed: data.breed,
        birthDate: data.birthDate, gender: data.gender, color: data.color,
        notes: data.notes,
        // Preserve existing sub-sections
        ...(existing ? {
          weight: existing.weight, vaccinations: existing.vaccinations,
          lastVetVisit: existing.lastVetVisit, healthNotes: existing.healthNotes,
          feedingSchedule: existing.feedingSchedule, foodType: existing.foodType,
          foodNotes: existing.foodNotes, microchip: existing.microchip,
          passport: existing.passport, documentNotes: existing.documentNotes,
        } : {}),
      });
    } else {
      addPet({ id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() });
    }
    resetForm();
  };

  const openPetDetails = (pet: Pet) => {
    setExpandedPet(expandedPet === pet.id ? null : pet.id);
    setActiveTab('health');
    // Load inline edit values
    setEditWeight(pet.weight || '');
    setEditLastVet(pet.lastVetVisit ? pet.lastVetVisit.split('T')[0] : '');
    setEditHealthNotes(pet.healthNotes || '');
    setEditFeedSched(pet.feedingSchedule || '');
    setEditFoodType(pet.foodType || '');
    setEditFoodNotes(pet.foodNotes || '');
    setEditMicrochip(pet.microchip || '');
    setEditPassport(pet.passport || '');
    setEditDocNotes(pet.documentNotes || '');
  };

  const saveHealth = (petId: string) => {
    updatePet(petId, {
      weight: editWeight.trim(),
      lastVetVisit: editLastVet ? new Date(editLastVet).toISOString() : '',
      healthNotes: editHealthNotes.trim(),
    });
  };

  const saveFood = (petId: string) => {
    updatePet(petId, {
      feedingSchedule: editFeedSched.trim(),
      foodType: editFoodType.trim(),
      foodNotes: editFoodNotes.trim(),
    });
  };

  const saveDocs = (petId: string) => {
    updatePet(petId, {
      microchip: editMicrochip.trim(),
      passport: editPassport.trim(),
      documentNotes: editDocNotes.trim(),
    });
  };

  const addVaccination = (petId: string) => {
    if (!vacName.trim()) return;
    const pet = pets.find((p) => p.id === petId);
    if (!pet) return;
    const vac: PetVaccination = {
      id: crypto.randomUUID(),
      name: vacName.trim(),
      date: vacDate ? new Date(vacDate).toISOString() : '',
      nextDate: vacNext ? new Date(vacNext).toISOString() : '',
      notes: vacNotes.trim(),
    };
    updatePet(petId, { vaccinations: [...(pet.vaccinations || []), vac] });
    setVacName(''); setVacDate(''); setVacNext(''); setVacNotes('');
  };

  const removeVaccination = (petId: string, vacId: string) => {
    const pet = pets.find((p) => p.id === petId);
    if (!pet) return;
    updatePet(petId, { vaccinations: (pet.vaccinations || []).filter((v) => v.id !== vacId) });
  };

  const getAge = (bd: string) => {
    if (!bd) return '';
    const diff = Date.now() - new Date(bd).getTime();
    const y = Math.floor(diff / (365.25 * 24 * 3600000));
    const m = Math.floor((diff % (365.25 * 24 * 3600000)) / (30.44 * 24 * 3600000));
    return y > 0 ? `${y} р. ${m} міс.` : `${m} міс.`;
  };

  const tabBtn = (tab: PetTab, label: string) => (
    <button
      onClick={() => setActiveTab(tab)}
      style={{
        padding: '8px 16px', borderRadius: 'var(--radius-md)',
        fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', border: 'none',
        background: activeTab === tab ? 'var(--color-accent)' : 'var(--color-bg)',
        color: activeTab === tab ? 'white' : 'var(--color-text)',
      }}
    >{label}</button>
  );

  return (
    <>
      <Header title="Домашні тварини" />
      <div className={styles.page}>
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього</div>
            <div className={styles.statValue}>{pets.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Видів</div>
            <div className={styles.statValue}>{new Set(pets.map((p) => p.species)).size}</div>
          </div>
        </div>

        <button
          className={styles.addButton}
          onClick={() => { resetForm(); setShowForm(!showForm); }}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
          {showForm ? 'Скасувати' : 'Додати тварину'}
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати' : 'Нова тварина'} (базова інформація)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Ім'я *</label>
                <input type="text" placeholder="Барсик" value={name} onChange={(e) => setName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Вид</label>
                <select value={species} onChange={(e) => setSpecies(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }}>
                  {speciesOptions.map((s) => <option key={s} value={s}>{speciesIcons[s]} {s}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Порода</label>
                <input type="text" placeholder="Британський" value={breed} onChange={(e) => setBreed(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Дата народження</label>
                <input type="date" value={birthDate} onChange={(e) => setBirthDate(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Стать</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }}>
                  <option value="">-</option>
                  <option value="male">Хлопчик</option>
                  <option value="female">Дівчинка</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Колір/Окрас</label>
                <input type="text" placeholder="Рудий" value={color} onChange={(e) => setColor(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>Загальні примітки</label>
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
            <h3 className={styles.cardTitle}>Тваринки</h3>
          </div>
          <div className={styles.transactionList}>
            {pets.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                Додайте першу тваринку!
              </p>
            ) : (
              pets.map((pet) => (
                <div key={pet.id}>
                  <div className={styles.transaction} style={{ cursor: 'pointer' }} onClick={() => openPetDetails(pet)}>
                    <div className={styles.txIcon} style={{ fontSize: '1.5rem' }}>
                      {speciesIcons[pet.species] || '🐾'}
                    </div>
                    <div className={styles.txInfo}>
                      <div className={styles.txTitle}>
                        {pet.name}
                        {pet.breed && <span style={{ fontWeight: 400, color: 'var(--color-text-secondary)', marginLeft: 6 }}>{pet.breed}</span>}
                      </div>
                      <div className={styles.txSubtitle}>
                        {pet.species}
                        {pet.birthDate && ` | ${getAge(pet.birthDate)}`}
                        {pet.weight && ` | ${pet.weight}`}
                        {pet.gender && ` | ${pet.gender === 'male' ? '♂' : '♀'}`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={(e) => { e.stopPropagation(); handleEdit(pet); }} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Змінити</button>
                      <button onClick={(e) => { e.stopPropagation(); removePet(pet.id); }} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Видалити</button>
                    </div>
                  </div>

                  {/* Expanded details */}
                  {expandedPet === pet.id && (
                    <div style={{ padding: '12px 16px 20px', borderTop: '1px solid var(--color-border)' }}>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                        {tabBtn('health', 'Здоров\'я')}
                        {tabBtn('food', 'Їжа')}
                        {tabBtn('documents', 'Документи')}
                      </div>

                      {/* HEALTH TAB */}
                      {activeTab === 'health' && (
                        <div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10, marginBottom: 12 }}>
                            <div>
                              <label style={labelStyle}>Вага</label>
                              <input type="text" placeholder="4.5 кг" value={editWeight} onChange={(e) => setEditWeight(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                            </div>
                            <div>
                              <label style={labelStyle}>Останній ветвізит</label>
                              <input type="date" value={editLastVet} onChange={(e) => setEditLastVet(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                            </div>
                            <div style={{ gridColumn: '1 / -1' }}>
                              <label style={labelStyle}>Примітки здоров'я</label>
                              <textarea value={editHealthNotes} onChange={(e) => setEditHealthNotes(e.target.value)} placeholder="Хвороби, особливості..." className={styles.filterSelect} style={{ width: '100%', minHeight: 40, resize: 'vertical' }} />
                            </div>
                          </div>
                          <button onClick={() => saveHealth(pet.id)} className={styles.addButton} style={{ marginBottom: 16, padding: '10px 20px', fontSize: '0.8125rem' }}>Зберегти здоров'я</button>

                          {/* Vaccinations */}
                          <h4 style={{ fontSize: '0.9375rem', marginBottom: 8 }}>Щеплення ({(pet.vaccinations || []).length})</h4>
                          {(pet.vaccinations || []).map((v) => (
                            <div key={v.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: '1px solid var(--color-border)', fontSize: '0.8125rem' }}>
                              <span style={{ fontWeight: 600, minWidth: 120 }}>{v.name}</span>
                              <span style={{ color: 'var(--color-text-secondary)' }}>
                                {v.date ? new Date(v.date).toLocaleDateString('uk') : '-'}
                              </span>
                              {v.nextDate && (
                                <span style={{ color: 'var(--color-warning)', fontSize: '0.75rem' }}>
                                  наступне: {new Date(v.nextDate).toLocaleDateString('uk')}
                                </span>
                              )}
                              {v.notes && <span style={{ color: 'var(--color-muted)', fontStyle: 'italic' }}>{v.notes}</span>}
                              <button onClick={() => removeVaccination(pet.id, v.id)} style={{ marginLeft: 'auto', background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem' }}>x</button>
                            </div>
                          ))}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8, marginTop: 10 }}>
                            <input type="text" placeholder="Назва щеплення" value={vacName} onChange={(e) => setVacName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                            <input type="date" value={vacDate} onChange={(e) => setVacDate(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} title="Дата" />
                            <input type="date" value={vacNext} onChange={(e) => setVacNext(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} title="Наступне" />
                            <input type="text" placeholder="Примітка" value={vacNotes} onChange={(e) => setVacNotes(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                          </div>
                          <button onClick={() => addVaccination(pet.id)} style={{ marginTop: 8, background: 'none', border: '1px dashed var(--color-border)', borderRadius: 'var(--radius-md)', padding: '8px 16px', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.8125rem' }}>+ Додати щеплення</button>
                        </div>
                      )}

                      {/* FOOD TAB */}
                      {activeTab === 'food' && (
                        <div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                            <div>
                              <label style={labelStyle}>Графік годування</label>
                              <input type="text" placeholder="2 рази на день" value={editFeedSched} onChange={(e) => setEditFeedSched(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                            </div>
                            <div>
                              <label style={labelStyle}>Тип корму</label>
                              <input type="text" placeholder="Сухий Royal Canin" value={editFoodType} onChange={(e) => setEditFoodType(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                            </div>
                            <div style={{ gridColumn: '1 / -1' }}>
                              <label style={labelStyle}>Примітки щодо їжі</label>
                              <textarea value={editFoodNotes} onChange={(e) => setEditFoodNotes(e.target.value)} placeholder="Алергії, уподобання..." className={styles.filterSelect} style={{ width: '100%', minHeight: 40, resize: 'vertical' }} />
                            </div>
                          </div>
                          <button onClick={() => saveFood(pet.id)} className={styles.addButton} style={{ marginTop: 12, padding: '10px 20px', fontSize: '0.8125rem' }}>Зберегти їжу</button>
                        </div>
                      )}

                      {/* DOCUMENTS TAB */}
                      {activeTab === 'documents' && (
                        <div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
                            <div>
                              <label style={labelStyle}>Мікрочіп</label>
                              <input type="text" placeholder="Номер мікрочіпа" value={editMicrochip} onChange={(e) => setEditMicrochip(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                            </div>
                            <div>
                              <label style={labelStyle}>Паспорт</label>
                              <input type="text" placeholder="Номер паспорта" value={editPassport} onChange={(e) => setEditPassport(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                            </div>
                            <div style={{ gridColumn: '1 / -1' }}>
                              <label style={labelStyle}>Примітки до документів</label>
                              <textarea value={editDocNotes} onChange={(e) => setEditDocNotes(e.target.value)} placeholder="Страхівка, реєстрація..." className={styles.filterSelect} style={{ width: '100%', minHeight: 40, resize: 'vertical' }} />
                            </div>
                          </div>
                          <button onClick={() => saveDocs(pet.id)} className={styles.addButton} style={{ marginTop: 12, padding: '10px 20px', fontSize: '0.8125rem' }}>Зберегти документи</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  );
}
