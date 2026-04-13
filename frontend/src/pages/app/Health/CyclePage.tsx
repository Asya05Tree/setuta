import { useState, useMemo } from 'react';
import Header from '../../../components/Header';
import { useHealthStore } from '../../../store/healthStore';
import type { CycleRecord, SexRecord } from '../../../types/health';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

const WEEKDAYS = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1; // Monday-based
}

function formatDate(d: Date) {
  return d.toISOString().split('T')[0];
}

function daysBetween(a: string, b: string) {
  return Math.round(
    (new Date(b).getTime() - new Date(a).getTime()) / (1000 * 60 * 60 * 24)
  );
}

export default function CyclePage() {
  const {
    cycleRecords, sexRecords, pregnancy,
    averageCycleLength, averagePeriodLength,
    addCycleRecord, removeCycleRecord,
    addSexRecord, removeSexRecord,
    setPregnancy,
  } = useHealthStore();

  const today = new Date();
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [showForm, setShowForm] = useState<'cycle' | 'sex' | null>(null);
  const [formData, setFormData] = useState({
    startDate: formatDate(today),
    endDate: formatDate(today),
    symptoms: '',
    notes: '',
    sexDate: formatDate(today),
    sexProtected: true,
    sexNotes: '',
  });

  // Calculate predicted periods and fertile windows
  const predictions = useMemo(() => {
    if (cycleRecords.length === 0 || pregnancy.active) return { periodDays: new Set<string>(), fertileDays: new Set<string>(), ovulationDays: new Set<string>() };

    const sorted = [...cycleRecords].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    const lastPeriod = sorted[0];
    const periodDays = new Set<string>();
    const fertileDays = new Set<string>();
    const ovulationDays = new Set<string>();

    // Mark actual period days
    for (const rec of sorted) {
      const start = new Date(rec.startDate);
      const end = new Date(rec.endDate);
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        periodDays.add(formatDate(new Date(d)));
      }
    }

    // Predict next 3 cycles
    const lastStart = new Date(lastPeriod.startDate);
    for (let cycle = 1; cycle <= 3; cycle++) {
      const nextStart = new Date(lastStart);
      nextStart.setDate(nextStart.getDate() + averageCycleLength * cycle);

      for (let i = 0; i < averagePeriodLength; i++) {
        const d = new Date(nextStart);
        d.setDate(d.getDate() + i);
        if (d > today) periodDays.add(formatDate(d));
      }

      // Fertile window: ovulation ~14 days before next period, fertile 5 days before + ovulation day
      const ovulationDay = new Date(nextStart);
      ovulationDay.setDate(ovulationDay.getDate() + averageCycleLength - 14);
      ovulationDays.add(formatDate(ovulationDay));

      for (let i = -5; i <= 0; i++) {
        const d = new Date(ovulationDay);
        d.setDate(d.getDate() + i);
        fertileDays.add(formatDate(d));
      }
    }

    // Current cycle fertile window
    const currentOvulation = new Date(lastStart);
    currentOvulation.setDate(currentOvulation.getDate() + averageCycleLength - 14);
    if (currentOvulation >= today) {
      ovulationDays.add(formatDate(currentOvulation));
      for (let i = -5; i <= 0; i++) {
        const d = new Date(currentOvulation);
        d.setDate(d.getDate() + i);
        fertileDays.add(formatDate(d));
      }
    }

    return { periodDays, fertileDays, ovulationDays };
  }, [cycleRecords, averageCycleLength, averagePeriodLength, pregnancy.active]);

  const sexDatesSet = useMemo(() => new Set(sexRecords.map((r) => r.date)), [sexRecords]);

  // Current cycle day
  const currentCycleDay = useMemo(() => {
    if (pregnancy.active || cycleRecords.length === 0) return null;
    const sorted = [...cycleRecords].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
    return daysBetween(sorted[0].startDate, formatDate(today)) + 1;
  }, [cycleRecords, pregnancy.active]);

  // Pregnancy calculations
  const pregnancyInfo = useMemo(() => {
    if (!pregnancy.active || !pregnancy.startDate) return null;
    const days = daysBetween(pregnancy.startDate, formatDate(today)) + 1;
    const weeks = Math.floor(days / 7);
    const months = Math.floor(days / 30);
    return { days, weeks, months };
  }, [pregnancy]);

  // Render calendar
  const daysInMonth = getDaysInMonth(viewYear, viewMonth);
  const firstDay = getFirstDayOfWeek(viewYear, viewMonth);
  const prevMonthDays = getDaysInMonth(viewYear, viewMonth - 1);
  const calendarDays: { day: number; month: 'prev' | 'current' | 'next'; dateStr: string }[] = [];

  for (let i = firstDay - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const date = new Date(viewYear, viewMonth - 1, d);
    calendarDays.push({ day: d, month: 'prev', dateStr: formatDate(date) });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const date = new Date(viewYear, viewMonth, d);
    calendarDays.push({ day: d, month: 'current', dateStr: formatDate(date) });
  }
  const remaining = 42 - calendarDays.length;
  for (let d = 1; d <= remaining; d++) {
    const date = new Date(viewYear, viewMonth + 1, d);
    calendarDays.push({ day: d, month: 'next', dateStr: formatDate(date) });
  }

  const monthNames = ['Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень', 'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'];

  function navigateMonth(dir: number) {
    let m = viewMonth + dir;
    let y = viewYear;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    setViewMonth(m);
    setViewYear(y);
  }

  function handleAddCycle() {
    const rec: CycleRecord = {
      id: crypto.randomUUID(),
      startDate: formData.startDate,
      endDate: formData.endDate,
      symptoms: formData.symptoms ? formData.symptoms.split(',').map((s) => s.trim()) : [],
      notes: formData.notes,
    };
    addCycleRecord(rec);
    setShowForm(null);
  }

  function handleAddSex() {
    const rec: SexRecord = {
      id: crypto.randomUUID(),
      date: formData.sexDate,
      protected: formData.sexProtected,
      notes: formData.sexNotes,
    };
    addSexRecord(rec);
    setShowForm(null);
  }

  const todayStr = formatDate(today);

  // Cycle length history for chart
  const cycleLengths = useMemo(() => {
    const sorted = [...cycleRecords].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    const lengths: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      lengths.push(daysBetween(sorted[i - 1].startDate, sorted[i].startDate));
    }
    return lengths;
  }, [cycleRecords]);

  return (
    <>
      <Header title="Цикл" breadcrumbs={[{ label: "Здоров'я", to: '/health' }, { label: 'Цикл' }]} />
      <div className={styles.page}>
        <HealthTabs active="cycle" />

        {/* Pregnancy mode */}
        {pregnancy.active && pregnancyInfo && (
          <div className={styles.pregnancyBanner}>
            <div className={styles.pregnancyDay}>День {pregnancyInfo.days}</div>
            <div className={styles.pregnancyWeek}>Тиждень {pregnancyInfo.weeks + 1}</div>
            <div className={styles.pregnancyMonth}>Місяць {pregnancyInfo.months + 1}</div>
            <div style={{ marginTop: 12 }}>
              <button className={styles.secondaryButton} onClick={() => setPregnancy({ active: false, startDate: '' })}>
                Вимкнути режим вагітності
              </button>
            </div>
          </div>
        )}

        {/* Cycle day & stats */}
        {!pregnancy.active && (
          <div className={styles.statsRow}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>День циклу</div>
              <div className={styles.statValue}>{currentCycleDay ?? '—'}</div>
              {currentCycleDay && currentCycleDay <= averagePeriodLength && (
                <div className={`${styles.statChange} ${styles.negative}`}>Менструація</div>
              )}
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Середня тривалість</div>
              <div className={styles.statValue}>{averageCycleLength} дн</div>
              <div className={styles.statChange}>{cycleRecords.length} записів</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Тривалість менструації</div>
              <div className={styles.statValue}>{averagePeriodLength} дн</div>
              <div className={styles.statChange}>середня</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Наступна менструація</div>
              <div className={styles.statValue}>
                {cycleRecords.length > 0 ? (() => {
                  const sorted = [...cycleRecords].sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
                  const nextDate = new Date(sorted[0].startDate);
                  nextDate.setDate(nextDate.getDate() + averageCycleLength);
                  const daysUntil = daysBetween(formatDate(today), formatDate(nextDate));
                  return daysUntil > 0 ? `${daysUntil} дн` : 'Скоро';
                })() : '—'}
              </div>
              <div className={styles.statChange}>прогноз</div>
            </div>
          </div>
        )}

        {/* Calendar */}
        {!pregnancy.active && (
          <div className={styles.card}>
            <div className={styles.calendarHeader}>
              <button className={styles.calendarNavBtn} onClick={() => navigateMonth(-1)}>&#8249;</button>
              <div className={styles.calendarTitle}>{monthNames[viewMonth]} {viewYear}</div>
              <button className={styles.calendarNavBtn} onClick={() => navigateMonth(1)}>&#8250;</button>
            </div>
            <div className={styles.calendar}>
              {WEEKDAYS.map((d) => (
                <div key={d} className={styles.calendarWeekday}>{d}</div>
              ))}
              {calendarDays.map((cd, i) => {
                const isPeriod = predictions.periodDays.has(cd.dateStr);
                const isFertile = predictions.fertileDays.has(cd.dateStr);
                const isOvulation = predictions.ovulationDays.has(cd.dateStr);
                const isSex = sexDatesSet.has(cd.dateStr);
                const isToday = cd.dateStr === todayStr;
                const isOther = cd.month !== 'current';
                const isPredicted = isPeriod && new Date(cd.dateStr) > today;

                let className = styles.calendarDay;
                if (isOther) className += ` ${styles.calendarDayOther}`;
                if (isToday) className += ` ${styles.calendarDayToday}`;
                if (isPeriod && !isPredicted) className += ` ${styles.calendarDayPeriod}`;
                if (isPredicted) className += ` ${styles.calendarDayPredicted}`;
                if (isOvulation) className += ` ${styles.calendarDayOvulation}`;
                else if (isFertile && !isPeriod) className += ` ${styles.calendarDayFertile}`;
                if (isSex) className += ` ${styles.calendarDaySex}`;

                return <div key={i} className={className}>{cd.day}</div>;
              })}
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: '0.8125rem' }}>
              <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 2, background: 'rgba(232,85,85,0.2)', marginRight: 4, verticalAlign: 'middle' }} /> Менструація</span>
              <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 2, background: 'rgba(232,85,85,0.08)', border: '1px dashed rgba(232,85,85,0.4)', marginRight: 4, verticalAlign: 'middle' }} /> Прогноз</span>
              <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 2, background: 'rgba(92,184,92,0.15)', marginRight: 4, verticalAlign: 'middle' }} /> Фертильне вікно</span>
              <span><span style={{ display: 'inline-block', width: 12, height: 12, borderRadius: 2, background: 'rgba(92,184,92,0.35)', marginRight: 4, verticalAlign: 'middle' }} /> Овуляція</span>
              <span><span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--color-accent)', marginRight: 4, verticalAlign: 'middle' }} /> Секс</span>
            </div>
          </div>
        )}

        {/* Cycle length chart */}
        {cycleLengths.length > 0 && !pregnancy.active && (
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Графік тривалості циклів</h3>
            </div>
            <div className={styles.cycleChart}>
              {cycleLengths.map((len, i) => {
                const maxLen = Math.max(...cycleLengths);
                const height = (len / maxLen) * 100;
                return (
                  <div
                    key={i}
                    className={styles.cycleBar}
                    style={{ height: `${height}%` }}
                    title={`Цикл ${i + 1}: ${len} днів`}
                  />
                );
              })}
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>
              <span>Мін: {Math.min(...cycleLengths)} дн</span>
              <span>Сер: {averageCycleLength} дн</span>
              <span>Макс: {Math.max(...cycleLengths)} дн</span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
          {!pregnancy.active && (
            <>
              <button className={styles.addButton} onClick={() => setShowForm('cycle')}>+ Додати менструацію</button>
              <button className={styles.secondaryButton} onClick={() => setShowForm('sex')}>+ Записати секс</button>
              <button className={styles.secondaryButton} onClick={() => setPregnancy({ active: true, startDate: formatDate(today) })}>
                Увімкнути вагітність
              </button>
            </>
          )}
        </div>

        {/* Recent records */}
        <div className={styles.contentGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Записи менструацій</h3>
            </div>
            {cycleRecords.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>📅</div>
                <div className={styles.emptyTitle}>Немає записів</div>
                <div className={styles.emptyText}>Додайте першу менструацію для аналізу</div>
              </div>
            ) : (
              <div className={styles.listGroup}>
                {[...cycleRecords]
                  .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
                  .slice(0, 10)
                  .map((rec) => (
                    <div key={rec.id} className={styles.listItem}>
                      <div className={styles.listIcon}>🔴</div>
                      <div className={styles.listInfo}>
                        <div className={styles.listTitle}>
                          {new Date(rec.startDate).toLocaleDateString('uk')} — {new Date(rec.endDate).toLocaleDateString('uk')}
                        </div>
                        <div className={styles.listSubtitle}>
                          {daysBetween(rec.startDate, rec.endDate) + 1} днів
                          {rec.symptoms && rec.symptoms.length > 0 && ` | ${rec.symptoms.join(', ')}`}
                        </div>
                      </div>
                      <button className={styles.deleteButton} onClick={() => removeCycleRecord(rec.id)}>✕</button>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Записи інтимного життя</h3>
            </div>
            {sexRecords.length === 0 ? (
              <div className={styles.emptyState}>
                <div className={styles.emptyIcon}>💜</div>
                <div className={styles.emptyTitle}>Немає записів</div>
              </div>
            ) : (
              <div className={styles.listGroup}>
                {[...sexRecords]
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 10)
                  .map((rec) => (
                    <div key={rec.id} className={styles.listItem}>
                      <div className={styles.listIcon}>💜</div>
                      <div className={styles.listInfo}>
                        <div className={styles.listTitle}>{new Date(rec.date).toLocaleDateString('uk')}</div>
                        <div className={styles.listSubtitle}>
                          {rec.protected ? 'Захищений' : 'Незахищений'}
                          {rec.notes && ` | ${rec.notes}`}
                        </div>
                      </div>
                      <button className={styles.deleteButton} onClick={() => removeSexRecord(rec.id)}>✕</button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>

        {/* Add cycle form */}
        {showForm === 'cycle' && (
          <div className={styles.formOverlay} onClick={() => setShowForm(null)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Додати менструацію</h3>
              <div className={styles.formRow}>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Початок</label>
                  <input type="date" className={styles.formInput} value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} />
                </div>
                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Кінець</label>
                  <input type="date" className={styles.formInput} value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })} />
                </div>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Симптоми (через кому)</label>
                <input className={styles.formInput} value={formData.symptoms}
                  onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
                  placeholder="Біль, втома, здуття..." />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Нотатки</label>
                <textarea className={styles.formTextarea} value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
              </div>
              <div className={styles.formActions}>
                <button className={styles.cancelButton} onClick={() => setShowForm(null)}>Скасувати</button>
                <button className={styles.addButton} onClick={handleAddCycle}>Зберегти</button>
              </div>
            </div>
          </div>
        )}

        {/* Add sex form */}
        {showForm === 'sex' && (
          <div className={styles.formOverlay} onClick={() => setShowForm(null)}>
            <div className={styles.formPanel} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.formTitle}>Записати секс</h3>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Дата</label>
                <input type="date" className={styles.formInput} value={formData.sexDate}
                  onChange={(e) => setFormData({ ...formData, sexDate: e.target.value })} />
              </div>
              <div className={styles.formGroup}>
                <label className={styles.checkboxLabel}>
                  <input type="checkbox" checked={formData.sexProtected}
                    onChange={(e) => setFormData({ ...formData, sexProtected: e.target.checked })} />
                  Захищений
                </label>
              </div>
              <div className={styles.formGroup}>
                <label className={styles.formLabel}>Нотатки</label>
                <textarea className={styles.formTextarea} value={formData.sexNotes}
                  onChange={(e) => setFormData({ ...formData, sexNotes: e.target.value })} />
              </div>
              <div className={styles.formActions}>
                <button className={styles.cancelButton} onClick={() => setShowForm(null)}>Скасувати</button>
                <button className={styles.addButton} onClick={handleAddSex}>Зберегти</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
