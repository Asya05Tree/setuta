import { useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import type { Recipe, RecipeIngredient } from '../../../types/home';
import styles from '../Finance/Finance.module.css';

export default function RecipeBook() {
  const { recipes, addRecipe, updateRecipe, removeRecipe, foodItems } = useHomeStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [filterAvailability, setFilterAvailability] = useState<'all' | 'available' | 'unavailable'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [cookingTime, setCookingTime] = useState('');
  const [servings, setServings] = useState(2);
  const [ingredients, setIngredients] = useState<RecipeIngredient[]>([
    { name: '', quantity: 0, unit: '' },
  ]);

  const resetForm = () => {
    setName('');
    setDescription('');
    setImageUrl('');
    setVideoUrl('');
    setCookingTime('');
    setServings(2);
    setIngredients([{ name: '', quantity: 0, unit: '' }]);
    setEditingId(null);
    setShowForm(false);
  };

  const checkIngredientAvailable = (ing: RecipeIngredient): boolean => {
    return foodItems.some(
      (f) => f.name.toLowerCase().includes(ing.name.toLowerCase()) && new Date(f.expiryDate) >= new Date()
    );
  };

  const isRecipeAvailable = (recipe: Recipe): boolean => {
    return recipe.ingredients.length > 0 && recipe.ingredients.every(checkIngredientAvailable);
  };

  const handleEdit = (recipe: Recipe) => {
    setName(recipe.name);
    setDescription(recipe.description);
    setImageUrl(recipe.imageUrl);
    setVideoUrl(recipe.videoUrl);
    setCookingTime(recipe.cookingTime);
    setServings(recipe.servings);
    setIngredients(
      recipe.ingredients.length > 0
        ? recipe.ingredients
        : [{ name: '', quantity: 0, unit: '' }]
    );
    setEditingId(recipe.id);
    setShowForm(true);
  };

  const handleSubmit = () => {
    if (!name.trim()) return;
    const validIngredients = ingredients.filter((i) => i.name.trim());

    if (editingId) {
      updateRecipe(editingId, {
        name: name.trim(),
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        videoUrl: videoUrl.trim(),
        cookingTime: cookingTime.trim(),
        servings,
        ingredients: validIngredients,
      });
    } else {
      const recipe: Recipe = {
        id: crypto.randomUUID(),
        name: name.trim(),
        description: description.trim(),
        imageUrl: imageUrl.trim(),
        videoUrl: videoUrl.trim(),
        cookingTime: cookingTime.trim(),
        servings,
        ingredients: validIngredients,
        createdAt: new Date().toISOString(),
      };
      addRecipe(recipe);
    }
    resetForm();
  };

  const addIngredientRow = () => {
    setIngredients([...ingredients, { name: '', quantity: 0, unit: '' }]);
  };

  const updateIngredient = (index: number, field: keyof RecipeIngredient, value: string | number) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [field]: value };
    setIngredients(updated);
  };

  const removeIngredient = (index: number) => {
    if (ingredients.length <= 1) return;
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const filtered = recipes
    .filter((r) => r.name.toLowerCase().includes(searchQuery.toLowerCase()))
    .filter((r) => {
      if (filterAvailability === 'available') return isRecipeAvailable(r);
      if (filterAvailability === 'unavailable') return !isRecipeAvailable(r);
      return true;
    });

  const availableCount = recipes.filter(isRecipeAvailable).length;

  return (
    <>
      <Header title="Книга рецептів" />
      <div className={styles.page}>
        <div style={{ marginBottom: 16 }}>
          <Link to="/inventory/kitchen" style={{ color: 'var(--color-accent)', fontSize: '0.875rem' }}>
            &larr; Кухня
          </Link>
        </div>

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього рецептів</div>
            <div className={styles.statValue}>{recipes.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Можна приготувати</div>
            <div className={`${styles.statValue} ${styles.positive}`}>{availableCount}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Бракує інгредієнтів</div>
            <div className={`${styles.statValue} ${recipes.length - availableCount > 0 ? styles.negative : ''}`}>
              {recipes.length - availableCount}
            </div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Продуктів на складі</div>
            <div className={styles.statValue}>{foodItems.length}</div>
          </div>
        </div>

        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="Пошук рецепту..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.filterSelect}
            style={{ flex: 1, minWidth: 200 }}
          />
          <select
            value={filterAvailability}
            onChange={(e) => setFilterAvailability(e.target.value as 'all' | 'available' | 'unavailable')}
            className={styles.filterSelect}
          >
            <option value="all">Всі рецепти</option>
            <option value="available">Можна приготувати</option>
            <option value="unavailable">Бракує інгредієнтів</option>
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
          {showForm ? 'Скасувати' : 'Додати рецепт'}
        </button>

        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати рецепт' : 'Новий рецепт'}
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                    Назва рецепту *
                  </label>
                  <input
                    type="text"
                    placeholder="Наприклад: Борщ"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={styles.filterSelect}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                    Час приготування
                  </label>
                  <input
                    type="text"
                    placeholder="Наприклад: 1 год 30 хв"
                    value={cookingTime}
                    onChange={(e) => setCookingTime(e.target.value)}
                    className={styles.filterSelect}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                    Порцій
                  </label>
                  <input
                    type="number"
                    value={servings}
                    onChange={(e) => setServings(Number(e.target.value))}
                    className={styles.filterSelect}
                    style={{ width: '100%' }}
                    min={1}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                    Посилання на фото
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    className={styles.filterSelect}
                    style={{ width: '100%' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                    Посилання на відео
                  </label>
                  <input
                    type="url"
                    placeholder="https://youtube.com/..."
                    value={videoUrl}
                    onChange={(e) => setVideoUrl(e.target.value)}
                    className={styles.filterSelect}
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Інгредієнти
                </label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {ingredients.map((ing, index) => (
                    <div key={index} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <input
                        type="text"
                        placeholder="Назва"
                        value={ing.name}
                        onChange={(e) => updateIngredient(index, 'name', e.target.value)}
                        className={styles.filterSelect}
                        style={{ flex: 2 }}
                      />
                      <input
                        type="number"
                        placeholder="К-сть"
                        value={ing.quantity || ''}
                        onChange={(e) => updateIngredient(index, 'quantity', Number(e.target.value))}
                        className={styles.filterSelect}
                        style={{ width: 80 }}
                        min={0}
                        step={0.1}
                      />
                      <input
                        type="text"
                        placeholder="Од."
                        value={ing.unit}
                        onChange={(e) => updateIngredient(index, 'unit', e.target.value)}
                        className={styles.filterSelect}
                        style={{ width: 80 }}
                      />
                      <button
                        onClick={() => removeIngredient(index)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--color-danger)',
                          cursor: 'pointer',
                          fontSize: '1.25rem',
                          padding: '0 4px',
                        }}
                        title="Видалити"
                      >
                        &times;
                      </button>
                    </div>
                  ))}
                  <button
                    onClick={addIngredientRow}
                    style={{
                      background: 'none',
                      border: '1px dashed var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '8px 16px',
                      color: 'var(--color-accent)',
                      cursor: 'pointer',
                      fontSize: '0.875rem',
                    }}
                  >
                    + Додати інгредієнт
                  </button>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4 }}>
                  Як готувати
                </label>
                <textarea
                  placeholder="Опишіть кроки приготування..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className={styles.filterSelect}
                  style={{ width: '100%', minHeight: 120, resize: 'vertical' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <button className={styles.addButton} onClick={handleSubmit}>
                {editingId ? 'Зберегти зміни' : 'Додати рецепт'}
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

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filtered.length === 0 ? (
            <div className={styles.card}>
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                {recipes.length === 0
                  ? 'Книга рецептів порожня. Додайте перший рецепт!'
                  : 'Нічого не знайдено'}
              </p>
            </div>
          ) : (
            filtered.map((recipe) => {
              const available = isRecipeAvailable(recipe);
              const isExpanded = expandedId === recipe.id;

              return (
                <div
                  key={recipe.id}
                  className={styles.card}
                  style={{
                    borderLeft: `4px solid ${available ? 'var(--color-success)' : 'var(--color-danger)'}`,
                  }}
                >
                  <div
                    style={{ cursor: 'pointer' }}
                    onClick={() => setExpandedId(isExpanded ? null : recipe.id)}
                  >
                    <div className={styles.cardHeader}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <span
                          style={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            background: available ? 'var(--color-success)' : 'var(--color-danger)',
                            flexShrink: 0,
                          }}
                        />
                        <h3 className={styles.cardTitle}>{recipe.name}</h3>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        {recipe.cookingTime && (
                          <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>
                            {recipe.cookingTime}
                          </span>
                        )}
                        <span
                          style={{
                            fontSize: '0.75rem',
                            padding: '4px 10px',
                            borderRadius: 'var(--radius-full)',
                            background: available ? 'rgba(52, 199, 89, 0.1)' : 'rgba(232, 85, 85, 0.1)',
                            color: available ? 'var(--color-success)' : 'var(--color-danger)',
                            fontWeight: 500,
                          }}
                        >
                          {available ? 'Можна готувати' : 'Бракує продуктів'}
                        </span>
                        <span style={{ color: 'var(--color-text-secondary)', fontSize: '1.25rem' }}>
                          {isExpanded ? '\u25B2' : '\u25BC'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div style={{ marginTop: 16 }}>
                      {recipe.imageUrl && (
                        <div style={{ marginBottom: 16 }}>
                          <img
                            src={recipe.imageUrl}
                            alt={recipe.name}
                            style={{
                              width: '100%',
                              maxHeight: 300,
                              objectFit: 'cover',
                              borderRadius: 'var(--radius-md)',
                            }}
                          />
                        </div>
                      )}

                      {recipe.videoUrl && (
                        <div style={{ marginBottom: 16 }}>
                          <a
                            href={recipe.videoUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                              color: 'var(--color-accent)',
                              fontSize: '0.875rem',
                            }}
                          >
                            &#9654; Дивитись відео
                          </a>
                        </div>
                      )}

                      <div style={{ marginBottom: 16 }}>
                        <h4
                          style={{
                            fontSize: '0.9375rem',
                            fontWeight: 600,
                            marginBottom: 8,
                          }}
                        >
                          Інгредієнти ({recipe.servings} порц.)
                        </h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          {recipe.ingredients.map((ing, index) => {
                            const hasIt = checkIngredientAvailable(ing);
                            return (
                              <div
                                key={index}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  padding: '6px 12px',
                                  background: 'var(--color-bg)',
                                  borderRadius: 'var(--radius-md)',
                                }}
                              >
                                <span
                                  style={{
                                    width: 8,
                                    height: 8,
                                    borderRadius: '50%',
                                    background: hasIt ? 'var(--color-success)' : 'var(--color-danger)',
                                    flexShrink: 0,
                                  }}
                                />
                                <span style={{ flex: 1, fontSize: '0.875rem' }}>
                                  {ing.name}
                                </span>
                                <span
                                  style={{
                                    fontSize: '0.8125rem',
                                    color: 'var(--color-text-secondary)',
                                  }}
                                >
                                  {ing.quantity} {ing.unit}
                                </span>
                                <span
                                  style={{
                                    fontSize: '0.75rem',
                                    color: hasIt ? 'var(--color-success)' : 'var(--color-danger)',
                                  }}
                                >
                                  {hasIt ? 'є' : 'немає'}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {recipe.description && (
                        <div style={{ marginBottom: 16 }}>
                          <h4
                            style={{
                              fontSize: '0.9375rem',
                              fontWeight: 600,
                              marginBottom: 8,
                            }}
                          >
                            Як готувати
                          </h4>
                          <div
                            style={{
                              fontSize: '0.875rem',
                              lineHeight: 1.6,
                              color: 'var(--color-text-secondary)',
                              whiteSpace: 'pre-wrap',
                              padding: 16,
                              background: 'var(--color-bg)',
                              borderRadius: 'var(--radius-md)',
                            }}
                          >
                            {recipe.description}
                          </div>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => handleEdit(recipe)}
                          style={{
                            padding: '8px 16px',
                            background: 'var(--color-accent)',
                            color: 'white',
                            border: 'none',
                            borderRadius: 'var(--radius-md)',
                            cursor: 'pointer',
                            fontSize: '0.8125rem',
                            fontWeight: 500,
                          }}
                        >
                          Редагувати
                        </button>
                        <button
                          onClick={() => removeRecipe(recipe.id)}
                          style={{
                            padding: '8px 16px',
                            background: 'rgba(232, 85, 85, 0.1)',
                            color: 'var(--color-danger)',
                            border: 'none',
                            borderRadius: 'var(--radius-md)',
                            cursor: 'pointer',
                            fontSize: '0.8125rem',
                            fontWeight: 500,
                          }}
                        >
                          Видалити
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
