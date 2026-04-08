import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Home.module.css';

const widgets = [
  {
    icon: '💰',
    title: 'Фінанси',
    path: '/finance',
    stats: [
      { label: 'Баланс', value: '12,500 грн' },
      { label: 'Витрати за місяць', value: '4,200 грн' }
    ],
    alert: null
  },
  {
    icon: '❤️',
    title: "Здоров'я",
    path: '/health',
    stats: [
      { label: 'Сон', value: '7г 30хв' },
      { label: 'Кроки', value: '8,432' }
    ],
    alert: 'Прийняти ліки о 14:00'
  },
  {
    icon: '🏠',
    title: 'Дім',
    path: '/inventory',
    stats: [
      { label: 'Предметів', value: '156' },
      { label: 'Кімнат', value: '5' }
    ],
    alert: '2 продукти прострочено'
  },
  {
    icon: '🍳',
    title: 'Кухня',
    path: '/kitchen',
    stats: [
      { label: 'Рецептів', value: '42' },
      { label: 'Заплановано', value: '7 страв' }
    ],
    alert: null
  },
  {
    icon: '📅',
    title: 'Календар',
    path: '/calendar',
    stats: [
      { label: 'Сьогодні', value: '3 події' },
      { label: 'Завтра', value: '5 подій' }
    ],
    alert: null
  },
  {
    icon: '✓',
    title: 'Задачі',
    path: '/tasks',
    stats: [
      { label: 'На сьогодні', value: '5' },
      { label: 'Прострочено', value: '2' }
    ],
    alert: '2 прострочені задачі'
  },
  {
    icon: '📚',
    title: 'Медіатека',
    path: '/media',
    stats: [
      { label: 'Дивлюся', value: '3' },
      { label: 'Заплановано', value: '12' }
    ],
    alert: null
  },
  {
    icon: '🎓',
    title: 'Навчання',
    path: '/study',
    stats: [
      { label: 'Пар сьогодні', value: '3' },
      { label: 'Дедлайнів', value: '2' }
    ],
    alert: 'Дедлайн через 2 дні'
  }
];

const upcomingEvents = [
  { time: '09:00', title: 'Зустріч з клієнтом', type: 'calendar' },
  { time: '12:00', title: 'Прийняти вітаміни', type: 'health' },
  { time: '14:00', title: 'День народження Анни', type: 'contact' },
  { time: '18:00', title: 'Тренування', type: 'sport' }
];

export default function Home() {
  return (
    <>
      <Header title="Головна" />
      <div className={styles.page}>
        <section className={styles.greeting}>
          <h1 className={styles.greetingTitle}>Доброго дня!</h1>
          <p className={styles.greetingSubtitle}>
            Ось що заплановано на сьогодні
          </p>
        </section>

        <Link to="/search" className={styles.searchBox}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.35-4.35"/>
          </svg>
          <span>Пошук по всій системі...</span>
        </Link>

        <section className={styles.widgets}>
          {widgets.map((widget, index) => (
            <Link key={index} to={widget.path} className={styles.widget}>
              <div className={styles.widgetHeader}>
                <span className={styles.widgetIcon}>{widget.icon}</span>
                <span className={styles.widgetTitle}>{widget.title}</span>
              </div>
              <div className={styles.widgetStats}>
                {widget.stats.map((stat, statIndex) => (
                  <div key={statIndex} className={styles.stat}>
                    <span className={styles.statValue}>{stat.value}</span>
                    <span className={styles.statLabel}>{stat.label}</span>
                  </div>
                ))}
              </div>
              {widget.alert && (
                <div className={styles.widgetAlert}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
                    <line x1="12" x2="12" y1="9" y2="13"/>
                    <line x1="12" x2="12.01" y1="17" y2="17"/>
                  </svg>
                  {widget.alert}
                </div>
              )}
            </Link>
          ))}
        </section>

        <section className={styles.upcoming}>
          <h2 className={styles.sectionTitle}>Найближчі події</h2>
          <div className={styles.eventsList}>
            {upcomingEvents.map((event, index) => (
              <div key={index} className={styles.event}>
                <span className={styles.eventTime}>{event.time}</span>
                <span className={styles.eventTitle}>{event.title}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
