import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const hobbies = [
  { name: 'Рибалка', icon: '🎣', entries: 12, spent: 4500 },
  { name: 'Фотографія', icon: '📷', entries: 45, spent: 15000 },
  { name: 'Відеоігри', icon: '🎮', entries: 28, spent: 3200 },
  { name: 'Малювання', icon: '🎨', entries: 8, spent: 1200 },
];

export default function Hobbies() {
  return (
    <>
      <Header title="Хобі" />
      <div className={styles.page}>
        <div className={styles.goalsGrid}>
          {hobbies.map((hobby, index) => (
            <Link key={index} to={`/hobbies/${index + 1}`} className={styles.goalCard}>
              <div className={styles.goalHeader}>
                <span className={styles.goalIcon}>{hobby.icon}</span>
              </div>
              <h3 className={styles.goalTitle}>{hobby.name}</h3>
              <div className={styles.goalFooter} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                <span>{hobby.entries} записів</span>
                <span>Витрачено: {hobby.spent.toLocaleString()} ₴</span>
              </div>
            </Link>
          ))}
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати хобі
        </button>
      </div>
    </>
  );
}
