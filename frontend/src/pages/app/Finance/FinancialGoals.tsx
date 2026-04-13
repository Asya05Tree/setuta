import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Finance.module.css';

const goals = [
  { name: 'Відпустка в Італії', target: 100000, saved: 35000, monthly: 5000, deadline: 'Липень 2024', icon: '🇮🇹' },
  { name: 'Новий ноутбук', target: 50000, saved: 42000, monthly: 4000, deadline: 'Квітень 2024', icon: '💻' },
  { name: 'Авто', target: 300000, saved: 80000, monthly: 10000, deadline: 'Грудень 2025', icon: '🚗' },
];

export default function FinancialGoals() {
  return (
    <>
      <Header
        title="Фінансові цілі"
        showBack
        breadcrumbs={[
          { label: 'Фінанси', path: '/finance' },
          { label: 'Цілі' }
        ]}
      />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/finance" className={styles.tab}>Огляд</Link>
          <Link to="/finance/transactions" className={styles.tab}>Транзакції</Link>
          <Link to="/finance/wallet" className={styles.tab}>Гаманець</Link>
          <Link to="/finance/debts" className={styles.tab}>Борги</Link>
          <Link to="/finance/budget" className={styles.tab}>Бюджет</Link>
          <Link to="/finance/goals" className={`${styles.tab} ${styles.tabActive}`}>Цілі</Link>
          <Link to="/finance/analytics" className={styles.tab}>Аналітика</Link>
          <Link to="/finance/currency" className={styles.tab}>Валюти</Link>
        </div>

        <div className={styles.goalsGrid}>
          {goals.map((goal, index) => {
            const percentage = Math.round((goal.saved / goal.target) * 100);
            return (
              <div key={index} className={styles.goalCard}>
                <div className={styles.goalHeader}>
                  <span className={styles.goalIcon}>{goal.icon}</span>
                  <span className={styles.goalDeadline}>{goal.deadline}</span>
                </div>
                <h3 className={styles.goalTitle}>{goal.name}</h3>
                <div className={styles.goalAmounts}>
                  <span className={styles.goalSaved}>{goal.saved.toLocaleString()} ₴</span>
                  <span className={styles.goalTarget}> / {goal.target.toLocaleString()} ₴</span>
                </div>
                <div className={styles.progressBar}>
                  <div className={styles.progressFill} style={{ width: `${percentage}%` }}></div>
                </div>
                <div className={styles.goalFooter}>
                  <span>{percentage}% досягнуто</span>
                  <span>+{goal.monthly.toLocaleString()} ₴/міс</span>
                </div>
              </div>
            );
          })}
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Нова ціль
        </button>
      </div>
    </>
  );
}
