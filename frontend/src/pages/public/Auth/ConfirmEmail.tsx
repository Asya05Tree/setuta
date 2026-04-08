import { Link } from 'react-router-dom';
import styles from './Auth.module.css';

export default function ConfirmEmail() {
  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <div className={styles.authCard}>
          <Link to="/" className={styles.logo}>
            <span className={styles.logoIcon}>S</span>
            <span className={styles.logoText}>Setuta</span>
          </Link>

          <div className={styles.iconWrapper}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect width="20" height="16" x="2" y="4" rx="2"/>
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
            </svg>
          </div>

          <h1 className={styles.title}>Підтвердіть email</h1>
          <p className={styles.subtitle}>
            Ми надіслали 6-значний код на вашу електронну пошту.
            Введіть його нижче.
          </p>

          <div className={styles.codeInputs}>
            <input type="text" maxLength={1} className={styles.codeInput} />
            <input type="text" maxLength={1} className={styles.codeInput} />
            <input type="text" maxLength={1} className={styles.codeInput} />
            <input type="text" maxLength={1} className={styles.codeInput} />
            <input type="text" maxLength={1} className={styles.codeInput} />
            <input type="text" maxLength={1} className={styles.codeInput} />
          </div>

          <Link to="/home">
            <button type="button" className={styles.submitBtn} style={{ width: '100%' }}>
              Підтвердити
            </button>
          </Link>

          <p className={styles.resendLink}>
            Не отримали код?{' '}
            <button type="button">
              Надіслати знову
            </button>
          </p>

          <p className={styles.footer}>
            <Link to="/register">Змінити email</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
