import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const rooms = [
  { name: 'Кухня', icon: '🍳', items: 45, alerts: 2 },
  { name: 'Вітальня', icon: '🛋️', items: 28, alerts: 0 },
  { name: 'Спальня', icon: '🛏️', items: 32, alerts: 0 },
  { name: 'Ванна', icon: '🚿', items: 18, alerts: 1 },
  { name: 'Балкон', icon: '🌿', items: 12, alerts: 0 },
];

export default function Inventory() {
  return (
    <>
      <Header title="Дім та інвентар" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/inventory" className={`${styles.tab} ${styles.tabActive}`}>Огляд</Link>
          <Link to="/inventory/rooms" className={styles.tab}>Кімнати</Link>
          <Link to="/inventory/appliances" className={styles.tab}>Техніка</Link>
          <Link to="/inventory/wardrobe" className={styles.tab}>Гардероб</Link>
          <Link to="/inventory/plants" className={styles.tab}>Рослини</Link>
          <Link to="/inventory/vehicles" className={styles.tab}>Транспорт</Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього предметів</div>
            <div className={styles.statValue}>156</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Кімнат</div>
            <div className={styles.statValue}>5</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Техніки</div>
            <div className={styles.statValue}>12</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Потребує уваги</div>
            <div className={`${styles.statValue} ${styles.negative}`}>3</div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Кімнати</h3>
            <Link to="/inventory/rooms" className={styles.cardAction}>Всі</Link>
          </div>
          <div className={styles.goalsGrid} style={{ marginBottom: 0 }}>
            {rooms.map((room, index) => (
              <Link key={index} to={`/inventory/rooms/${index + 1}`} className={styles.goalCard}>
                <div className={styles.goalHeader}>
                  <span className={styles.goalIcon}>{room.icon}</span>
                  {room.alerts > 0 && (
                    <span className={styles.goalDeadline} style={{ background: 'rgba(232, 85, 85, 0.1)', color: 'var(--color-danger)' }}>
                      {room.alerts} прострочено
                    </span>
                  )}
                </div>
                <h3 className={styles.goalTitle}>{room.name}</h3>
                <div className={styles.goalFooter}>
                  <span>{room.items} предметів</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати предмет
        </button>
      </div>
    </>
  );
}
