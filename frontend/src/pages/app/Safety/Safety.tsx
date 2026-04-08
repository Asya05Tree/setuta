import Header from '../../../components/Header';
import styles from './Safety.module.css';

const emergencyServices = [
  { name: 'Поліція', number: '102', icon: '👮' },
  { name: 'Швидка допомога', number: '103', icon: '🚑' },
  { name: 'Пожежна служба', number: '101', icon: '🚒' },
  { name: 'Газова служба', number: '104', icon: '⚡' },
];

export default function Safety() {
  return (
    <>
      <Header title="Безпека та тривоги" />
      <div className={styles.page}>
        <div className={styles.alertBanner}>
          <div className={styles.alertHeader}>
            <span className={styles.alertFlag}>🇺🇦</span>
            <span className={styles.alertTitle}>UKRAINE</span>
            <span className={styles.alertStatus}>Без тривоги</span>
          </div>
          <div className={styles.alertContent}>
            <p className={styles.alertMessage}>
              Останнє повідомлення: Відбій тривоги у Київській області
            </p>
            <span className={styles.alertTime}>12:45 • @air_alert_ua</span>
          </div>
        </div>

        <div className={styles.cityAlert}>
          <div className={styles.cityHeader}>
            <span>Місто: Київ</span>
            <button className={styles.changeCity}>Змінити</button>
          </div>
          <div className={styles.cityContent}>
            <p className={styles.alertMessage}>
              Останнє повідомлення для Києва: Загроза БпЛА минула
            </p>
            <span className={styles.alertTime}>12:30 • @kyiv_alert</span>
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Екстрені служби</h2>
          <div className={styles.servicesGrid}>
            {emergencyServices.map((service, index) => (
              <a key={index} href={`tel:${service.number}`} className={styles.serviceCard}>
                <span className={styles.serviceIcon}>{service.icon}</span>
                <span className={styles.serviceName}>{service.name}</span>
                <span className={styles.serviceNumber}>{service.number}</span>
              </a>
            ))}
          </div>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Мої екстрені контакти</h2>
          <div className={styles.contactsList}>
            <div className={styles.contactItem}>
              <div className={styles.contactAvatar}>М</div>
              <div className={styles.contactInfo}>
                <span className={styles.contactName}>Мама</span>
                <span className={styles.contactPhone}>+380 67 123 4567</span>
              </div>
              <a href="tel:+380671234567" className={styles.callBtn}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
              </a>
            </div>
            <div className={styles.contactItem}>
              <div className={styles.contactAvatar}>Т</div>
              <div className={styles.contactInfo}>
                <span className={styles.contactName}>Тато</span>
                <span className={styles.contactPhone}>+380 50 234 5678</span>
              </div>
              <a href="tel:+380502345678" className={styles.callBtn}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
                </svg>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
