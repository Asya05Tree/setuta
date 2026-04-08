import { Link } from 'react-router-dom';
import styles from './Auth.module.css';

export default function Login() {
  return (
    <div className={styles.authPage}>
      <div className={styles.authContainer}>
        <div className={styles.authCard}>
          <Link to="/" className={styles.logo}>
            <span className={styles.logoIcon}>S</span>
            <span className={styles.logoText}>Setuta</span>
          </Link>

          <h1 className={styles.title}>Вхід</h1>
          <p className={styles.subtitle}>
            Введіть свої дані для входу в акаунт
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
                placeholder="••••••••"
              />
            </div>

            <Link to="/forgot-password" className={styles.forgotLink}>
              Забули пароль?
            </Link>

            <Link to="/home">
              <button type="button" className={styles.submitBtn} style={{ width: '100%' }}>
                Увійти
              </button>
            </Link>
          </form>

          <p className={styles.footer}>
            Немає акаунту? <Link to="/register">Зареєструватися</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
