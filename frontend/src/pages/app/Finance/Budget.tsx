import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Finance.module.css';

const budgetCategories = [
  { name: 'Їжа', limit: 8000, spent: 5200, icon: '🍔' },
  { name: 'Транспорт', limit: 2000, spent: 1800, icon: '🚗' },
  { name: 'Розваги', limit: 3000, spent: 3200, icon: '🎬' },
  { name: "Здоров'я", limit: 2000, spent: 800, icon: '💊' },
  { name: 'Одяг', limit: 4000, spent: 0, icon: '👕' },
  { name: 'Комунальні', limit: 3000, spent: 2500, icon: '🏠' },
];

export default function Budget() {
  return (
    <>
      <Header
        title="Бюджет"
        showBack
        breadcrumbs={[
          { label: 'Фінанси', path: '/finance' },
          { label: 'Бюджет' }
        ]}
      />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/finance" className={styles.tab}>Огляд</Link>
          <Link to="/finance/transactions" className={styles.tab}>Транзакції</Link>
          <Link to="/finance/wallet" className={styles.tab}>Гаманець</Link>
          <Link to="/finance/debts" className={styles.tab}>Борги</Link>
          <Link to="/finance/budget" className={`${styles.tab} ${styles.tabActive}`}>Бюджет</Link>
          <Link to="/finance/goals" className={styles.tab}>Цілі</Link>
          <Link to="/finance/analytics" className={styles.tab}>Аналітика</Link>
          <Link to="/finance/currency" className={styles.tab}>Валюти</Link>
        </div>

        <div className={styles.statsRow} style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Загальний бюджет</div>
            <div className={styles.statValue}>22,000 ₴</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Витрачено</div>
            <div className={`${styles.statValue} ${styles.negative}`}>13,500 ₴</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Залишок</div>
            <div className={`${styles.statValue} ${styles.positive}`}>8,500 ₴</div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Ліміти за категоріями</h3>
            <span className={styles.cardAction}>Березень 2024</span>
          </div>
          <div className={styles.budgetList}>
            {budgetCategories.map((cat, index) => {
              const percentage = Math.round((cat.spent / cat.limit) * 100);
              const isOver = percentage > 100;
              const isWarning = percentage >= 80 && percentage <= 100;
              return (
                <div key={index} className={styles.budgetItem}>
                  <div className={styles.budgetHeader}>
                    <div className={styles.budgetInfo}>
                      <span className={styles.budgetIcon}>{cat.icon}</span>
                      <span className={styles.budgetName}>{cat.name}</span>
                    </div>
                    <div className={styles.budgetValues}>
                      <span className={isOver ? styles.negative : ''}>{cat.spent.toLocaleString()} ₴</span>
                      <span className={styles.budgetLimit}> / {cat.limit.toLocaleString()} ₴</span>
                    </div>
                  </div>
                  <div className={styles.progressBar}>
                    <div
                      className={`${styles.progressFill} ${isOver ? styles.progressOver : ''} ${isWarning ? styles.progressWarning : ''}`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    ></div>
                  </div>
                  <div className={styles.budgetPercent}>
                    {percentage}% використано
                    {isOver && <span className={styles.overBudget}> (перевищено!)</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати категорію
        </button>
      </div>
    </>
  );
}
