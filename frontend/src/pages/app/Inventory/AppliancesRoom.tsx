import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { Appliance, ApplianceLocation } from '../../../types/home';
import { applianceLocationLabels } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

const locations: ApplianceLocation[] = ['universal', 'kitchen', 'personal', 'bathroom', 'other'];

const statusLabels: Record<Appliance['status'], string> = {
  working: 'Працює',
  broken: 'Зламано',
  repair: 'На ремонті',
};

const statusColors: Record<Appliance['status'], string> = {
  working: 'var(--color-success)',
  broken: 'var(--color-danger)',
  repair: 'var(--color-warning)',
};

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

export default function AppliancesRoom() {
  const { appliances, addAppliance, updateAppliance, removeAppliance } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterLocation, setFilterLocation] = useState<ApplianceLocation | 'all'>('all');
  const conditionRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [serialNumber, setSerialNumber] = useState('');
  const [warrantyUntil, setWarrantyUntil] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [location, setLocation] = useState<ApplianceLocation>('universal');
  const [status, setStatus] = useState<Appliance['status']>('working');
  const [conditionPhoto, setConditionPhoto] = useState('');
  const [receiptPhoto, setReceiptPhoto] = useState('');
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setName(''); setBrand(''); setModel(''); setSerialNumber('');
    setWarrantyUntil(''); setPurchaseDate(''); setLocation('universal');
    setStatus('working'); setConditionPhoto(''); setReceiptPhoto('');
    setNotes(''); setEditingId(null); setShowForm(false);
  };

  const handleEdit = (item: Appliance) => {
    setName(item.name); setBrand(item.brand); setModel(item.model);
    setSerialNumber(item.serialNumber || '');
    setWarrantyUntil(item.warrantyUntil ? item.warrantyUntil.split('T')[0] : '');
    setPurchaseDate(item.purchaseDate ? item.purchaseDate.split('T')[0] : '');
    setLocation(item.location as ApplianceLocation || 'universal');
    setStatus(item.status); setConditionPhoto(item.conditionPhoto || '');
    setReceiptPhoto(item.receiptPhoto || ''); setNotes(item.notes);
    setEditingId(item.id); setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    const data = {
      name: name.trim(), brand: brand.trim(), model: model.trim(),
      serialNumber: serialNumber.trim(),
      warrantyUntil: warrantyUntil ? new Date(warrantyUntil).toISOString() : '',
      purchaseDate: purchaseDate ? new Date(purchaseDate).toISOString() : '',
      location, status, conditionPhoto, receiptPhoto, notes: notes.trim(),
    };
    if (editingId) {
      updateAppliance(editingId, data);
    } else {
      addAppliance({ id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() } as Appliance);
    }
    resetForm();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>, setter: (v: string) => void) => {
    const file = e.target.files?.[0];
    if (file) setter(await fileToBase64(file));
  };

  const filtered = filterLocation === 'all'
    ? appliances
    : appliances.filter((a) => (a.location || 'other') === filterLocation);

  const workingCount = appliances.filter((a) => a.status === 'working').length;
  const warrantyActive = appliances.filter(
    (a) => a.warrantyUntil && new Date(a.warrantyUntil) > new Date()
  ).length;

  return (
    <>
      <Header title="Техніка" />
      <div className={styles.page}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/inventory" style={{ color: 'var(--color-accent)', fontSize: '0.875rem' }}>
            &larr; Дім
          </Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього</div>
            <div className={styles.statValue}>{appliances.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Працює</div>
            <div className={styles.statValue}>{workingCount}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>На гарантії</div>
            <div className={styles.statValue}>{warrantyActive}</div>
          </div>
        </div>

        {/* Location filter */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
          <button
            onClick={() => setFilterLocation('all')}
            style={{
              padding: '8px 14px', borderRadius: 'var(--radius-md)',
              fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer',
              background: filterLocation === 'all' ? 'var(--color-accent)' : 'var(--color-surface)',
              color: filterLocation === 'all' ? 'white' : 'var(--color-text)',
              border: filterLocation === 'all' ? 'none' : '1px solid var(--color-border)',
            }}
          >
            Всі ({appliances.length})
          </button>
          {locations.map((loc) => {
            const count = appliances.filter((a) => (a.location || 'other') === loc).length;
            return (
              <button
                key={loc}
                onClick={() => setFilterLocation(loc)}
                style={{
                  padding: '8px 14px', borderRadius: 'var(--radius-md)',
                  fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer',
                  background: filterLocation === loc ? 'var(--color-accent)' : 'var(--color-surface)',
                  color: filterLocation === loc ? 'white' : 'var(--color-text)',
                  border: filterLocation === loc ? 'none' : '1px solid var(--color-border)',
                }}
              >
                {applianceLocationLabels[loc]} ({count})
              </button>
            );
          })}
        </div>

        <button
          className={styles.addButton}
          onClick={() => { resetForm(); setShowForm(!showForm); }}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {showForm ? 'Скасувати' : 'Додати техніку'}
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати' : 'Нова техніка'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Назва *</label>
                <input type="text" placeholder="Пилосос" value={name} onChange={(e) => setName(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Бренд</label>
                <input type="text" placeholder="Samsung" value={brand} onChange={(e) => setBrand(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Модель</label>
                <input type="text" placeholder="VC-3000" value={model} onChange={(e) => setModel(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Серійний номер</label>
                <input type="text" placeholder="SN-12345678" value={serialNumber} onChange={(e) => setSerialNumber(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Дата купівлі</label>
                <input type="date" value={purchaseDate} onChange={(e) => setPurchaseDate(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Гарантія до</label>
                <input type="date" value={warrantyUntil} onChange={(e) => setWarrantyUntil(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Категорія</label>
                <select value={location} onChange={(e) => setLocation(e.target.value as ApplianceLocation)} className={styles.filterSelect} style={{ width: '100%' }}>
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>{applianceLocationLabels[loc]}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Стан</label>
                <select value={status} onChange={(e) => setStatus(e.target.value as Appliance['status'])} className={styles.filterSelect} style={{ width: '100%' }}>
                  <option value="working">Працює</option>
                  <option value="broken">Зламано</option>
                  <option value="repair">На ремонті</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Фото стану</label>
                <input ref={conditionRef} type="file" accept="image/*" onChange={(e) => handleFile(e, setConditionPhoto)} className={styles.filterSelect} style={{ width: '100%' }} />
                {conditionPhoto && <img src={conditionPhoto} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-md)', marginTop: 8 }} />}
              </div>
              <div>
                <label style={labelStyle}>Фото чеку</label>
                <input ref={receiptRef} type="file" accept="image/*" onChange={(e) => handleFile(e, setReceiptPhoto)} className={styles.filterSelect} style={{ width: '100%' }} />
                {receiptPhoto && <img src={receiptPhoto} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-md)', marginTop: 8 }} />}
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
            <h3 className={styles.cardTitle}>Техніка</h3>
          </div>
          <div className={styles.transactionList}>
            {filtered.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                {filterLocation === 'all' ? 'Додайте першу техніку!' : 'Немає техніки в цій категорії'}
              </p>
            ) : (
              filtered.map((item) => {
                const warrantyOk = item.warrantyUntil && new Date(item.warrantyUntil) > new Date();
                return (
                  <div key={item.id} className={styles.transaction} style={{ alignItems: 'flex-start' }}>
                    {item.conditionPhoto ? (
                      <img src={item.conditionPhoto} alt="" style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 'var(--radius-md)', flexShrink: 0 }} />
                    ) : (
                      <div className={styles.txIcon} style={{ fontSize: '1.25rem' }}>
                        {item.status === 'working' ? '✅' : item.status === 'repair' ? '🔧' : '❌'}
                      </div>
                    )}
                    <div className={styles.txInfo}>
                      <div className={styles.txTitle}>
                        {item.name}
                        {item.brand && <span style={{ fontWeight: 400, color: 'var(--color-text-secondary)', marginLeft: 6 }}>{item.brand} {item.model}</span>}
                      </div>
                      <div className={styles.txSubtitle}>
                        <span style={{ color: statusColors[item.status] }}>{statusLabels[item.status]}</span>
                        {item.location && ` | ${applianceLocationLabels[item.location as ApplianceLocation] || item.location}`}
                        {item.serialNumber && ` | S/N: ${item.serialNumber}`}
                        {warrantyOk && ` | Гарантія до ${new Date(item.warrantyUntil).toLocaleDateString('uk')}`}
                      </div>
                      {item.receiptPhoto && (
                        <div style={{ marginTop: 6 }}>
                          <img src={item.receiptPhoto} alt="Чек" style={{ width: 60, height: 40, objectFit: 'cover', borderRadius: 4, border: '1px solid var(--color-border)', cursor: 'pointer' }} onClick={() => window.open(item.receiptPhoto, '_blank')} />
                          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)', marginLeft: 6 }}>Чек</span>
                        </div>
                      )}
                    </div>
                    <div className={styles.txRight}>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => handleEdit(item)} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Змінити</button>
                        <button onClick={() => removeAppliance(item.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>Видалити</button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}
