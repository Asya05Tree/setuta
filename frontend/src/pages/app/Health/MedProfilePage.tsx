import { useState } from 'react';
import Header from '../../../components/Header';
import { useHealthStore } from '../../../store/healthStore';
import type { VisitStatus, ProcedureStatus, MedRecordType, BloodGroup, MedAllergy } from '../../../types/health';
import { medRecordTypeLabels } from '../../../types/health';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

const VISIT_STATUS_LABELS: Record<VisitStatus, string> = {
  planned: 'Заплановано', completed: 'Завершено', cancelled: 'Скасовано',
};

const PROCEDURE_STATUS_LABELS: Record<ProcedureStatus, string> = {
  expected: 'Очікується', done: 'Виконано',
};

const SEVERITY_LABELS: Record<MedAllergy['severity'], string> = {
  mild: 'Легка', moderate: 'Середня', severe: 'Тяжка',
};

const BLOOD_GROUPS: BloodGroup[] = ['', 'I+', 'I-', 'II+', 'II-', 'III+', 'III-', 'IV+', 'IV-'];
const RECORD_TYPES: MedRecordType[] = ['visit', 'operation', 'chronic', 'disease'];

export default function MedProfilePage() {
  const {
    bloodGroup, setBloodGroup,
    medAllergies, addMedAllergy, removeMedAllergy,
    doctorVisits, procedures,
    addDoctorVisit, updateDoctorVisit, removeDoctorVisit,
    addProcedure, updateProcedure, removeProcedure,
  } = useHealthStore();

  const [showVisitForm, setShowVisitForm] = useState(false);
  const [showProcedureForm, setShowProcedureForm] = useState(false);
  const [showAllergyForm, setShowAllergyForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'visits' | 'procedures' | 'allergies'>('visits');
  const [filterRecordType, setFilterRecordType] = useState<MedRecordType | 'all'>('all');
  const today = new Date().toISOString().split('T')[0];

  const [visitForm, setVisitForm] = useState({
    doctorName: '', specialty: '', date: today, status: 'planned' as VisitStatus,
    recordType: 'visit' as MedRecordType, clinic: '', notes: '', doctorNotes: '',
  });

  const [procedureForm, setProcedureForm] = useState({
    name: '', date: today, status: 'expected' as ProcedureStatus,
    result: '', doctorName: '', notes: '',
  });

  const [allergyForm, setAllergyForm] = useState({
    name: '', severity: 'mild' as MedAllergy['severity'], notes: '',
  });

  function handleAddVisit() {
    addDoctorVisit({ id: crypto.randomUUID(), ...visitForm });
    setShowVisitForm(false);
    setVisitForm({ doctorName: '', specialty: '', date: today, status: 'planned', recordType: 'visit', clinic: '', notes: '', doctorNotes: '' });
  }

  function handleAddProcedure() {
    addProcedure({ id: crypto.randomUUID(), ...procedureForm });
    setShowProcedureForm(false);
    setProcedureForm({ name: '', date: today, status: 'expected', result: '', doctorName: '', notes: '' });
  }

  function handleAddAllergy() {
    if (!allergyForm.name.trim()) return;
    addMedAllergy({ id: crypto.randomUUID(), name: allergyForm.name.trim(), severity: allergyForm.severity, notes: allergyForm.notes.trim() || undefined });
    setShowAllergyForm(false);
    setAllergyForm({ name: '', severity: 'mild', notes: '' });
  }

  const sortedVisits = [...doctorVisits]
    .filter((v) => filterRecordType === 'all' || (v.recordType || 'visit') === filterRecordType)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const sortedProcedures = [...procedures].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const upcomingVisits = doctorVisits.filter((v) => v.status === 'planned');

  return (
    <>
      <Header title="Медпрофіль" breadcrumbs={[{ label: "Здоров'я", to: '/health' }, { label: 'Медпрофіль' }]} />
      <div className={styles.page}>
        <HealthTabs active="profile" />

        {/* Blood group */}
        <div className={styles.card} style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <span style={{ fontSize: '0.9375rem', fontWeight: 600 }}>Група крові:</span>
            <select className={styles.formSelect} value={bloodGroup} onChange={(e) => setBloodGroup(e.target.value as BloodGroup)} style={{ minWidth: 80 }}>
              <option value="">Не вказано</option>
              {BLOOD_GROUPS.filter(Boolean).map((g) => <option key={g} value={g}>{g}</option>)}
            </select>
            {bloodGroup && <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-danger)' }}>{bloodGroup}</span>}
          </div>
        </div>

        <div className={styles.statsRow} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Візити/Записи</div>
            <div className={styles.statValue}>{doctorVisits.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Заплановано</div>
            <div className={styles.statValue}>{upcomingVisits.length}</div>
            {upcomingVisits.length > 0 && (
              <div className={styles.statChange}>
                Найближчий: {new Date(upcomingVisits.sort((a,b) => new Date(a.date).getTime()-new Date(b.date).getTime())[0].date).toLocaleDateString('uk')}
              </div>
            )}
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Алергії</div>
            <div className={styles.statValue}>{medAllergies.length}</div>
          </div>
        </div>

        <div className={styles.filterBar}>
          <button className={`${styles.filterChip} ${activeTab === 'visits' ? styles.filterChipActive : ''}`} onClick={() => setActiveTab('visits')}>Записи</button>
          <button className={`${styles.filterChip} ${activeTab === 'procedures' ? styles.filterChipActive : ''}`} onClick={() => setActiveTab('procedures')}>Процедури</button>
          <button className={`${styles.filterChip} ${activeTab === 'allergies' ? styles.filterChipActive : ''}`} onClick={() => setActiveTab('allergies')}>Алергії</button>
        </div>

        {activeTab === 'visits' && (
          <>
            {/* Record type filter */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
              <button onClick={() => setFilterRecordType('all')} style={{
                padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', border: 'none',
                background: filterRecordType === 'all' ? 'var(--color-accent)' : 'var(--color-bg)', color: filterRecordType === 'all' ? 'white' : 'var(--color-text)',
              }}>Всі</button>
              {RECORD_TYPES.map((t) => (
                <button key={t} onClick={() => setFilterRecordType(t)} style={{
                  padding: '5px 12px', borderRadius: 'var(--radius-sm)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', border: 'none',
                  background: filterRecordType === t ? 'var(--color-accent)' : 'var(--color-bg)', color: filterRecordType === t ? 'white' : 'var(--color-text)',
                }}>{medRecordTypeLabels[t]}</button>
              ))}
            </div>

            <button className={styles.addButton} onClick={() => setShowVisitForm(true)} style={{ marginBottom: 20 }}>+ Додати запис</button>

            {sortedVisits.length === 0 ? (
              <div className={styles.card}><div className={styles.emptyState}><div className={styles.emptyIcon}>🏥</div><div className={styles.emptyTitle}>Немає записів</div></div></div>
            ) : (
              <div className={styles.listGroup}>
                {sortedVisits.map((v) => (
                  <div key={v.id} className={styles.listItem}>
                    <div className={styles.listIcon}>{(v.recordType || 'visit') === 'operation' ? '🔪' : (v.recordType || 'visit') === 'chronic' ? '🔄' : (v.recordType || 'visit') === 'disease' ? '🤒' : '👨‍⚕️'}</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{v.doctorName} — {v.specialty}</div>
                      <div className={styles.listSubtitle}>
                        {new Date(v.date).toLocaleDateString('uk')}
                        {v.clinic && ` | ${v.clinic}`}
                        {' | '}{medRecordTypeLabels[(v.recordType || 'visit') as MedRecordType]}
                      </div>
                      <span className={`${styles.tag} ${v.status === 'completed' ? styles.tagSuccess : v.status === 'planned' ? styles.tagInfo : styles.tagNeutral}`}>{VISIT_STATUS_LABELS[v.status]}</span>
                      {v.doctorNotes && <div className={styles.listSubtitle} style={{ marginTop: 4 }}>📋 {v.doctorNotes}</div>}
                      {v.notes && <div className={styles.listSubtitle} style={{ marginTop: 2 }}>📝 {v.notes}</div>}
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexDirection: 'column', alignItems: 'flex-end' }}>
                      {v.status === 'planned' && (
                        <button className={styles.secondaryButton} style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => updateDoctorVisit(v.id, { status: 'completed' })}>Завершити</button>
                      )}
                      <button className={styles.deleteButton} onClick={() => removeDoctorVisit(v.id)}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'procedures' && (
          <>
            <button className={styles.addButton} onClick={() => setShowProcedureForm(true)} style={{ marginBottom: 20 }}>+ Додати процедуру</button>
            {sortedProcedures.length === 0 ? (
              <div className={styles.card}><div className={styles.emptyState}><div className={styles.emptyIcon}>🔬</div><div className={styles.emptyTitle}>Немає процедур</div></div></div>
            ) : (
              <div className={styles.listGroup}>
                {sortedProcedures.map((p) => (
                  <div key={p.id} className={styles.listItem}>
                    <div className={styles.listIcon}>🔬</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{p.name}</div>
                      <div className={styles.listSubtitle}>{new Date(p.date).toLocaleDateString('uk')}{p.doctorName && ` | ${p.doctorName}`}</div>
                      <span className={`${styles.tag} ${p.status === 'done' ? styles.tagSuccess : styles.tagWarning}`}>{PROCEDURE_STATUS_LABELS[p.status]}</span>
                      {p.result && <div className={styles.listSubtitle} style={{ marginTop: 4 }}>📊 {p.result}</div>}
                    </div>
                    <div style={{ display: 'flex', gap: 4, flexDirection: 'column', alignItems: 'flex-end' }}>
                      {p.status === 'expected' && (
                        <button className={styles.secondaryButton} style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={() => updateProcedure(p.id, { status: 'done' })}>Виконано</button>
                      )}
                      <button className={styles.deleteButton} onClick={() => removeProcedure(p.id)}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'allergies' && (
          <>
            <button className={styles.addButton} onClick={() => setShowAllergyForm(true)} style={{ marginBottom: 20 }}>+ Додати алергію</button>
            {medAllergies.length === 0 ? (
              <div className={styles.card}><div className={styles.emptyState}><div className={styles.emptyIcon}>🤧</div><div className={styles.emptyTitle}>Немає алергій</div><div className={styles.emptyText}>Додайте інформацію про алергії</div></div></div>
            ) : (
              <div className={styles.listGroup}>
                {medAllergies.map((a) => (
                  <div key={a.id} className={styles.listItem}>
                    <div className={styles.listIcon}>⚠️</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{a.name}</div>
                      <span className={`${styles.tag} ${a.severity === 'severe' ? styles.tagDanger : a.severity === 'moderate' ? styles.tagWarning : styles.tagNeutral}`}>
                        {SEVERITY_LABELS[a.severity]}
                      </span>
                      {a.notes && <div className={styles.listSubtitle} style={{ marginTop: 4 }}>{a.notes}</div>}
                    </div>
                    <button className={styles.deleteButton} onClick={() => removeMedAllergy(a.id)}>✕</button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* Visit form */}
        {showVisitForm && (
          <div className={styles.formOverlay} onClick={() => setShowVisitForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати запис</h3>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Тип запису</label>
                <select className={styles.formSelect} value={visitForm.recordType} onChange={(e) => setVisitForm({ ...visitForm, recordType: e.target.value as MedRecordType })}>
                  {RECORD_TYPES.map((t) => <option key={t} value={t}>{medRecordTypeLabels[t]}</option>)}
                </select>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}><label className={styles.formLabel}>Лікар</label><input className={styles.formInput} value={visitForm.doctorName} onChange={(e) => setVisitForm({ ...visitForm, doctorName: e.target.value })} placeholder="ПІБ лікаря" /></div>
                <div className={styles.formGroup}><label className={styles.formLabel}>Спеціальність</label><input className={styles.formInput} value={visitForm.specialty} onChange={(e) => setVisitForm({ ...visitForm, specialty: e.target.value })} placeholder="Терапевт..." /></div>
              </div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}><label className={styles.formLabel}>Дата</label><input type="date" className={styles.formInput} value={visitForm.date} onChange={(e) => setVisitForm({ ...visitForm, date: e.target.value })} /></div>
                <div className={styles.formGroup}><label className={styles.formLabel}>Статус</label><select className={styles.formSelect} value={visitForm.status} onChange={(e) => setVisitForm({ ...visitForm, status: e.target.value as VisitStatus })}><option value="planned">Заплановано</option><option value="completed">Завершено</option><option value="cancelled">Скасовано</option></select></div>
              </div>
              <div className={styles.formGroup}><label className={styles.formLabel}>Клініка</label><input className={styles.formInput} value={visitForm.clinic} onChange={(e) => setVisitForm({ ...visitForm, clinic: e.target.value })} /></div>
              <div className={styles.formGroup}><label className={styles.formLabel}>Нотатки</label><textarea className={styles.formTextarea} value={visitForm.notes} onChange={(e) => setVisitForm({ ...visitForm, notes: e.target.value })} /></div>
              <div className={styles.formGroup}><label className={styles.formLabel}>Записи від лікаря</label><textarea className={styles.formTextarea} value={visitForm.doctorNotes} onChange={(e) => setVisitForm({ ...visitForm, doctorNotes: e.target.value })} placeholder="Діагноз, рекомендації..." /></div>
              <div className={styles.formActions}><button className={styles.cancelButton} onClick={() => setShowVisitForm(false)}>Скасувати</button><button className={styles.addButton} onClick={handleAddVisit}>Зберегти</button></div>
            </div>
          </div>
        )}

        {/* Procedure form */}
        {showProcedureForm && (
          <div className={styles.formOverlay} onClick={() => setShowProcedureForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати процедуру</h3>
              <div className={styles.formGroup}><label className={styles.formLabel}>Назва</label><input className={styles.formInput} value={procedureForm.name} onChange={(e) => setProcedureForm({ ...procedureForm, name: e.target.value })} placeholder="Аналіз крові, УЗД..." /></div>
              <div className={styles.formRow}>
                <div className={styles.formGroup}><label className={styles.formLabel}>Дата</label><input type="date" className={styles.formInput} value={procedureForm.date} onChange={(e) => setProcedureForm({ ...procedureForm, date: e.target.value })} /></div>
                <div className={styles.formGroup}><label className={styles.formLabel}>Статус</label><select className={styles.formSelect} value={procedureForm.status} onChange={(e) => setProcedureForm({ ...procedureForm, status: e.target.value as ProcedureStatus })}><option value="expected">Очікується</option><option value="done">Виконано</option></select></div>
              </div>
              <div className={styles.formGroup}><label className={styles.formLabel}>Лікар</label><input className={styles.formInput} value={procedureForm.doctorName} onChange={(e) => setProcedureForm({ ...procedureForm, doctorName: e.target.value })} /></div>
              <div className={styles.formGroup}><label className={styles.formLabel}>Результат</label><textarea className={styles.formTextarea} value={procedureForm.result} onChange={(e) => setProcedureForm({ ...procedureForm, result: e.target.value })} /></div>
              <div className={styles.formGroup}><label className={styles.formLabel}>Нотатки</label><textarea className={styles.formTextarea} value={procedureForm.notes} onChange={(e) => setProcedureForm({ ...procedureForm, notes: e.target.value })} /></div>
              <div className={styles.formActions}><button className={styles.cancelButton} onClick={() => setShowProcedureForm(false)}>Скасувати</button><button className={styles.addButton} onClick={handleAddProcedure}>Зберегти</button></div>
            </div>
          </div>
        )}

        {/* Allergy form */}
        {showAllergyForm && (
          <div className={styles.formOverlay} onClick={() => setShowAllergyForm(false)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати алергію</h3>
              <div className={styles.formGroup}><label className={styles.formLabel}>Назва алергену</label><input className={styles.formInput} value={allergyForm.name} onChange={(e) => setAllergyForm({ ...allergyForm, name: e.target.value })} placeholder="Пилок, горіхи, пеніцилін..." /></div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Ступінь тяжкості</label>
                <select className={styles.formSelect} value={allergyForm.severity} onChange={(e) => setAllergyForm({ ...allergyForm, severity: e.target.value as MedAllergy['severity'] })}>
                  <option value="mild">Легка</option><option value="moderate">Середня</option><option value="severe">Тяжка</option>
                </select>
              </div>
              <div className={styles.formGroup}><label className={styles.formLabel}>Примітки</label><textarea className={styles.formTextarea} value={allergyForm.notes} onChange={(e) => setAllergyForm({ ...allergyForm, notes: e.target.value })} placeholder="Симптоми, що допомагає..." /></div>
              <div className={styles.formActions}><button className={styles.cancelButton} onClick={() => setShowAllergyForm(false)}>Скасувати</button><button className={styles.addButton} onClick={handleAddAllergy}>Зберегти</button></div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
