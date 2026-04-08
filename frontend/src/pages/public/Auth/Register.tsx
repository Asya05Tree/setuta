import { Link } from 'react-router-dom';
import styles from './Auth.module.css';

export default function Register() {
  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <div className={styles.authCard}>
          <Link to="/" className={styles.logo}>
            <span className={styles.logoIcon}>S</span>
            <span className={styles.logoText}>Setuta</span>
          </Link>

          <h1 className={styles.title}>Реєстрація</h1>
          <p className={styles.subtitle}>
            Створіть акаунт, щоб почати користуватися Setuta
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

            <div className={styles.formGroup}>
              <label className={styles.label}>Пароль</label>
              <input
                type="password"
                className={styles.input}
                placeholder="Мін. 8 символів"
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Підтвердження паролю</label>
              <input
                type="password"
                className={styles.input}
                placeholder="Повторіть пароль"
              />
            </div>

            <Link to="/confirm-email">
              <button type="button" className={styles.submitBtn} style={{ width: '100%' }}>
                Зареєструватися
              </button>
            </Link>
          </form>

          <p className={styles.footer}>
            Вже є акаунт? <Link to="/login">Увійти</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
