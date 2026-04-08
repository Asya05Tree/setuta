import { Link } from 'react-router-dom';
import styles from './Auth.module.css';

export default function ForgotPassword() {
  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <div className={styles.authCard}>
          <Link to="/login" className={styles.backLink}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m15 18-6-6 6-6"/>
            </svg>
            Назад до входу
          </Link>

          <h1 className={styles.title}>Відновлення паролю</h1>
          <p className={styles.subtitle}>
            Введіть email, пов'язаний з вашим акаунтом,
            і ми надішлемо вам посилання для скидання паролю
          </p>

          <form className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Email</label>
              <input
                type="email"
                className={styles.input}
                placeholder="your@gmail.com"
              />
            </div>

            <button type="submit" className={styles.submitBtn}>
              Надіслати посилання
            </button>
          </form>

          <p className={styles.footer}>
            Згадали пароль? <Link to="/login">Увійти</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
