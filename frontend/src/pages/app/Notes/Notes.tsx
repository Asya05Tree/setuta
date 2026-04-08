import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const notes = [
  { title: 'Ідеї для проєкту', type: 'text', updated: 'Сьогодні', icon: '📝' },
  { title: 'Скетч інтерфейсу', type: 'canvas', updated: 'Вчора', icon: '🎨' },
  { title: 'Зустріч з клієнтом', type: 'voice', updated: '15.03', icon: '🎙️' },
  { title: 'Фото документів', type: 'photo', updated: '14.03', icon: '📷' },
  { title: 'Список покупок', type: 'text', updated: '12.03', icon: '📝' },
];

export default function Notes() {
  return (
    <>
      <Header title="Нотатки" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/notes" className={`${styles.tab} ${styles.tabActive}`}>Всі</Link>
          <Link to="/notes?type=text" className={styles.tab}>Текстові</Link>
          <Link to="/notes?type=canvas" className={styles.tab}>Дошки</Link>
          <Link to="/notes?type=voice" className={styles.tab}>Голосові</Link>
          <Link to="/notes?type=photo" className={styles.tab}>Фото</Link>
        </div>

        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="Пошук нотаток..."
            className={styles.filterSelect}
            style={{ flex: 1, maxWidth: 400 }}
          />
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Нотатки ({notes.length})</h3>
          </div>
          <div className={styles.transactionList}>
            {notes.map((note, index) => (
              <Link key={index} to={`/notes/${index + 1}`} className={styles.transaction}>
                <div className={styles.txIcon}>{note.icon}</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>{note.title}</div>
                  <div className={styles.txSubtitle}>
                    {note.type === 'text' && 'Текстова'}
                    {note.type === 'canvas' && 'Дошка'}
                    {note.type === 'voice' && 'Голосова'}
                    {note.type === 'photo' && 'Фото'}
                  </div>
                </div>
                <div className={styles.txRight}>
                  <div className={styles.txDate}>{note.updated}</div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <Link to="/notes/new/text" className={styles.addButton}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Текстова
          </Link>
          <Link to="/notes/new/canvas" className={styles.addButton} style={{ background: 'var(--color-accent-light)', color: 'var(--color-accent)' }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14"/>
            </svg>
            Дошка
          </Link>
        </div>
      </div>
    </>
  );
}
