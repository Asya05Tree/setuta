import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const recipes = [
  { name: 'Паста Карбонара', time: '30 хв', icon: '🍝' },
  { name: 'Курячі крильця', time: '45 хв', icon: '🍗' },
  { name: 'Грецький салат', time: '15 хв', icon: '🥗' },
];

const mealPlan = [
  { meal: 'Сніданок', dish: 'Вівсянка з фруктами', time: '08:00' },
  { meal: 'Обід', dish: 'Борщ з пампушками', time: '13:00' },
  { meal: 'Вечеря', dish: 'Паста Карбонара', time: '19:00' },
];

export default function Kitchen() {
  return (
    <>
      <Header title="Кухня" />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/kitchen" className={`${styles.tab} ${styles.tabActive}`}>Огляд</Link>
          <Link to="/kitchen/recipes" className={styles.tab}>Рецепти</Link>
          <Link to="/kitchen/meal-plan" className={styles.tab}>Планування</Link>
          <Link to="/kitchen/shopping-list" className={styles.tab}>Покупки</Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Рецептів</div>
            <div className={styles.statValue}>42</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Заплановано страв</div>
            <div className={styles.statValue}>21</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>В списку покупок</div>
            <div className={styles.statValue}>8</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Прострочено продуктів</div>
            <div className={`${styles.statValue} ${styles.negative}`}>2</div>
          </div>
        </div>

        <div className={styles.contentGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>План на сьогодні</h3>
              <Link to="/kitchen/meal-plan" className={styles.cardAction}>Весь план</Link>
            </div>
            <div className={styles.transactionList}>
              {mealPlan.map((item, index) => (
                <div key={index} className={styles.transaction}>
                  <div className={styles.txIcon}>🍽️</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{item.meal}</div>
                    <div className={styles.txSubtitle}>{item.dish}</div>
                  </div>
                  <div className={styles.txRight}>
                    <div className={styles.txAmount}>{item.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Популярні рецепти</h3>
              <Link to="/kitchen/recipes" className={styles.cardAction}>Всі</Link>
            </div>
            <div className={styles.transactionList}>
              {recipes.map((recipe, index) => (
                <Link key={index} to={`/kitchen/recipe/${index + 1}`} className={styles.transaction}>
                  <div className={styles.txIcon}>{recipe.icon}</div>
                  <div className={styles.txInfo}>
                    <div className={styles.txTitle}>{recipe.name}</div>
                    <div className={styles.txSubtitle}>{recipe.time}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <Link to="/kitchen/recipes/add" className={styles.addButton}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          Додати рецепт
        </Link>
      </div>
    </>
  );
}
