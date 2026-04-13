import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { FoodItem, FoodUnit, FoodCategory } from '../../../types/home';
import { foodCategoryLabels } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

const units: FoodUnit[] = ['шт', 'г', 'кг', 'л', 'мл'];
const categories: FoodCategory[] = [
  'fruits', 'vegetables', 'grains', 'dishes', 'dairy', 'meat', 'fish', 'drinks', 'spices', 'sweets', 'other',
];

export default function FoodStorage() {
  const { foodItems, addFoodItem, updateFoodItem, removeFoodItem } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterCategory, setFilterCategory] = useState<FoodCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [unit, setUnit] = useState<FoodUnit>('шт');
  const [expiryDate, setExpiryDate] = useState('');
  const [content, setContent] = useState('');
  const [calories, setCalories] = useState<number>(0);
  const [category, setCategory] = useState<FoodCategory>('other');

  const resetForm = () => {
    setName('');
    setQuantity(1);
    setUnit('шт');
    setExpiryDate('');
    setContent('');
    setCalories(0);
    setCategory('other');
    setEditingId(null);
    setShowForm(false);
  };

  const handleEdit = (item: FoodItem) => {
    setName(item.name);
    setQuantity(item.quantity);
    setUnit(item.unit);
    setExpiryDate(item.expiryDate.split('T')[0]);
    setContent(item.content);
    setCalories(item.calories);
    setCategory(item.category);
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim() || !expiryDate) return;

    if (editingId) {
      updateFoodItem(editingId, {
        name: name.trim(),
        quantity,
        unit,
        expiryDate: new Date(expiryDate).toISOString(),
        content: content.trim(),
        calories,
        category,
      });
    } else {
      const item: FoodItem = {
        id: crypto.randomUUID(),
        name: name.trim(),
        quantity,
        unit,
        expiryDate: new Date(expiryDate).toISOString(),
        content: content.trim(),
        calories,
        category,
        createdAt: new Date().toISOString(),
      };
      addFoodItem(item);
    }
    resetForm();
  };

  const filtered = foodItems
    .filter((f) => filterCategory === 'all' || f.category === filterCategory)
    .filter((f) => f.name.toLowerCase().includes(searchQuery.toLowerCase()));

  const expiredCount = foodItems.filter((f) => new Date(f.expiryDate) < new Date()).length;
  const soonExpiring = foodItems.filter((f) => {
    const exp = new Date(f.expiryDate);
    const now = new Date();
    const threeDays = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    return exp > now && exp <= threeDays;
  }).length;

  return (
    <>
      <Header title="Склад їжі" />
      <div className={styles.page}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/inventory/kitchen" style={{ color: 'var(--color-accent)', fontSize: '0.875rem' }}>
            &larr; Кухня
          </Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього продуктів</div>
            <div className={styles.statValue}>{foodItems.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Категорій</div>
            <div className={styles.statValue}>
              {new Set(foodItems.map((f) => f.category)).size}
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Закінчується (3 дні)</div>
            <div className={`${styles.statValue} ${soonExpiring > 0 ? styles.negative : ''}`}>
              {soonExpiring}
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Прострочено</div>
            <div className={`${styles.statValue} ${expiredCount > 0 ? styles.negative : ''}`}>
              {expiredCount}
            </div>
          </div>
        </div>

        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="Пошук продукту..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.filterSelect}
            style={{ flex: 1, minWidth: 200 }}
          />
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value as FoodCategory | 'all')}
            className={styles.filterSelect}
          >
            <option value="all">Всі категорії</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {foodCategoryLabels[cat]}
              </option>
            ))}
          </select>
        </div>

        <button
          className={styles.addButton}
          onClick={() => {
            resetForm();
            setShowForm(!showForm);
          }}
          style={{ marginBottom: 20 }}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          {showForm ? 'Скасувати' : 'Додати продукт'}
        </button>

        {showForm && (
          <div
            className={styles.card}
            style={{ marginBottom: 20 }}
          >
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати продукт' : 'Новий продукт'}
            </h3>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: 12,
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Назва *
                </label>
                <input
                  type="text"
                  placeholder="Наприклад: Яблука"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={styles.filterSelect}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Категорія
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FoodCategory)}
                  className={styles.filterSelect}
                  style={{ width: '100%' }}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {foodCategoryLabels[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Кількість
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="number"
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    className={styles.filterSelect}
                    style={{ flex: 1 }}
                    min={0}
                    step={0.1}
                  />
                  <select
                    value={unit}
                    onChange={(e) => setUnit(e.target.value as FoodUnit)}
                    className={styles.filterSelect}
                    style={{ width: 80 }}
                  >
                    {units.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Термін придатності *
                </label>
                <input
                  type="date"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className={styles.filterSelect}
                  style={{ width: '100%' }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Калорійність (ккал)
                </label>
                <input
                  type="number"
                  value={calories}
                  onChange={(e) => setCalories(Number(e.target.value))}
                  className={styles.filterSelect}
                  style={{ width: '100%' }}
                  min={0}
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Вміст / опис
                </label>
                <textarea
                  placeholder="Склад, виробник, додаткова інформація..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className={styles.filterSelect}
                  style={{ width: '100%', minHeight: 60, resize: 'vertical' }}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <button className={styles.addButton} onClick={handleSubmit}>
                {editingId ? 'Зберегти зміни' : 'Додати'}
              </button>
              <button
                onClick={resetForm}
                style={{
                  padding: '14px 24px',
                  background: 'var(--color-bg)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                  color: 'var(--color-text)',
                  fontWeight: 600,
                }}
              >
                Скасувати
              </button>
            </div>
          </div>
        )}

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>
              Продукти {filterCategory !== 'all' ? `(${foodCategoryLabels[filterCategory]})` : ''}
            </h3>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
              {filtered.length} з {foodItems.length}
            </span>
          </div>
          <div className={styles.transactionList}>
            {filtered.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                {foodItems.length === 0
                  ? 'Склад порожній. Додайте перший продукт!'
                  : 'Нічого не знайдено'}
              </p>
            ) : (
              filtered.map((item) => {
                const isExpired = new Date(item.expiryDate) < new Date();
                const expDate = new Date(item.expiryDate);
                const now = new Date();
                const daysLeft = Math.ceil((expDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                const isSoonExpiring = daysLeft > 0 && daysLeft <= 3;

                return (
                  <div
                    key={item.id}
                    className={styles.transaction}
                    style={{
                      borderLeft: `3px solid ${
                        isExpired
                          ? 'var(--color-danger)'
                          : isSoonExpiring
                          ? 'var(--color-warning)'
                          : 'var(--color-success)'
                      }`,
                    }}
                  >
                    <div className={styles.txIcon}>
                      {item.category === 'fruits'
                        ? '🍎'
                        : item.category === 'vegetables'
                        ? '🥕'
                        : item.category === 'grains'
                        ? '🌾'
                        : item.category === 'dishes'
                        ? '🍲'
                        : item.category === 'dairy'
                        ? '🥛'
                        : item.category === 'meat'
                        ? '🥩'
                        : item.category === 'fish'
                        ? '🐟'
                        : item.category === 'drinks'
                        ? '🥤'
                        : item.category === 'spices'
                        ? '🧂'
                        : item.category === 'sweets'
                        ? '🍰'
                        : '📦'}
                    </div>
                    <div className={styles.txInfo}>
                      <div className={styles.txTitle}>{item.name}</div>
                      <div className={styles.txSubtitle}>
                        {foodCategoryLabels[item.category]}
                        {item.content ? ` | ${item.content}` : ''}
                      </div>
                    </div>
                    <div style={{ textAlign: 'center', minWidth: 80 }}>
                      <div className={styles.txAmount}>
                        {item.quantity} {item.unit}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
                        {item.calories} ккал
                      </div>
                    </div>
                    <div className={styles.txRight}>
                      <div
                        style={{
                          fontSize: '0.8125rem',
                          fontWeight: 500,
                          color: isExpired
                            ? 'var(--color-danger)'
                            : isSoonExpiring
                            ? 'var(--color-warning)'
                            : 'var(--color-text-secondary)',
                        }}
                      >
                        {isExpired
                          ? 'Прострочено!'
                          : isSoonExpiring
                          ? `${daysLeft} дн. залишилось`
                          : `до ${expDate.toLocaleDateString('uk')}`}
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                        <button
                          onClick={() => handleEdit(item)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--color-accent)',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            padding: 0,
                          }}
                        >
                          Змінити
                        </button>
                        <button
                          onClick={() => removeFoodItem(item.id)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--color-danger)',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            padding: 0,
                          }}
                        >
                          Видалити
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}
