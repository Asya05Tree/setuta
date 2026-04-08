import { Link } from 'react-router-dom';
import styles from './Error.module.css';

export default function NotFound() {
  return (
    <div className={styles.errorPage}>
      <div className={styles.errorContent}>
        <div className={styles.errorCode}>404</div>
        <h1 className={styles.errorTitle}>Сторінку не знайдено</h1>
        <p className={styles.errorDescription}>
          На жаль, сторінка, яку ви шукаєте, не існує або була переміщена.
        </p>
        <div className={styles.errorActions}>
          <Link to="/home" className={styles.primaryBtn}>
            На головну
          </Link>
          <button onClick={() => window.history.back()} className={styles.secondaryBtn}>
            Назад
          </button>
        </div>
      </div>
    </div>
  );
}
