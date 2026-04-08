import styles from './Error.module.css';

export default function Offline() {
  return (
    <div className={styles.errorPage}>
      <div className={styles.errorContent}>
        <div className={styles.offlineIcon}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M2 12h1"/>
            <path d="M6.4 6.4l.7.7"/>
            <path d="M12 2v1"/>
            <path d="M17.6 6.4l-.7.7"/>
            <path d="M22 12h-1"/>
            <path d="M12 22v-1"/>
            <path d="m2 2 20 20"/>
            <path d="M8.5 16.5a5 5 0 0 1 7 0"/>
            <path d="M5.1 13.1a10 10 0 0 1 13.8 0"/>
            <path d="M2 10a15 15 0 0 1 20 0"/>
          </svg>
        </div>
        <h1 className={styles.errorTitle}>Ви офлайн</h1>
        <p className={styles.errorDescription}>
          Перевірте підключення до інтернету та спробуйте знову.
          Деякі функції можуть бути недоступні в офлайн-режимі.
        </p>
        <div className={styles.errorActions}>
          <button onClick={() => window.location.reload()} className={styles.primaryBtn}>
            Спробувати знову
          </button>
        </div>
      </div>
    </div>
  );
}
