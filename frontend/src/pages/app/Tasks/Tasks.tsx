import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const tasks = [
  { title: 'Закінчити звіт', project: 'Робота', priority: 'high', dueDate: 'Сьогодні', status: 'in_progress' },
  { title: 'Купити продукти', project: 'Дім', priority: 'medium', dueDate: 'Сьогодні', status: 'todo' },
  { title: 'Зателефонувати лікарю', project: 'Здоров\'я', priority: 'high', dueDate: 'Завтра', status: 'todo' },
  { title: 'Оновити резюме', project: 'Кар\'єра', priority: 'low', dueDate: '20.03', status: 'todo' },
  { title: 'Прибрати квартиру', project: 'Дім', priority: 'medium', dueDate: '21.03', status: 'todo' },
];

const priorityColors: Record<string, string> = {
  high: 'var(--color-danger)',
  medium: 'var(--color-warning)',
  low: 'var(--color-success)',
};

export default function Tasks() {
  return (
    <>
      <Header title="Задачі" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/tasks" className={`${styles.tab} ${styles.tabActive}`}>Всі</Link>
          <Link to="/tasks?filter=today" className={styles.tab}>Сьогодні</Link>
          <Link to="/tasks?filter=upcoming" className={styles.tab}>Майбутні</Link>
          <Link to="/tasks?filter=overdue" className={styles.tab}>Прострочені</Link>
          <Link to="/projects" className={styles.tab}>Проєкти</Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>На сьогодні</div>
            <div className={styles.statValue}>5</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>В процесі</div>
            <div className={styles.statValue}>2</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Прострочено</div>
            <div className={`${styles.statValue} ${styles.negative}`}>1</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Завершено (тиждень)</div>
            <div className={`${styles.statValue} ${styles.positive}`}>12</div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Активні задачі</h3>
          </div>
          <div className={styles.transactionList}>
            {tasks.map((task, index) => (
              <div key={index} className={styles.transaction}>
                <input type="checkbox" style={{ width: 20, height: 20, accentColor: 'var(--color-accent)' }} />
                <div className={styles.txInfo} style={{ marginLeft: 8 }}>
                  <div className={styles.txTitle}>{task.title}</div>
                  <div className={styles.txSubtitle}>
                    {task.project} • {task.dueDate}
                  </div>
                </div>
                <div style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-full)',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  background: `${priorityColors[task.priority]}20`,
                  color: priorityColors[task.priority]
                }}>
                  {task.priority === 'high' ? 'Високий' : task.priority === 'medium' ? 'Середній' : 'Низький'}
                </div>
              </div>
            ))}
          </div>
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Нова задача
        </button>
      </div>
    </>
  );
}
