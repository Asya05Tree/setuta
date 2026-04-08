import { Link } from 'react-router-dom';
import styles from './Auth.module.css';

export default function ResetPassword() {
  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <div className={styles.authCard}>
          <Link to="/" className={styles.logo}>
            <span className={styles.logoIcon}>S</span>
            <span className={styles.logoText}>Setuta</span>
          </Link>

          <h1 className={styles.title}>Новий пароль</h1>
          <p className={styles.subtitle}>
            Введіть новий пароль для вашого акаунту
          </p>

          <form className={styles.form}>
            <div className={styles.formGroup}>
              <label className={styles.label}>Новий пароль</label>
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

            <Link to="/login">
              <button type="button" className={styles.submitBtn} style={{ width: '100%' }}>
                Зберегти пароль
              </button>
            </Link>
          </form>
        </div>
      </div>
    </div>
  );
}
