import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
// Meal plan tab added below.
import { useHomeStore } from '../../../store/homeStore';
import type { HomeItem } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

type Tab = 'overview' | 'appliances' | 'cookware';

export default function KitchenRoom() {
  const [tab, setTab] = useState<Tab>('overview');
  const {
    foodItems,
    recipes,
    kitchenAppliances,
    kitchenCookware,
    addKitchenItem,
    removeKitchenItem,
  } = useHomeStore();

  const [showForm, setShowForm] = useState<'appliances' | 'cookware' | null>(null);
  const [formName, setFormName] = useState('');
  const [formQty, setFormQty] = useState(1);
  const [formNotes, setFormNotes] = useState('');

  const expiredFood = foodItems.filter((f) => new Date(f.expiryDate) < new Date()).length;

  const canCookRecipes = recipes.filter((recipe) => {
    return recipe.ingredients.every((ing) =>
      foodItems.some((f) => f.name.toLowerCase().includes(ing.name.toLowerCase()))
    );
  }).length;

  const handleAddItem = () => {
    if (!formName.trim() || !showForm) return;
    const item: HomeItem = {
      id: crypto.randomUUID(),
      name: formName.trim(),
      quantity: formQty,
      unit: 'шт',
      category: showForm,
      notes: formNotes.trim(),
      createdAt: new Date().toISOString(),
    };
    addKitchenItem(showForm, item);
    setFormName('');
    setFormQty(1);
    setFormNotes('');
    setShowForm(null);
  };

  const renderItemsList = (items: HomeItem[], section: 'appliances' | 'cookware') => (
    <div className={styles.transactionList}>
      {items.length === 0 ? (
        <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 24 }}>
          Поки що порожньо
        </p>
      ) : (
        items.map((item) => (
          <div key={item.id} className={styles.transaction}>
            <div className={styles.txIcon}>{section === 'appliances' ? '🔌' : '🍳'}</div>
            <div className={styles.txInfo}>
              <div className={styles.txTitle}>{item.name}</div>
              {item.notes && <div className={styles.txSubtitle}>{item.notes}</div>}
            </div>
            <div className={styles.txRight}>
              <div className={styles.txAmount}>{item.quantity} шт</div>
              <button
                onClick={() => removeKitchenItem(section, item.id)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--color-danger)',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                  padding: '4px 0',
                }}
              >
                Видалити
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <>
      <Header
        title="Кухня"
        breadcrumbs={[
          { label: 'Головна', path: '/home' },
          { label: 'Дім', path: '/inventory' },
          { label: 'Кухня' },
        ]}
      />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${tab === 'overview' ? styles.tabActive : ''}`}
            onClick={() => setTab('overview')}
          >
            Огляд
          </button>
          <Link to="/inventory/kitchen/food" className={styles.tab}>
            Склад їжі
          </Link>
          <Link to="/inventory/kitchen/recipes" className={styles.tab}>
            Книга рецептів
          </Link>
          <Link to="/inventory/kitchen/meal-plan" className={styles.tab}>
            План харчування
          </Link>
          <button
            className={`${styles.tab} ${tab === 'appliances' ? styles.tabActive : ''}`}
            onClick={() => setTab('appliances')}
          >
            Кухонні прилади
          </button>
          <button
            className={`${styles.tab} ${tab === 'cookware' ? styles.tabActive : ''}`}
            onClick={() => setTab('cookware')}
          >
            Для готування
          </button>
        </div>

        {tab === 'overview' && (
          <>
            <div className={styles.statsRow}>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>Продуктів</div>
                <div className={styles.statValue}>{foodItems.length}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>Рецептів</div>
                <div className={styles.statValue}>{recipes.length}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>Можна приготувати</div>
                <div className={`${styles.statValue} ${styles.positive}`}>{canCookRecipes}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>Прострочено</div>
                <div className={`${styles.statValue} ${expiredFood > 0 ? styles.negative : ''}`}>
                  {expiredFood}
                </div>
              </div>
            </div>

            <div className={styles.contentGrid}>
              <Link to="/inventory/kitchen/food" className={styles.card} style={{ textDecoration: 'none' }}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.cardTitle}>Склад їжі</h3>
                  <span className={styles.cardAction}>Перейти &rarr;</span>
                </div>
                <div className={styles.transactionList}>
                  {foodItems.slice(0, 3).map((item) => (
                    <div key={item.id} className={styles.transaction}>
                      <div className={styles.txIcon}>🥘</div>
                      <div className={styles.txInfo}>
                        <div className={styles.txTitle}>{item.name}</div>
                        <div className={styles.txSubtitle}>
                          {item.quantity} {item.unit}
                        </div>
                      </div>
                      <div className={styles.txRight}>
                        <div className={styles.txAmount}>{item.calories} ккал</div>
                        <div
                          className={styles.txDate}
                          style={{
                            color:
                              new Date(item.expiryDate) < new Date()
                                ? 'var(--color-danger)'
                                : undefined,
                          }}
                        >
                          до {new Date(item.expiryDate).toLocaleDateString('uk')}
                        </div>
                      </div>
                    </div>
                  ))}
                  {foodItems.length === 0 && (
                    <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 16 }}>
                      Додайте продукти
                    </p>
                  )}
                </div>
              </Link>

              <Link to="/inventory/kitchen/recipes" className={styles.card} style={{ textDecoration: 'none' }}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.cardTitle}>Книга рецептів</h3>
                  <span className={styles.cardAction}>Перейти &rarr;</span>
                </div>
                <div className={styles.transactionList}>
                  {recipes.slice(0, 3).map((recipe) => {
                    const canCook = recipe.ingredients.every((ing) =>
                      foodItems.some((f) =>
                        f.name.toLowerCase().includes(ing.name.toLowerCase())
                      )
                    );
                    return (
                      <div key={recipe.id} className={styles.transaction}>
                        <div
                          className={styles.txIcon}
                          style={{
                            background: canCook
                              ? 'rgba(52, 199, 89, 0.1)'
                              : 'rgba(232, 85, 85, 0.1)',
                          }}
                        >
                          {canCook ? '🟢' : '🔴'}
                        </div>
                        <div className={styles.txInfo}>
                          <div className={styles.txTitle}>{recipe.name}</div>
                          <div className={styles.txSubtitle}>{recipe.cookingTime}</div>
                        </div>
                      </div>
                    );
                  })}
                  {recipes.length === 0 && (
                    <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 16 }}>
                      Додайте рецепти
                    </p>
                  )}
                </div>
              </Link>
            </div>
          </>
        )}

        {tab === 'appliances' && (
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Кухонні прилади</h3>
              <button
                className={styles.cardAction}
                onClick={() => setShowForm(showForm === 'appliances' ? null : 'appliances')}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                + Додати
              </button>
            </div>
            {showForm === 'appliances' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16, padding: 16, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)' }}>
                <input
                  type="text"
                  placeholder="Назва приладу"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className={styles.filterSelect}
                />
                <input
                  type="number"
                  placeholder="Кількість"
                  value={formQty}
                  onChange={(e) => setFormQty(Number(e.target.value))}
                  className={styles.filterSelect}
                  min={1}
                />
                <input
                  type="text"
                  placeholder="Примітки"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className={styles.filterSelect}
                />
                <button className={styles.addButton} onClick={handleAddItem}>
                  Додати
                </button>
              </div>
            )}
            {renderItemsList(kitchenAppliances, 'appliances')}
          </div>
        )}

        {tab === 'cookware' && (
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Речі для готування</h3>
              <button
                className={styles.cardAction}
                onClick={() => setShowForm(showForm === 'cookware' ? null : 'cookware')}
                style={{ background: 'none', border: 'none', cursor: 'pointer' }}
              >
                + Додати
              </button>
            </div>
            {showForm === 'cookware' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16, padding: 16, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)' }}>
                <input
                  type="text"
                  placeholder="Назва"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className={styles.filterSelect}
                />
                <input
                  type="number"
                  placeholder="Кількість"
                  value={formQty}
                  onChange={(e) => setFormQty(Number(e.target.value))}
                  className={styles.filterSelect}
                  min={1}
                />
                <input
                  type="text"
                  placeholder="Примітки"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className={styles.filterSelect}
                />
                <button className={styles.addButton} onClick={handleAddItem}>
                  Додати
                </button>
              </div>
            )}
            {renderItemsList(kitchenCookware, 'cookware')}
          </div>
        )}
      </div>
    </>
  );
}
