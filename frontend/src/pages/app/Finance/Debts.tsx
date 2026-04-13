import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Finance.module.css';

const debts = [
  { name: 'Олексій Шевченко', amount: 2000, type: 'owe', dueDate: '20.03.2024', status: 'active', note: 'На ремонт авто' },
  { name: 'Марина Коваленко', amount: 500, type: 'owes_me', dueDate: '25.03.2024', status: 'active', note: 'За квитки на концерт' },
  { name: 'Андрій Бондаренко', amount: 3500, type: 'owe', dueDate: '01.04.2024', status: 'active', note: 'Позика' },
  { name: 'Юлія Мельник', amount: 1200, type: 'owes_me', dueDate: '15.02.2024', status: 'overdue', note: 'За обід' },
];

export default function Debts() {
  return (
    <>
      <Header
        title="Борги"
        showBack
        breadcrumbs={[
          { label: 'Фінанси', path: '/finance' },
          { label: 'Борги' }
        ]}
      />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/finance" className={styles.tab}>Огляд</Link>
          <Link to="/finance/transactions" className={styles.tab}>Транзакції</Link>
          <Link to="/finance/wallet" className={styles.tab}>Гаманець</Link>
          <Link to="/finance/debts" className={`${styles.tab} ${styles.tabActive}`}>Борги</Link>
          <Link to="/finance/budget" className={styles.tab}>Бюджет</Link>
          <Link to="/finance/goals" className={styles.tab}>Цілі</Link>
          <Link to="/finance/analytics" className={styles.tab}>Аналітика</Link>
          <Link to="/finance/currency" className={styles.tab}>Валюти</Link>
        </div>

        <div className={styles.statsRow} style={{ gridTemplateColumns: 'repeat(2, 1fr)' }}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Я винен</div>
            <div className={`${styles.statValue} ${styles.negative}`}>-5,500 ₴</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Мені винні</div>
            <div className={`${styles.statValue} ${styles.positive}`}>+1,700 ₴</div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Активні борги</h3>
          </div>
          <div className={styles.debtsList}>
            {debts.map((debt, index) => (
              <div key={index} className={styles.debtItem}>
                <div className={styles.debtAvatar}>{debt.name[0]}</div>
                <div className={styles.debtInfo}>
                  <div className={styles.debtName}>{debt.name}</div>
                  <div className={styles.debtDue}>
                    До {debt.dueDate} • {debt.note}
                    {debt.status === 'overdue' && (
                      <span className={styles.overdueTag}> Прострочено</span>
                    )}
                  </div>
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
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати борг
        </button>
      </div>
    </>
  );
}
