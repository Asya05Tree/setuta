import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

export default function Health() {
  return (
    <>
      <Header title="Здоров'я" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/health" className={`${styles.tab} ${styles.tabActive}`}>Огляд</Link>
          <Link to="/health/profile" className={styles.tab}>Медпрофіль</Link>
          <Link to="/health/medications" className={styles.tab}>Аптечка</Link>
          <Link to="/health/vaccinations" className={styles.tab}>Щеплення</Link>
          <Link to="/health/sleep" className={styles.tab}>Сон</Link>
          <Link to="/health/body" className={styles.tab}>Моніторинг здоров'я</Link>
          <Link to="/health/sport" className={styles.tab}>Активність</Link>
          <Link to="/health/cycle" className={styles.tab}>Цикл</Link>
          <Link to="/health/content" className={styles.tab}>Контент</Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Сон сьогодні</div>
            <div className={styles.statValue}>7г 30хв</div>
            <div className={`${styles.statChange} ${styles.positive}`}>Норма</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Кроки</div>
            <div className={styles.statValue}>8,432</div>
            <div className={styles.statChange}>84% від цілі</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Вага</div>
            <div className={styles.statValue}>75.2 кг</div>
            <div className={`${styles.statChange} ${styles.negative}`}>+0.5 кг</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>ІМТ</div>
            <div className={styles.statValue}>23.7</div>
            <div className={`${styles.statChange} ${styles.positive}`}>Норма</div>
          </div>
        </div>

        <div className={styles.contentGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Прийом ліків сьогодні</h3>
              <Link to="/health/medications" className={styles.cardAction}>Всі</Link>
            </div>
            <div className={styles.transactionList}>
              <div className={styles.transaction}>
                <div className={styles.txIcon}>💊</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>Вітамін D</div>
                  <div className={styles.txSubtitle}>1 таблетка, після їжі</div>
                </div>
                <div className={styles.txRight}>
                  <div className={styles.txAmount}>08:00</div>
                  <div className={`${styles.txDate} ${styles.positive}`}>Прийнято</div>
                </div>
              </div>
              <div className={styles.transaction}>
                <div className={styles.txIcon}>💊</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>Омега-3</div>
                  <div className={styles.txSubtitle}>2 капсули, під час їжі</div>
                </div>
                <div className={styles.txRight}>
                  <div className={styles.txAmount}>14:00</div>
                  <div className={styles.txDate}>Очікується</div>
                </div>
              </div>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Активність</h3>
              <Link to="/health/sport" className={styles.cardAction}>Деталі</Link>
            </div>
            <div className={styles.transactionList}>
              <div className={styles.transaction}>
                <div className={styles.txIcon}>🚶</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>Прогулянка</div>
                  <div className={styles.txSubtitle}>45 хвилин</div>
                </div>
                <div className={styles.txRight}>
                  <div className={styles.txAmount}>~250 ккал</div>
                </div>
              </div>
              <div className={styles.transaction}>
                <div className={styles.txIcon}>🏋️</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>Тренування</div>
                  <div className={styles.txSubtitle}>Заплановано на 18:00</div>
                </div>
                <div className={styles.txRight}>
                  <div className={styles.txDate}>Сьогодні</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
