import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Finance.module.css';

const topExpenses = [
  { category: 'Їжа', amount: 5200, percent: 38 },
  { category: 'Комунальні', amount: 2500, percent: 19 },
  { category: 'Транспорт', amount: 1800, percent: 13 },
  { category: 'Розваги', amount: 3200, percent: 24 },
  { category: "Здоров'я", amount: 800, percent: 6 },
];

export default function FinanceAnalytics() {
  return (
    <>
      <Header
        title="Аналітика"
        showBack
        breadcrumbs={[
          { label: 'Фінанси', path: '/finance' },
          { label: 'Аналітика' }
        ]}
      />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/finance" className={styles.tab}>Огляд</Link>
          <Link to="/finance/transactions" className={styles.tab}>Транзакції</Link>
          <Link to="/finance/wallet" className={styles.tab}>Гаманець</Link>
          <Link to="/finance/debts" className={styles.tab}>Борги</Link>
          <Link to="/finance/budget" className={styles.tab}>Бюджет</Link>
          <Link to="/finance/goals" className={styles.tab}>Цілі</Link>
          <Link to="/finance/analytics" className={`${styles.tab} ${styles.tabActive}`}>Аналітика</Link>
          <Link to="/finance/currency" className={styles.tab}>Валюти</Link>
        </div>

        <div className={styles.filterBar}>
          <select className={styles.filterSelect}>
            <option>Березень 2024</option>
            <option>Лютий 2024</option>
            <option>Січень 2024</option>
          </select>
        </div>

        <div className={styles.contentGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Витрати за категоріями</h3>
            </div>
            <div className={styles.chartPlaceholder}>
              <div className={styles.pieChart}>
                {topExpenses.map((exp, i) => (
                  <div key={i} className={styles.pieSegment} style={{
                    '--percent': exp.percent,
                    '--offset': topExpenses.slice(0, i).reduce((a, b) => a + b.percent, 0)
                  } as React.CSSProperties}>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.legend}>
              {topExpenses.map((exp, index) => (
                <div key={index} className={styles.legendItem}>
                  <span className={styles.legendDot} style={{ background: `hsl(${index * 60}, 70%, 60%)` }}></span>
                  <span className={styles.legendLabel}>{exp.category}</span>
                  <span className={styles.legendValue}>{exp.amount.toLocaleString()} ₴ ({exp.percent}%)</span>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Динаміка витрат</h3>
            </div>
            <div className={styles.chartPlaceholder}>
              <div className={styles.barChart}>
                {['Січ', 'Лют', 'Бер'].map((month, i) => (
                  <div key={i} className={styles.barGroup}>
                    <div className={styles.bar} style={{ height: `${60 + i * 15}%` }}></div>
                    <span className={styles.barLabel}>{month}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.chartStats}>
              <div className={styles.chartStat}>
                <span className={styles.chartStatLabel}>Середні витрати</span>
                <span className={styles.chartStatValue}>11,800 ₴</span>
              </div>
              <div className={styles.chartStat}>
                <span className={styles.chartStatLabel}>Тренд</span>
                <span className={`${styles.chartStatValue} ${styles.negative}`}>+8%</span>
              </div>
            </div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Топ витрат</h3>
          </div>
          <div className={styles.topExpensesList}>
            {topExpenses.map((exp, index) => (
              <div key={index} className={styles.topExpense}>
                <span className={styles.topExpenseRank}>{index + 1}</span>
                <span className={styles.topExpenseCategory}>{exp.category}</span>
                <div className={styles.topExpenseBar}>
                  <div style={{ width: `${exp.percent}%`, background: `hsl(${index * 60}, 70%, 60%)` }}></div>
                </div>
                <span className={styles.topExpenseAmount}>{exp.amount.toLocaleString()} ₴</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
