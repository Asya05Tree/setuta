import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const pets = [
  { name: 'Барсик', species: 'Кіт', breed: 'Британський', age: '3 роки', icon: '🐱' },
  { name: 'Рекс', species: 'Собака', breed: 'Німецька вівчарка', age: '5 років', icon: '🐕' },
];

const upcomingCare = [
  { pet: 'Барсик', task: 'Щеплення', date: '25.03.2024' },
  { pet: 'Рекс', task: 'Вигул', date: 'Сьогодні, 18:00' },
  { pet: 'Рекс', task: 'Годування', date: 'Сьогодні, 19:00' },
];

export default function Pets() {
  return (
    <>
      <Header title="Домашні тварини" />
      <div className={styles.page}>
        <div className={styles.goalsGrid}>
          {pets.map((pet, index) => (
            <Link key={index} to={`/pets/${index + 1}`} className={styles.goalCard}>
              <div className={styles.goalHeader}>
                <span className={styles.goalIcon}>{pet.icon}</span>
              </div>
              <h3 className={styles.goalTitle}>{pet.name}</h3>
              <div className={styles.goalFooter} style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4 }}>
                <span>{pet.species} • {pet.breed}</span>
                <span>{pet.age}</span>
              </div>
            </Link>
          ))}
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Найближчий догляд</h3>
          </div>
          <div className={styles.transactionList}>
            {upcomingCare.map((item, index) => (
              <div key={index} className={styles.transaction}>
                <div className={styles.txIcon}>🐾</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>{item.task}</div>
                  <div className={styles.txSubtitle}>{item.pet}</div>
                </div>
                <div className={styles.txRight}>
                  <div className={styles.txDate}>{item.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати тварину
        </button>
      </div>
    </>
  );
}
