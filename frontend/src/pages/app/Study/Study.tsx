import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const schedule = [
  { time: '08:30 - 10:05', subject: 'Математичний аналіз', room: '301', type: 'lecture' },
  { time: '10:25 - 12:00', subject: 'Програмування', room: 'Online', type: 'practice' },
  { time: '12:20 - 13:55', subject: 'Англійська мова', room: '205', type: 'practice' },
];

const deadlines = [
  { subject: 'Програмування', task: 'Лабораторна №5', dueDate: '20.03', status: 'in_progress' },
  { subject: 'Математичний аналіз', task: 'Контрольна робота', dueDate: '22.03', status: 'todo' },
  { subject: 'Англійська мова', task: 'Есе на тему...', dueDate: '25.03', status: 'todo' },
];

export default function Study() {
  return (
    <>
      <Header title="Навчання" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/study" className={`${styles.tab} ${styles.tabActive}`}>Огляд</Link>
          <Link to="/study/schedule" className={styles.tab}>Розклад</Link>
          <Link to="/study/deadlines" className={styles.tab}>Дедлайни</Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Пар сьогодні</div>
            <div className={styles.statValue}>3</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Дедлайнів цього тижня</div>
            <div className={styles.statValue}>2</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>До сесії</div>
            <div className={styles.statValue}>45 днів</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Прострочено</div>
            <div className={`${styles.statValue} ${styles.positive}`}>0</div>
          </div>
        </div>

        <div className={styles.contentGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Розклад на сьогодні</h3>
              <Link to="/study/schedule" className={styles.cardAction}>Весь розклад</Link>
            </div>
            <div className={styles.transactionList}>
              {schedule.map((item, index) => (
                <div key={index} className={styles.transaction}>
                  <div className={styles.txIcon}>📚</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{item.subject}</div>
                    <div className={styles.txSubtitle}>
                      {item.type === 'lecture' ? 'Лекція' : 'Практика'} • Ауд. {item.room}
                    </div>
                  </div>
                  <div className={styles.txRight}>
                    <div className={styles.txAmount}>{item.time.split(' - ')[0]}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Найближчі дедлайни</h3>
              <Link to="/study/deadlines" className={styles.cardAction}>Всі</Link>
            </div>
            <div className={styles.transactionList}>
              {deadlines.map((item, index) => (
                <div key={index} className={styles.transaction}>
                  <div className={styles.txIcon}>📝</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{item.task}</div>
                    <div className={styles.txSubtitle}>{item.subject}</div>
                  </div>
                  <div className={styles.txRight}>
                    <div className={styles.txAmount}>{item.dueDate}</div>
                    <div className={styles.txDate}>
                      {item.status === 'in_progress' ? 'В процесі' : 'Не почато'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
