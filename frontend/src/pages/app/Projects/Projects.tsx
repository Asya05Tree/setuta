import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const projects = [
  { name: 'Робота', color: '#3B82F6', tasks: 8, completed: 3 },
  { name: 'Дім', color: '#10B981', tasks: 12, completed: 7 },
  { name: 'Здоров\'я', color: '#EC4899', tasks: 5, completed: 2 },
  { name: 'Кар\'єра', color: '#F59E0B', tasks: 4, completed: 1 },
  { name: 'Навчання', color: '#8B5CF6', tasks: 6, completed: 4 },
];

export default function Projects() {
  return (
    <>
      <Header title="Проєкти" showBack />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/tasks" className={styles.tab}>Задачі</Link>
          <Link to="/projects" className={`${styles.tab} ${styles.tabActive}`}>Проєкти</Link>
        </div>

        <div className={styles.goalsGrid}>
          {projects.map((project, index) => {
            const percentage = Math.round((project.completed / project.tasks) * 100);
            return (
              <Link key={index} to={`/projects/${index + 1}`} className={styles.goalCard}>
                <div className={styles.goalHeader}>
                  <div style={{
                    width: 40,
                    height: 40,
                    background: `${project.color}20`,
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}>
                    <div style={{
                      width: 16,
                      height: 16,
                      background: project.color,
                      borderRadius: 'var(--radius-sm)'
                    }}></div>
                  </div>
                </div>
                <h3 className={styles.goalTitle}>{project.name}</h3>
                <div className={styles.goalAmounts} style={{ marginBottom: 8 }}>
                  <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                    {project.completed} / {project.tasks} задач
                  </span>
                </div>
                <div className={styles.progressBar}>
                  <div className={styles.progressFill} style={{ width: `${percentage}%`, background: project.color }}></div>
                </div>
              </Link>
            );
          })}
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Новий проєкт
        </button>
      </div>
    </>
  );
}
