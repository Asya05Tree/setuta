import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import styles from '../Finance/Finance.module.css';

const rooms = [
  {
    name: 'Кухня',
    icon: '🍳',
    path: '/inventory/kitchen',
    description: 'Прилади, посуд, склад їжі, рецепти',
    color: '#FF9500',
  },
  {
    name: 'Ванна',
    icon: '🚿',
    path: '/inventory/bathroom',
    description: 'Гігієна, макіяж, хімічні засоби',
    color: '#5AC8FA',
  },
  {
    name: 'Балкон',
    icon: '🌿',
    path: '/inventory/balcony',
    description: 'Рослини та догляд',
    color: '#34C759',
  },
  {
    name: 'Спальня',
    icon: '🛏️',
    path: '/inventory/bedroom',
    description: 'Гардероб, спальна білизна',
    color: '#AF52DE',
  },
  {
    name: 'Гардероб',
    icon: '👗',
    path: '/inventory/hallway',
    description: 'Одяг, взуття, аксесуари, образи',
    color: '#E8A0C8',
  },
  {
    name: 'Догляд за гардеробом',
    icon: '🧴',
    path: '/inventory/wardrobe-care',
    description: 'Засоби догляду за одягом та взуттям',
    color: '#C8A0E8',
  },
  {
    name: 'Техніка',
    icon: '🔌',
    path: '/inventory/appliances',
    description: 'Побутова техніка, електроніка, гарантія',
    color: '#007AFF',
  },
  {
    name: 'Інструменти',
    icon: '🔨',
    path: '/inventory/tools',
    description: 'Ручні та електроінструменти',
    color: '#FF6B35',
  },
  {
    name: 'Ремонт',
    icon: '🏗️',
    path: '/inventory/renovation',
    description: 'Матеріали, завдання, витрати',
    color: '#F5A623',
  },
];

export default function Inventory() {
  const { foodItems, recipes, bathroomHygiene, bathroomMakeup, bathroomChemicals, plants, wardrobe, bedding, kitchenAppliances, kitchenCookware, appliances, tools, hallway, wardrobeItems, renovation } = useHomeStore();

  const expiredFood = foodItems.filter((f) => new Date(f.expiryDate) < new Date()).length;

  const roomStats: Record<string, { items: number; alerts: number }> = {
    '/inventory/kitchen': {
      items: foodItems.length + kitchenAppliances.length + kitchenCookware.length + recipes.length,
      alerts: expiredFood,
    },
    '/inventory/bathroom': {
      items: bathroomHygiene.length + bathroomMakeup.length + bathroomChemicals.length,
      alerts: 0,
    },
    '/inventory/balcony': {
      items: plants.length,
      alerts: 0,
    },
    '/inventory/bedroom': {
      items: wardrobe.length + bedding.length,
      alerts: 0,
    },
    '/inventory/hallway': {
      items: wardrobeItems.length + Object.values(hallway).reduce((sum, arr) => sum + arr.length, 0),
      alerts: 0,
    },
    '/inventory/appliances': {
      items: appliances.length,
      alerts: appliances.filter((a) => a.status === 'broken').length,
    },
    '/inventory/tools': {
      items: tools.reduce((sum, t) => sum + t.quantity, 0),
      alerts: tools.filter((t) => t.condition === 'poor').length,
    },
    '/inventory/renovation': {
      items: Object.values(renovation).reduce((sum, arr) => sum + arr.length, 0),
      alerts: 0,
    },
  };

  const totalItems = Object.values(roomStats).reduce((sum, s) => sum + s.items, 0);
  const totalAlerts = Object.values(roomStats).reduce((sum, s) => sum + s.alerts, 0);

  return (
    <>
      <Header title="Дім" />
      <div className={styles.page}>
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього предметів</div>
            <div className={styles.statValue}>{totalItems}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Кімнат</div>
            <div className={styles.statValue}>{rooms.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Продуктів на складі</div>
            <div className={styles.statValue}>{foodItems.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Потребує уваги</div>
            <div className={`${styles.statValue} ${totalAlerts > 0 ? styles.negative : ''}`}>
              {totalAlerts}
            </div>
          </div>
        </div>

        <div className={styles.goalsGrid}>
          {rooms.map((room) => {
            const stats = roomStats[room.path];
            return (
              <Link key={room.path} to={room.path} className={styles.goalCard}>
                <div className={styles.goalHeader}>
                  <span className={styles.goalIcon}>{room.icon}</span>
                  {stats.alerts > 0 && (
                    <span
                      className={styles.goalDeadline}
                      style={{
                        background: 'rgba(232, 85, 85, 0.1)',
                        color: 'var(--color-danger)',
                      }}
                    >
                      {stats.alerts} прострочено
                    </span>
                  )}
                </div>
                <h3 className={styles.goalTitle}>{room.name}</h3>
                <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 12 }}>
                  {room.description}
                </p>
                <div className={styles.goalFooter}>
                  <span>{stats.items} предметів</span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}
