import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

export default function Family() {
  return (
    <>
      <Header title="Сімейний простір" />
      <div className={styles.page}>
        <div className={styles.card} style={{ textAlign: 'center', padding: 60 }}>
          <div style={{ fontSize: '4rem', marginBottom: 24 }}>👨‍👩‍👧‍👦</div>
          <h2 style={{ marginBottom: 8 }}>Створіть сімейний простір</h2>
          <p style={{ color: 'var(--color-text-secondary)', marginBottom: 24, maxWidth: 400, marginLeft: 'auto', marginRight: 'auto' }}>
            Об'єднайте всю сім'ю в одному просторі для спільного управління
            домом, кухнею, бюджетом та іншими аспектами
          </p>
          <button className={styles.addButton}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Створити простір
          </button>
        </div>

        <div className={styles.contentGrid} style={{ marginTop: 24 }}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Що входить</h3>
            </div>
            <div className={styles.transactionList}>
              {[
                { icon: '🏠', name: 'Спільний дім', desc: 'Інвентар, техніка, рослини' },
                { icon: '🍳', name: 'Кухня', desc: 'Рецепти, план харчування, покупки' },
                { icon: '🐾', name: 'Тварини', desc: 'Догляд за домашніми улюбленцями' },
                { icon: '💰', name: 'Сімейний бюджет', desc: 'Спільний гаманець та аналітика' },
                { icon: '📅', name: 'Календар', desc: 'Загальні події та нагадування' },
              ].map((item, index) => (
                <div key={index} className={styles.transaction}>
                  <div className={styles.txIcon}>{item.icon}</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{item.name}</div>
                    <div className={styles.txSubtitle}>{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Ролі учасників</h3>
            </div>
            <div className={styles.transactionList}>
              <div className={styles.transaction}>
                <div className={styles.txIcon}>👑</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>Власник</div>
                  <div className={styles.txSubtitle}>Повний доступ, керування учасниками</div>
                </div>
              </div>
              <div className={styles.transaction}>
                <div className={styles.txIcon}>👤</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>Член сім'ї</div>
                  <div className={styles.txSubtitle}>Доступ до спільних модулів</div>
                </div>
              </div>
              <div className={styles.transaction}>
                <div className={styles.txIcon}>👶</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>Профіль дитини</div>
                  <div className={styles.txSubtitle}>Без власного входу, ведуть батьки</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
