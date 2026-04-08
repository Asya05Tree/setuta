import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Search.module.css';

const searchResults = [
  {
    category: 'Дім / Кухня / Холодильник / Риба',
    icon: '📦',
    items: [
      { title: 'Лосось філе', subtitle: '400г, свіжий', path: '/inventory/item/1' }
    ]
  },
  {
    category: 'Рецепти / Назви страв',
    icon: '📖',
    items: [
      { title: 'Лосось у вершковому соусі', subtitle: '45 хв', path: '/kitchen/recipe/1' },
      { title: 'Запечений лосось з овочами', subtitle: '60 хв', path: '/kitchen/recipe/2' },
      { title: 'Паста з лососем', subtitle: '30 хв', path: '/kitchen/recipe/3' }
    ]
  },
  {
    category: 'Рецепти / Інгредієнти',
    icon: '🧂',
    items: [
      { title: 'В складі 12 рецептів', subtitle: 'Переглянути всі', path: '/kitchen/recipes?ingredient=salmon' }
    ]
  },
  {
    category: 'Хобі / Рибалка / Мій улов',
    icon: '🎣',
    items: [
      { title: 'Лосось 2.3 кг', subtitle: 'р. Дніпро, 12.06.2024', path: '/hobbies/fishing/1' }
    ]
  }
];

export default function Search() {
  return (
    <>
      <Header title="Пошук" showBack />
      <div className={styles.page}>
        <div className={styles.searchBox}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.35-4.35"/>
          </svg>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Пошук по всій системі..."
            defaultValue="лосось"
            autoFocus
          />
          <button className={styles.clearBtn}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6 6 18"/>
              <path d="m6 6 12 12"/>
            </svg>
          </button>
        </div>

        <div className={styles.resultsHeader}>
          <span className={styles.resultsCount}>
            За запитом "лосось" знайдено 18 згадок
          </span>
        </div>

        <div className={styles.results}>
          {searchResults.map((group, index) => (
            <div key={index} className={styles.resultGroup}>
              <div className={styles.groupHeader}>
                <span className={styles.groupIcon}>{group.icon}</span>
                <span className={styles.groupCategory}>{group.category}</span>
                <span className={styles.groupCount}>{group.items.length}</span>
              </div>
              <div className={styles.groupItems}>
                {group.items.map((item, itemIndex) => (
                  <Link key={itemIndex} to={item.path} className={styles.resultItem}>
                    <div className={styles.resultInfo}>
                      <span className={styles.resultTitle}>{item.title}</span>
                      <span className={styles.resultSubtitle}>{item.subtitle}</span>
                    </div>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="m9 18 6-6-6-6"/>
                    </svg>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className={styles.quickLinks}>
          <h3 className={styles.quickLinksTitle}>Швидкий перехід</h3>
          <div className={styles.quickLinksGrid}>
            <Link to="/inventory" className={styles.quickLink}>Холодильник</Link>
            <Link to="/kitchen/recipes" className={styles.quickLink}>Рецепти</Link>
            <Link to="/hobbies" className={styles.quickLink}>Рибалка</Link>
          </div>
        </div>
      </div>
    </>
  );
}
