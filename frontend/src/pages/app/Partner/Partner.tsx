import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

export default function Partner() {
  return (
    <>
      <Header title="Партнер" />
      <div className={styles.page}>
        <div className={styles.card} style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: '4rem', marginBottom: 24 }}>💑</div>
          <h2 style={{ marginBottom: 8 }}>Підключіть партнера</h2>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: 24, maxWidth: 400, marginLeft: 'auto', marginRight: 'auto' }}>
            Зв'яжіть свій акаунт з партнером, щоб ділитися календарем,
            кухнею, домом та іншими модулями
          </p>
          <button className={styles.addButton}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
              <circle cx="9" cy="7" r="4"/>
              <line x1="19" x2="19" y1="8" y2="14"/>
              <line x1="22" x2="16" y1="11" y2="11"/>
            </svg>
            Запросити партнера
          </button>
        </div>

        <div className={styles.card} style={{ marginTop: 24 }}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Спільні модулі</h3>
          </div>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: 16 }}>
            Після підключення партнера ви зможете ділитися:
          </p>
          <div className={styles.transactionList}>
            {[
              { icon: '📅', name: 'Менструальний календар' },
              { icon: '🍳', name: 'Кухня та рецепти' },
              { icon: '🏠', name: 'Інвентар дому' },
              { icon: '🌿', name: 'Рослини' },
              { icon: '🐾', name: 'Домашні тварини' },
              { icon: '💰', name: 'Спільний гаманець' },
            ].map((item, index) => (
              <div key={index} className={styles.transaction}>
                <div className={styles.txIcon}>{item.icon}</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>{item.name}</div>
                </div>
                <label style={{ position: 'relative', width: 48, height: 26, cursor: 'not-allowed', opacity: 0.5 }}>
                  <input type="checkbox" disabled style={{ opacity: 0, width: 0, height: 0 }} />
                  <span style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'var(--color-border)',
                    borderRadius: 13,
                  }}></span>
                </label>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
