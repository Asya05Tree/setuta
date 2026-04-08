import { Link } from 'react-router-dom';
import styles from './Error.module.css';

export default function ServerError() {
  return (
    <div className={styles.errorPage}>
      <div className={styles.errorContent}>
        <div className={styles.errorCode}>500</div>
        <h1 className={styles.errorTitle}>Помилка сервера</h1>
        <p className={styles.errorDescription}>
          Щось пішло не так на нашій стороні. Спробуйте оновити сторінку
          або поверніться пізніше.
        </p>
        <div className={styles.errorActions}>
          <button onClick={() => window.location.reload()} className={styles.primaryBtn}>
            Оновити сторінку
          </button>
          <Link to="/home" className={styles.secondaryBtn}>
            На головну
          </Link>
        </div>
      </div>
    </div>
  );
}
