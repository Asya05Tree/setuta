import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Finance.module.css';

const transactions = [
  { icon: '🛒', title: 'Продукти', subtitle: 'Сільпо', amount: -1250, date: 'Сьогодні' },
  { icon: '🚗', title: 'Таксі', subtitle: 'Uber', amount: -180, date: 'Сьогодні' },
  { icon: '💰', title: 'Зарплата', subtitle: 'ФОП', amount: 45000, date: 'Вчора' },
  { icon: '☕', title: 'Кава', subtitle: 'Starbucks', amount: -145, date: 'Вчора' },
  { icon: '💊', title: 'Аптека', subtitle: 'Подорожник', amount: -320, date: '15.03' },
];

const debts = [
  { name: 'Олексій', amount: 2000, type: 'owe', dueDate: '20.03.2024' },
  { name: 'Марина', amount: 500, type: 'owes_me', dueDate: '25.03.2024' },
];

export default function Finance() {
  return (
    <>
      <Header title="Фінанси" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/finance" className={`${styles.tab} ${styles.tabActive}`}>Огляд</Link>
          <Link to="/finance/transactions" className={styles.tab}>Транзакції</Link>
          <Link to="/finance/wallet" className={styles.tab}>Гаманець</Link>
          <Link to="/finance/debts" className={styles.tab}>Борги</Link>
          <Link to="/finance/budget" className={styles.tab}>Бюджет</Link>
          <Link to="/finance/goals" className={styles.tab}>Цілі</Link>
          <Link to="/finance/analytics" className={styles.tab}>Аналітика</Link>
          <Link to="/finance/currency" className={styles.tab}>Валюти</Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Загальний баланс</div>
            <div className={styles.statValue}>52,340 ₴</div>
            <div className={`${styles.statChange} ${styles.positive}`}>+12.5% за місяць</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Доходи (березень)</div>
            <div className={styles.statValue}>45,000 ₴</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Витрати (березень)</div>
            <div className={styles.statValue}>12,450 ₴</div>
            <div className={`${styles.statChange} ${styles.negative}`}>+8% vs лютий</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Залишок бюджету</div>
            <div className={styles.statValue}>7,550 ₴</div>
          </div>
        </div>

        <div className={styles.contentGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Останні транзакції</h3>
              <Link to="/finance/transactions" className={styles.cardAction}>Всі</Link>
            </div>
            <div className={styles.transactionList}>
              {transactions.map((tx, index) => (
                <div key={index} className={styles.transaction}>
                  <div className={styles.txIcon}>{tx.icon}</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{tx.title}</div>
                    <div className={styles.txSubtitle}>{tx.subtitle}</div>
                  </div>
                  <div className={styles.txRight}>
                    <div className={`${styles.txAmount} ${tx.amount > 0 ? styles.positive : styles.negative}`}>
                      {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString()} ₴
                    </div>
                    <div className={styles.txDate}>{tx.date}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Борги</h3>
              <Link to="/finance/debts" className={styles.cardAction}>Всі</Link>
            </div>
            <div className={styles.debtsList}>
              {debts.map((debt, index) => (
                <div key={index} className={styles.debtItem}>
                  <div className={styles.debtAvatar}>{debt.name[0]}</div>
                  <div className={styles.debtInfo}>
                    <div className={styles.debtName}>{debt.name}</div>
                    <div className={styles.debtDue}>До {debt.dueDate}</div>
                  </div>
                  <div className={styles.debtAmount}>
                    <span className={debt.type === 'owe' ? styles.negative : styles.positive}>
                      {debt.type === 'owe' ? '-' : '+'}{debt.amount.toLocaleString()} ₴
                    </span>
                    <span className={styles.debtType}>
                      {debt.type === 'owe' ? 'Я винен' : 'Мені винні'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.cardHeader} style={{ marginTop: 24 }}>
              <h3 className={styles.cardTitle}>Фінансові цілі</h3>
              <Link to="/finance/goals" className={styles.cardAction}>Всі</Link>
            </div>
            <div className={styles.goalItem}>
              <div className={styles.goalInfo}>
                <div className={styles.goalName}>Відпустка в Італії</div>
                <div className={styles.goalProgress}>35,000 / 100,000 ₴</div>
              </div>
              <div className={styles.progressBar}>
                <div className={styles.progressFill} style={{ width: '35%' }}></div>
              </div>
            </div>
          </div>
        </div>

        <Link to="/finance/transactions/add" className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати транзакцію
        </Link>
      </div>
    </>
  );
}
