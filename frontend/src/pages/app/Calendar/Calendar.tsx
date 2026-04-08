import Header from '../../../components/Header';
import styles from './Calendar.module.css';

const events = [
  { time: '09:00', title: 'Зустріч з клієнтом', type: 'work', color: '#3B82F6' },
  { time: '12:00', title: 'Прийняти вітаміни', type: 'health', color: '#10B981' },
  { time: '14:00', title: 'День народження Анни', type: 'birthday', color: '#EC4899' },
  { time: '18:00', title: 'Тренування', type: 'sport', color: '#F59E0B' },
  { time: '20:00', title: 'Полити квіти', type: 'home', color: '#8B5CF6' },
];

const days = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Нд'];
const dates = Array.from({ length: 31 }, (_, i) => i + 1);

export default function Calendar() {
  return (
    <>
      <Header title="Календар" />
      <div className={styles.page}>
        <div className={styles.calendarHeader}>
          <button className={styles.navBtn}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m15 18-6-6 6-6"/>
            </svg>
          </button>
          <h2 className={styles.monthTitle}>Березень 2024</h2>
          <button className={styles.navBtn}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m9 18 6-6-6-6"/>
            </svg>
          </button>
        </div>

        <div className={styles.calendarGrid}>
          {days.map(day => (
            <div key={day} className={styles.dayHeader}>{day}</div>
          ))}
          {/* Empty cells for offset */}
          {[...Array(4)].map((_, i) => (
            <div key={`empty-${i}`} className={styles.dayCell}></div>
          ))}
          {dates.map(date => (
            <div
              key={date}
              className={`${styles.dayCell} ${date === 18 ? styles.today : ''} ${[5, 12, 18, 25].includes(date) ? styles.hasEvents : ''}`}
            >
              <span className={styles.dateNumber}>{date}</span>
              {[5, 12, 18, 25].includes(date) && <span className={styles.eventDot}></span>}
            </div>
          ))}
        </div>

        <div className={styles.eventsSection}>
          <h3 className={styles.eventsTitle}>Сьогодні, 18 березня</h3>
          <div className={styles.eventsList}>
            {events.map((event, index) => (
              <div key={index} className={styles.eventItem}>
                <div className={styles.eventTime}>{event.time}</div>
                <div className={styles.eventIndicator} style={{ background: event.color }}></div>
                <div className={styles.eventContent}>
                  <div className={styles.eventTitle}>{event.title}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати подію
        </button>
      </div>
    </>
  );
}
