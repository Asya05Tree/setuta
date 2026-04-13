import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Finance.module.css';

const transactions = [
  { icon: '🛒', title: 'Продукти', subtitle: 'Сільпо', amount: -1250, date: '18.03.2024', category: 'Їжа' },
  { icon: '🚗', title: 'Таксі', subtitle: 'Uber', amount: -180, date: '18.03.2024', category: 'Транспорт' },
  { icon: '💰', title: 'Зарплата', subtitle: 'ФОП', amount: 45000, date: '17.03.2024', category: 'Дохід' },
  { icon: '☕', title: 'Кава', subtitle: 'Starbucks', amount: -145, date: '17.03.2024', category: 'Їжа' },
  { icon: '💊', title: 'Аптека', subtitle: 'Подорожник', amount: -320, date: '15.03.2024', category: "Здоров'я" },
  { icon: '🎬', title: 'Кінотеатр', subtitle: 'Планета Кіно', amount: -350, date: '14.03.2024', category: 'Розваги' },
  { icon: '🏠', title: 'Комунальні', subtitle: 'YASNO', amount: -1800, date: '10.03.2024', category: 'Дім' },
  { icon: '📱', title: 'Мобільний зв\'язок', subtitle: 'Київстар', amount: -200, date: '05.03.2024', category: 'Зв\'язок' },
];

export default function Transactions() {
  return (
    <>
      <Header
        title="Транзакції"
        showBack
        breadcrumbs={[
          { label: 'Фінанси', path: '/finance' },
          { label: 'Транзакції' }
        ]}
      />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/finance" className={styles.tab}>Огляд</Link>
          <Link to="/finance/transactions" className={`${styles.tab} ${styles.tabActive}`}>Транзакції</Link>
          <Link to="/finance/wallet" className={styles.tab}>Гаманець</Link>
          <Link to="/finance/debts" className={styles.tab}>Борги</Link>
          <Link to="/finance/budget" className={styles.tab}>Бюджет</Link>
          <Link to="/finance/goals" className={styles.tab}>Цілі</Link>
          <Link to="/finance/analytics" className={styles.tab}>Аналітика</Link>
          <Link to="/finance/currency" className={styles.tab}>Валюти</Link>
        </div>

        <div className={styles.filterBar}>
          <select className={styles.filterSelect}>
            <option>Всі категорії</option>
            <option>Їжа</option>
            <option>Транспорт</option>
            <option>Здоров'я</option>
            <option>Розваги</option>
          </select>
          <select className={styles.filterSelect}>
            <option>Цей місяць</option>
            <option>Минулий місяць</option>
            <option>За 3 місяці</option>
            <option>За рік</option>
          </select>
          <select className={styles.filterSelect}>
            <option>Всі типи</option>
            <option>Витрати</option>
            <option>Доходи</option>
          </select>
        </div>

        <div className={styles.card}>
          <div className={styles.transactionList}>
            {transactions.map((tx, index) => (
              <div key={index} className={styles.transaction}>
                <div className={styles.txIcon}>{tx.icon}</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>{tx.title}</div>
                  <div className={styles.txSubtitle}>{tx.subtitle} • {tx.category}</div>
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
