import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const mediaItems = [
  { title: 'Inception', author: 'Christopher Nolan', type: 'movie', status: 'completed', rating: 9 },
  { title: 'Breaking Bad', author: 'Vince Gilligan', type: 'series', status: 'watching', rating: null },
  { title: '1984', author: 'George Orwell', type: 'book', status: 'reading', rating: null },
  { title: 'Attack on Titan', author: 'Hajime Isayama', type: 'anime', status: 'completed', rating: 10 },
  { title: 'The Dark Knight', author: 'Christopher Nolan', type: 'movie', status: 'completed', rating: 10 },
];

const typeIcons: Record<string, string> = {
  movie: '🎬',
  series: '📺',
  anime: '🎌',
  book: '📚',
  manga: '📖',
};

const statusLabels: Record<string, string> = {
  watching: 'Дивлюся',
  reading: 'Читаю',
  completed: 'Завершено',
  planned: 'Заплановано',
  dropped: 'Покинуто',
};

export default function Media() {
  return (
    <>
      <Header title="Медіатека" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/media" className={`${styles.tab} ${styles.tabActive}`}>Всі</Link>
          <Link to="/media?type=movie" className={styles.tab}>Фільми</Link>
          <Link to="/media?type=series" className={styles.tab}>Серіали</Link>
          <Link to="/media?type=anime" className={styles.tab}>Аніме</Link>
          <Link to="/media?type=book" className={styles.tab}>Книги</Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього</div>
            <div className={styles.statValue}>156</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Дивлюся / Читаю</div>
            <div className={styles.statValue}>5</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Заплановано</div>
            <div className={styles.statValue}>23</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Завершено</div>
            <div className={`${styles.statValue} ${styles.positive}`}>128</div>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Останні додані</h3>
          </div>
          <div className={styles.transactionList}>
            {mediaItems.map((item, index) => (
              <div key={index} className={styles.transaction}>
                <div className={styles.txIcon}>{typeIcons[item.type]}</div>
                <div className={styles.txInfo}>
                  <div className={styles.txTitle}>{item.title}</div>
                  <div className={styles.txSubtitle}>{item.author}</div>
                </div>
                <div className={styles.txRight}>
                  <div className={styles.txAmount}>
                    {item.rating ? `${item.rating}/10` : statusLabels[item.status]}
                  </div>
                  <div className={styles.txDate}>{statusLabels[item.status]}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <button className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати
        </button>
      </div>
    </>
  );
}
