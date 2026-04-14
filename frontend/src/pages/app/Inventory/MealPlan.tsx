import { useMemo, useState } from 'react';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import { mealSlotLabels, mealSlotIcons, type MealSlot } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

type View = 'day' | 'week';

const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack', 'supper'];
const MEAL_MAX = 120;

function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateLabel(d: Date): string {
  return d.toLocaleDateString('uk', { weekday: 'short', day: 'numeric', month: 'short' });
}

function getWeekDates(anchor: Date): Date[] {
  const result: Date[] = [];
  // Week starts Monday.
  const day = anchor.getDay(); // 0=Sun..6=Sat
  const diffToMonday = (day + 6) % 7;
  const monday = new Date(anchor);
  monday.setDate(anchor.getDate() - diffToMonday);
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    result.push(d);
  }
  return result;
}

export default function MealPlan() {
  const { mealPlan, setMealSlot, clearMealSlot } = useHomeStore();
  const [view, setView] = useState<View>('day');
  const [selectedDate, setSelectedDate] = useState(toISODate(new Date()));

  const anchor = useMemo(() => new Date(selectedDate + 'T00:00:00'), [selectedDate]);
  const weekDates = useMemo(() => getWeekDates(anchor), [anchor]);

  const shiftDay = (days: number) => {
    const d = new Date(anchor);
    d.setDate(anchor.getDate() + days);
    setSelectedDate(toISODate(d));
  };

  const renderSlotInput = (iso: string, slot: MealSlot) => {
    const value = mealPlan[iso]?.[slot] || '';
    return (
      <input
        type="text"
        maxLength={MEAL_MAX}
        placeholder="—"
        value={value}
        onChange={(e) => {
          const v = e.target.value.slice(0, MEAL_MAX);
          if (v.trim()) setMealSlot(iso, slot, v);
          else clearMealSlot(iso, slot);
        }}
        className={styles.filterSelect}
        style={{ width: '100%', fontSize: '0.8125rem' }}
      />
    );
  };

  return (
    <>
      <Header
        title="План харчування"
        breadcrumbs={[
          { label: 'Головна', path: '/home' },
          { label: 'Дім', path: '/inventory' },
          { label: 'Кухня', path: '/inventory/kitchen' },
          { label: 'План харчування' },
        ]}
      />
      <div className={styles.page}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16, alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 0, borderRadius: 'var(--radius-md)', overflow: 'hidden', border: '1px solid var(--color-border)' }}>
            <button onClick={() => setView('day')} style={{ padding: '8px 14px', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', background: view === 'day' ? 'var(--color-accent)' : 'var(--color-surface)', color: view === 'day' ? 'white' : 'var(--color-text)', border: 'none' }}>День</button>
            <button onClick={() => setView('week')} style={{ padding: '8px 14px', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', background: view === 'week' ? 'var(--color-accent)' : 'var(--color-surface)', color: view === 'week' ? 'white' : 'var(--color-text)', border: 'none' }}>Тиждень</button>
          </div>

          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className={styles.filterSelect}
          />

          <button onClick={() => shiftDay(view === 'day' ? -1 : -7)} style={{ padding: '8px 12px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>←</button>
          <button onClick={() => setSelectedDate(toISODate(new Date()))} style={{ padding: '8px 12px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer', fontSize: '0.8125rem' }}>Сьогодні</button>
          <button onClick={() => shiftDay(view === 'day' ? 1 : 7)} style={{ padding: '8px 12px', background: 'var(--color-surface)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer' }}>→</button>
        </div>

        {view === 'day' && (
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>{formatDateLabel(anchor)}</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {SLOTS.map((slot) => (
                <div key={slot} style={{ display: 'grid', gridTemplateColumns: '140px 1fr', gap: 12, alignItems: 'center' }}>
                  <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>
                    {mealSlotIcons[slot]} {mealSlotLabels[slot]}
                  </div>
                  {renderSlotInput(selectedDate, slot)}
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'week' && (
          <div className={styles.card} style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 800 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: 8, fontSize: '0.75rem', color: 'var(--color-text-secondary)', borderBottom: '1px solid var(--color-border)' }}></th>
                  {weekDates.map((d) => (
                    <th key={toISODate(d)} style={{ textAlign: 'left', padding: 8, fontSize: '0.75rem', color: 'var(--color-text-secondary)', borderBottom: '1px solid var(--color-border)', minWidth: 120 }}>
                      {formatDateLabel(d)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {SLOTS.map((slot) => (
                  <tr key={slot}>
                    <td style={{ padding: 8, fontWeight: 600, fontSize: '0.8125rem', whiteSpace: 'nowrap' }}>
                      {mealSlotIcons[slot]} {mealSlotLabels[slot]}
                    </td>
                    {weekDates.map((d) => (
                      <td key={toISODate(d)} style={{ padding: 4 }}>
                        {renderSlotInput(toISODate(d), slot)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
