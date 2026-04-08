import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Profile.module.css';

export default function Profile() {
  return (
    <>
      <Header title="Профіль" showBack />
      <div className={styles.page}>
        <div className={styles.profileHeader}>
          <div className={styles.avatar}>
            <span>ІП</span>
          </div>
          <div className={styles.profileInfo}>
            <h1 className={styles.name}>Іван Петренко</h1>
            <p className={styles.email}>ivan.petrenko@gmail.com</p>
            <span className={styles.badge}>Україна, Київ</span>
          </div>
          <button className={styles.editBtn}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
              <path d="M18.375 2.625a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4Z"/>
            </svg>
            Редагувати
          </button>
        </div>

        <div className={styles.sections}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Особисті дані</h2>
            <div className={styles.grid}>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Ім'я</span>
                <span className={styles.fieldValue}>Іван</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Прізвище</span>
                <span className={styles.fieldValue}>Петренко</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>По батькові</span>
                <span className={styles.fieldValue}>Васильович</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Нікнейм</span>
                <span className={styles.fieldValue}>@ivan_petrenko</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Дата народження</span>
                <span className={styles.fieldValue}>15.03.1995 (29 років)</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Стать</span>
                <span className={styles.fieldValue}>Чоловіча</span>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Фізичні дані</h2>
            <div className={styles.grid}>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Ріст</span>
                <span className={styles.fieldValue}>178 см</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Вага</span>
                <span className={styles.fieldValue}>75 кг</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>ІМТ</span>
                <span className={styles.fieldValue}>23.7 (норма)</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Група крові</span>
                <span className={styles.fieldValue}>II (A)+</span>
              </div>
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Контактні дані</h2>
            <div className={styles.grid}>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Email</span>
                <span className={styles.fieldValue}>ivan.petrenko@gmail.com</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Країна</span>
                <span className={styles.fieldValue}>Україна</span>
              </div>
              <div className={styles.field}>
                <span className={styles.fieldLabel}>Місто</span>
                <span className={styles.fieldValue}>Київ</span>
              </div>
            </div>
          </section>
        </div>

        <div className={styles.actions}>
          <Link to="/settings" className={styles.actionLink}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
            Налаштування акаунту
          </Link>
          <button className={styles.logoutBtn}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" x2="9" y1="12" y2="12"/>
            </svg>
            Вийти з акаунту
          </button>
        </div>
      </div>
    </>
  );
}
