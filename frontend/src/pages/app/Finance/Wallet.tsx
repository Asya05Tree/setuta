import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Finance.module.css';

type WalletType = 'personal' | 'partner' | 'family';

const wallets: { type: WalletType; label: string; icon: string; description: string; balance: number }[] = [
  { type: 'personal', label: 'Особистий', icon: '👤', description: 'Ваш особистий гаманець', balance: 52340 },
  { type: 'partner', label: 'Спільний (з партнером)', icon: '💑', description: 'Спільні витрати з партнером', balance: 18200 },
  { type: 'family', label: 'Сімейний', icon: '👨‍👩‍👧‍👦', description: 'Сімейний бюджет', balance: 34500 },
];

const walletTransactions: Record<WalletType, { icon: string; title: string; amount: number; date: string }[]> = {
  personal: [
    { icon: '☕', title: 'Кава', amount: -145, date: 'Сьогодні' },
    { icon: '🚗', title: 'Таксі', amount: -180, date: 'Сьогодні' },
    { icon: '💰', title: 'Зарплата', amount: 45000, date: 'Вчора' },
  ],
  partner: [
    { icon: '🛒', title: 'Продукти', amount: -2400, date: 'Сьогодні' },
    { icon: '🏠', title: 'Комунальні', amount: -3200, date: '10.04' },
    { icon: '💰', title: 'Поповнення', amount: 10000, date: '01.04' },
  ],
  family: [
    { icon: '🍕', title: 'Ресторан', amount: -1800, date: 'Сьогодні' },
    { icon: '🎓', title: 'Навчання', amount: -5500, date: '08.04' },
    { icon: '💰', title: 'Поповнення', amount: 20000, date: '01.04' },
  ],
};

export default function Wallet() {
  const [activeWallet, setActiveWallet] = useState<WalletType>('personal');
  const current = wallets.find((w) => w.type === activeWallet)!;
  const transactions = walletTransactions[activeWallet];

  return (
    <>
      <Header title="Фінанси" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/finance" className={styles.tab}>Огляд</Link>
          <Link to="/finance/transactions" className={styles.tab}>Транзакції</Link>
          <Link to="/finance/wallet" className={`${styles.tab} ${styles.tabActive}`}>Гаманець</Link>
          <Link to="/finance/debts" className={styles.tab}>Борги</Link>
          <Link to="/finance/budget" className={styles.tab}>Бюджет</Link>
          <Link to="/finance/goals" className={styles.tab}>Цілі</Link>
          <Link to="/finance/analytics" className={styles.tab}>Аналітика</Link>
          <Link to="/finance/currency" className={styles.tab}>Валюти</Link>
        </div>

        <div className={styles.walletSelector}>
          {wallets.map((w) => (
            <button
              key={w.type}
              className={`${styles.walletCard} ${activeWallet === w.type ? styles.walletCardActive : ''}`}
              onClick={() => setActiveWallet(w.type)}
            >
              <div className={styles.walletIcon}>{w.icon}</div>
              <div className={styles.walletInfo}>
                <div className={styles.walletLabel}>{w.label}</div>
                <div className={styles.walletBalance}>{w.balance.toLocaleString()} &#8372;</div>
              </div>
            </button>
          ))}
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>
              {current.icon} {current.label}
            </h3>
          </div>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: 16 }}>
            {current.description}
          </p>

          <div className={styles.statCard} style={{ marginBottom: 20 }}>
            <div className={styles.statLabel}>Баланс</div>
            <div className={styles.statValue}>{current.balance.toLocaleString()} &#8372;</div>
          </div>

          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Останні операції</h3>
          </div>
          <div className={styles.transactionList}>
            {transactions.map((tx, index) => (
              <div key={index} className={styles.transaction}>
                <div className={styles.txIcon}>{tx.icon}</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>{tx.title}</div>
                  <div className={styles.txSubtitle}>{tx.date}</div>
                </div>
                <div className={`${styles.txAmount} ${tx.amount > 0 ? styles.positive : styles.negative}`}>
                  {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString()} &#8372;
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
