import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const contacts = [
  { name: 'Олексій Шевченко', phone: '+380 67 123 4567', avatar: 'О' },
  { name: 'Марина Коваленко', phone: '+380 50 234 5678', avatar: 'М' },
  { name: 'Андрій Бондаренко', phone: '+380 93 345 6789', avatar: 'А' },
  { name: 'Юлія Мельник', phone: '+380 66 456 7890', avatar: 'Ю' },
  { name: 'Сергій Ткаченко', phone: '+380 97 567 8901', avatar: 'С' },
];

export default function Contacts() {
  return (
    <>
      <Header title="Контакти" />
      <div className={styles.page}>
        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="Пошук контактів..."
            className={styles.filterSelect}
            style={{ flex: 1, maxWidth: 400 }}
          />
          <select className={styles.filterSelect}>
            <option>Всі контакти</option>
            <option>Родина</option>
            <option>Друзі</option>
            <option>Робота</option>
          </select>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Контакти ({contacts.length})</h3>
          </div>
          <div className={styles.debtsList}>
            {contacts.map((contact, index) => (
              <Link key={index} to={`/contacts/${index + 1}`} className={styles.debtItem}>
                <div className={styles.debtAvatar}>{contact.avatar}</div>
                <div className={styles.debtInfo}>
                  <div className={styles.debtName}>{contact.name}</div>
                  <div className={styles.debtDue}>{contact.phone}</div>
                </div>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ width: 20, height: 20, color: 'var(--color-muted)' }}>
                  <path d="m9 18 6-6-6-6"/>
                </svg>
              </Link>
            ))}
          </div>
        </div>

        <Link to="/contacts/add" className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати контакт
        </Link>
      </div>
    </>
  );
}
