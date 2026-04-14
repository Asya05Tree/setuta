import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHomeStore } from '../../../store/homeStore';
import styles from '../Finance/Finance.module.css';

const subRooms = [
  {
    name: 'Гардероб',
    icon: '👗',
    path: '/inventory/hallway',
    description: 'Одяг, взуття, аксесуари, образи',
    color: '#E8A0C8',
    key: 'wardrobe' as const,
  },
  {
    name: 'Догляд за одягом',
    icon: '🧴',
    path: '/inventory/wardrobe-care',
    description: 'Засоби догляду за одягом та взуттям',
    color: '#C8A0E8',
    key: 'care' as const,
  },
];

export default function LivingRoom() {
  const { wardrobeItems, hallway } = useHomeStore();

  const stats: Record<string, number> = {
    wardrobe:
      wardrobeItems.filter((i) => i.category !== 'care').length +
      Object.values(hallway).reduce((sum, arr) => sum + arr.length, 0),
    care: wardrobeItems.filter((i) => i.category === 'care').length,
  };

  return (
    <>
      <Header
        title="Вітальня"
        breadcrumbs={[
          { label: 'Головна', path: '/home' },
          { label: 'Дім', path: '/inventory' },
          { label: 'Вітальня' },
        ]}
      />
      <div className={styles.page}>
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Підкатегорій</div>
            <div className={styles.statValue}>{subRooms.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього предметів</div>
            <div className={styles.statValue}>{stats.wardrobe + stats.care}</div>
          </div>
        </div>

        <div className={styles.goalsGrid}>
          {subRooms.map((room) => (
            <Link key={room.path} to={room.path} className={styles.goalCard}>
              <div className={styles.goalHeader}>
                <span className={styles.goalIcon}>{room.icon}</span>
              </div>
              <h3 className={styles.goalTitle}>{room.name}</h3>
              <p style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 12 }}>
                {room.description}
              </p>
              <div className={styles.goalFooter}>
                <span>{stats[room.key]} предметів</span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </>
  );
}
