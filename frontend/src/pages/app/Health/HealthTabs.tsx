import { Link } from 'react-router-dom';
import styles from './Health.module.css';

const TABS = [
  { key: 'overview', label: 'Огляд', path: '/health' },
  { key: 'profile', label: 'Медпрофіль', path: '/health/profile' },
  { key: 'medications', label: 'Аптечка', path: '/health/medications' },
  { key: 'intake', label: 'Прийом ліків', path: '/health/intake' },
  { key: 'vaccinations', label: 'Щеплення', path: '/health/vaccinations' },
  { key: 'sleep', label: 'Сон', path: '/health/sleep' },
  { key: 'body', label: 'Моніторинг', path: '/health/body' },
  { key: 'sport', label: 'Активність', path: '/health/sport' },
  { key: 'cycle', label: 'Цикл', path: '/health/cycle' },
  { key: 'content', label: 'Контент', path: '/health/content' },
];

interface HealthTabsProps {
  active: string;
}

export default function HealthTabs({ active }: HealthTabsProps) {
  return (
    <div className={styles.tabs}>
      {TABS.map((tab) => (
        <Link
          key={tab.key}
          to={tab.path}
          className={`${styles.tab} ${active === tab.key ? styles.tabActive : ''}`}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
