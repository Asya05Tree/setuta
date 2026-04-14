import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { Vehicle, VehicleType, VehicleService } from '../../../types/home';
import { vehicleTypeLabels, vehicleServiceLabels } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

const vehicleTypes: VehicleType[] = ['car', 'bicycle', 'moped', 'motorcycle', 'scooter', 'other'];
const serviceTypes: VehicleService['type'][] = ['oil', 'filter', 'brakes', 'charge', 'inspection', 'other'];

const vehicleIcons: Record<VehicleType, string> = {
  car: '🚗', bicycle: '🚲', moped: '🛵', motorcycle: '🏍️', scooter: '🛴', other: '🚙',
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

export default function VehiclePage() {
  const { vehicles, addVehicle, updateVehicle, removeVehicle } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showServiceForm, setShowServiceForm] = useState<string | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const receiptRef = useRef<HTMLInputElement>(null);

  // Vehicle form
  const [type, setType] = useState<VehicleType>('car');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [color, setColor] = useState('');
  const [photo, setPhoto] = useState('');
  const [receiptPhoto, setReceiptPhoto] = useState('');
  const [insuranceUntil, setInsuranceUntil] = useState('');
  const [inspectionUntil, setInspectionUntil] = useState('');
  const [lastServiceDate, setLastServiceDate] = useState('');
  const [notes, setNotes] = useState('');

  // Service form
  const [svcType, setSvcType] = useState<VehicleService['type']>('oil');
  const [svcDate, setSvcDate] = useState('');
  const [svcMileage, setSvcMileage] = useState('');
  const [svcNotes, setSvcNotes] = useState('');

  const resetForm = () => {
    setType('car'); setMake(''); setModel(''); setYear('');
    setPlateNumber(''); setColor(''); setPhoto(''); setReceiptPhoto('');
    setInsuranceUntil(''); setInspectionUntil(''); setLastServiceDate('');
    setNotes(''); setEditingId(null); setShowForm(false);
  };

  const handleEdit = (v: Vehicle) => {
    setType(v.type); setMake(v.make); setModel(v.model); setYear(v.year);
    setPlateNumber(v.plateNumber); setColor(v.color); setPhoto(v.photo);
    setReceiptPhoto(v.receiptPhoto);
    setInsuranceUntil(v.insuranceUntil ? v.insuranceUntil.split('T')[0] : '');
    setInspectionUntil(v.inspectionUntil ? v.inspectionUntil.split('T')[0] : '');
    setLastServiceDate(v.lastServiceDate ? v.lastServiceDate.split('T')[0] : '');
    setNotes(v.notes); setEditingId(v.id); setShowForm(true);
  };

  const handleSubmit = () => {
    if (!make.trim()) return;
    const data: Omit<Vehicle, 'id' | 'createdAt'> = {
      type, make: make.trim(), model: model.trim(), year: year.trim(),
      plateNumber: plateNumber.trim(), color: color.trim(), photo, receiptPhoto,
      insuranceUntil: insuranceUntil ? new Date(insuranceUntil).toISOString() : '',
      inspectionUntil: inspectionUntil ? new Date(inspectionUntil).toISOString() : '',
      lastServiceDate: lastServiceDate ? new Date(lastServiceDate).toISOString() : '',
      services: editingId ? (vehicles.find((v) => v.id === editingId)?.services || []) : [],
      notes: notes.trim(),
    };
    if (editingId) {
      updateVehicle(editingId, data);
    } else {
      addVehicle({ id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() });
    }
    resetForm();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>, setter: (v: string) => void) => {
    const file = e.target.files?.[0];
    if (file) setter(await fileToBase64(file));
  };

  const addService = (vehicleId: string) => {
    if (!svcDate) return;
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) return;
    const newService: VehicleService = {
      id: crypto.randomUUID(),
      type: svcType,
      date: new Date(svcDate).toISOString(),
      mileage: svcMileage.trim(),
      notes: svcNotes.trim(),
    };
    updateVehicle(vehicleId, {
      services: [...(vehicle.services || []), newService],
      lastServiceDate: new Date(svcDate).toISOString(),
    });
    setSvcType('oil'); setSvcDate(''); setSvcMileage(''); setSvcNotes('');
    setShowServiceForm(null);
  };

  const removeService = (vehicleId: string, serviceId: string) => {
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) return;
    updateVehicle(vehicleId, {
      services: (vehicle.services || []).filter((s) => s.id !== serviceId),
    });
  };

  const isExpiringSoon = (date: string) => {
    if (!date) return false;
    const d = new Date(date);
    const now = new Date();
    const diff = d.getTime() - now.getTime();
    return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
  };

  const isExpired = (date: string) => {
    if (!date) return false;
    return new Date(date) < new Date();
  };

  return (
    <>
      <Header title="Транспорт" showBack />
      <div className={styles.page}>
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Транспортних засобів</div>
            <div className={styles.statValue}>{vehicles.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Потребує уваги</div>
            <div className={`${styles.statValue} ${vehicles.some((v) => isExpired(v.insuranceUntil) || isExpired(v.inspectionUntil)) ? styles.negative : ''}`}>
              {vehicles.filter((v) => isExpired(v.insuranceUntil) || isExpired(v.inspectionUntil)).length}
            </div>
          </div>
        </div>

        <Link
          to="/vehicle/fuel-prices"
          style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '14px 16px', marginBottom: 16,
            background: 'var(--color-accent-light)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            color: 'var(--color-text)', textDecoration: 'none', fontWeight: 600,
          }}
        >
          <span style={{ fontSize: '1.5rem' }}>⛽</span>
          <div style={{ flex: 1 }}>
            <div>Ціни на паливо</div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 400, color: 'var(--color-text-secondary)' }}>
              Актуальні ціни на АЗС України · index.minfin.com.ua
            </div>
          </div>
          <span style={{ color: 'var(--color-text-secondary)' }}>→</span>
        </Link>

        <button
          className={styles.addButton}
          onClick={() => { resetForm(); setShowForm(!showForm); }}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
          {showForm ? 'Скасувати' : 'Додати транспорт'}
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати' : 'Новий транспортний засіб'}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
              <div>
                <label style={labelStyle}>Тип *</label>
                <select value={type} onChange={(e) => setType(e.target.value as VehicleType)} className={styles.filterSelect} style={{ width: '100%' }}>
                  {vehicleTypes.map((t) => <option key={t} value={t}>{vehicleIcons[t]} {vehicleTypeLabels[t]}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Марка *</label>
                <input type="text" placeholder="Toyota" value={make} onChange={(e) => setMake(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Модель</label>
                <input type="text" placeholder="Camry" value={model} onChange={(e) => setModel(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Рік</label>
                <input type="text" placeholder="2022" value={year} onChange={(e) => setYear(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Держ. номер</label>
                <input type="text" placeholder="AA 1234 BB" value={plateNumber} onChange={(e) => setPlateNumber(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Колір</label>
                <input type="text" placeholder="Сірий металік" value={color} onChange={(e) => setColor(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Страховка до</label>
                <input type="date" value={insuranceUntil} onChange={(e) => setInsuranceUntil(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Техогляд до</label>
                <input type="date" value={inspectionUntil} onChange={(e) => setInspectionUntil(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Останнє ТО</label>
                <input type="date" value={lastServiceDate} onChange={(e) => setLastServiceDate(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
              </div>
              <div>
                <label style={labelStyle}>Фото</label>
                <input ref={photoRef} type="file" accept="image/*" onChange={(e) => handleFile(e, setPhoto)} className={styles.filterSelect} style={{ width: '100%' }} />
                {photo && <img src={photo} alt="" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 'var(--radius-md)', marginTop: 8 }} />}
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

        {vehicles.length === 0 ? (
          <div className={styles.card} style={{ textAlign: 'center', padding: 60 }}>
            <div style={{ fontSize: '4rem', marginBottom: 24 }}>🚗</div>
            <h2 style={{ marginBottom: 8 }}>Немає транспорту</h2>
            <p style={{ color: 'var(--color-text-secondary)' }}>
              Додайте свій перший транспортний засіб
            </p>
          </div>
        ) : (
          vehicles.map((v) => {
            const expanded = expandedId === v.id;
            const insuranceExpired = isExpired(v.insuranceUntil);
            const insuranceSoon = isExpiringSoon(v.insuranceUntil);
            const inspectionExpired = isExpired(v.inspectionUntil);
            const inspectionSoon = isExpiringSoon(v.inspectionUntil);

            return (
              <div key={v.id} className={styles.card} style={{ marginBottom: 16 }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, cursor: 'pointer' }} onClick={() => setExpandedId(expanded ? null : v.id)}>
                  {v.photo ? (
                    <img src={v.photo} alt="" style={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 'var(--radius-md)', flexShrink: 0 }} />
                  ) : (
                    <div style={{ width: 56, height: 56, background: 'var(--color-accent-light)', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem', flexShrink: 0 }}>
                      {vehicleIcons[v.type]}
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div className={styles.txTitle}>{v.make} {v.model} {v.year && `(${v.year})`}</div>
                    <div className={styles.txSubtitle}>
                      {vehicleTypeLabels[v.type]}
                      {v.plateNumber && ` | ${v.plateNumber}`}
                      {v.color && ` | ${v.color}`}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={(e) => { e.stopPropagation(); handleEdit(v); }} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.75rem' }}>Змінити</button>
                    <button onClick={(e) => { e.stopPropagation(); removeVehicle(v.id); }} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem' }}>Видалити</button>
                  </div>
                </div>

                {/* Status badges */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                  {v.insuranceUntil && (
                    <span style={{
                      padding: '4px 10px', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 500,
                      background: insuranceExpired ? 'rgba(232,85,85,0.1)' : insuranceSoon ? 'rgba(232,200,120,0.2)' : 'rgba(136,196,144,0.15)',
                      color: insuranceExpired ? 'var(--color-danger)' : insuranceSoon ? 'var(--color-warning)' : 'var(--color-success)',
                    }}>
                      Страховка: {insuranceExpired ? 'Прострочено' : new Date(v.insuranceUntil).toLocaleDateString('uk')}
                    </span>
                  )}
                  {v.inspectionUntil && (
                    <span style={{
                      padding: '4px 10px', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 500,
                      background: inspectionExpired ? 'rgba(232,85,85,0.1)' : inspectionSoon ? 'rgba(232,200,120,0.2)' : 'rgba(136,196,144,0.15)',
                      color: inspectionExpired ? 'var(--color-danger)' : inspectionSoon ? 'var(--color-warning)' : 'var(--color-success)',
                    }}>
                      Техогляд: {inspectionExpired ? 'Прострочено' : new Date(v.inspectionUntil).toLocaleDateString('uk')}
                    </span>
                  )}
                  {v.lastServiceDate && (
                    <span style={{ padding: '4px 10px', borderRadius: 'var(--radius-full)', fontSize: '0.75rem', fontWeight: 500, background: 'var(--color-accent-light)', color: 'var(--color-text-secondary)' }}>
                      Останнє ТО: {new Date(v.lastServiceDate).toLocaleDateString('uk')}
                    </span>
                  )}
                </div>

                {/* Expanded details */}
                {expanded && (
                  <div style={{ marginTop: 16, borderTop: '1px solid var(--color-border)', paddingTop: 16 }}>
                    {/* Receipt photo */}
                    {v.receiptPhoto && (
                      <div style={{ marginBottom: 16 }}>
                        <div style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 8 }}>Чек покупки:</div>
                        <img src={v.receiptPhoto} alt="Чек" style={{ maxWidth: 200, borderRadius: 'var(--radius-md)', border: '1px solid var(--color-border)', cursor: 'pointer' }} onClick={() => window.open(v.receiptPhoto, '_blank')} />
                      </div>
                    )}

                    {/* Service history */}
                    <div className={styles.cardHeader}>
                      <h3 className={styles.cardTitle} style={{ fontSize: '1rem' }}>Історія обслуговування</h3>
                      <button
                        onClick={() => setShowServiceForm(showServiceForm === v.id ? null : v.id)}
                        style={{ fontSize: '0.8125rem', color: 'var(--color-accent)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500 }}
                      >
                        + Додати запис
                      </button>
                    </div>

                    {showServiceForm === v.id && (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 10, marginBottom: 16, padding: 12, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)' }}>
                        <div>
                          <label style={labelStyle}>Тип</label>
                          <select value={svcType} onChange={(e) => setSvcType(e.target.value as VehicleService['type'])} className={styles.filterSelect} style={{ width: '100%' }}>
                            {serviceTypes.map((t) => <option key={t} value={t}>{vehicleServiceLabels[t]}</option>)}
                          </select>
                        </div>
                        <div>
                          <label style={labelStyle}>Дата *</label>
                          <input type="date" value={svcDate} onChange={(e) => setSvcDate(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                        </div>
                        <div>
                          <label style={labelStyle}>Пробіг (км)</label>
                          <input type="text" placeholder="50000" value={svcMileage} onChange={(e) => setSvcMileage(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                        </div>
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={labelStyle}>Примітки</label>
                          <input type="text" placeholder="Деталі..." value={svcNotes} onChange={(e) => setSvcNotes(e.target.value)} className={styles.filterSelect} style={{ width: '100%' }} />
                        </div>
                        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 8 }}>
                          <button className={styles.addButton} style={{ padding: '10px 20px', fontSize: '0.875rem' }} onClick={() => addService(v.id)}>Додати</button>
                          <button onClick={() => setShowServiceForm(null)} style={{ padding: '10px 20px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--color-text)', fontWeight: 500, fontSize: '0.875rem' }}>Скасувати</button>
                        </div>
                      </div>
                    )}

                    <div className={styles.transactionList}>
                      {(!v.services || v.services.length === 0) ? (
                        <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 16, fontSize: '0.875rem' }}>
                          Немає записів обслуговування
                        </p>
                      ) : (
                        [...v.services].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map((svc) => (
                          <div key={svc.id} className={styles.transaction}>
                            <div className={styles.txIcon}>🔧</div>
                            <div className={styles.txInfo}>
                              <div className={styles.txTitle}>{vehicleServiceLabels[svc.type]}</div>
                              <div className={styles.txSubtitle}>
                                {new Date(svc.date).toLocaleDateString('uk')}
                                {svc.mileage && ` | ${svc.mileage} км`}
                                {svc.notes && ` | ${svc.notes}`}
                              </div>
                            </div>
                            <button onClick={() => removeService(v.id, svc.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem' }}>Видалити</button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </>
  );
}
