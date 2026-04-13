import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import { useHealthStore } from '../../../store/healthStore';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

function calcSleepDuration(bedTime: string, wakeTime: string): string {
  const [bh, bm] = bedTime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  let totalMin = (wh * 60 + wm) - (bh * 60 + bm);
  if (totalMin < 0) totalMin += 24 * 60;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}г ${m}хв`;
}

export default function Health() {
  const { sleepRecords, healthMetrics, activities, medicationIntakes } = useHealthStore();

  const today = new Date().toISOString().split('T')[0];
  const todaySleep = sleepRecords.find((r) => r.date === today);
  const latestWeight = [...healthMetrics]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .find((m) => m.weight);
  const latestHeight = [...healthMetrics]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .find((m) => m.height);

  const bmi = latestWeight?.weight && latestHeight?.height
    ? +(latestWeight.weight / ((latestHeight.height / 100) ** 2)).toFixed(1)
    : null;

  const todaySteps = activities
    .filter((a) => a.date === today)
    .reduce((sum, a) => sum + (a.steps || 0), 0);

  const todayIntakes = medicationIntakes.filter((r) => r.date === today);

  const todayActivities = activities.filter((a) => a.date === today);

  return (
    <>
      <Header title="Здоров'я" />
      <div className={styles.page}>
        <HealthTabs active="overview" />

        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Сон сьогодні</div>
            <div className={styles.statValue}>
              {todaySleep ? calcSleepDuration(todaySleep.bedTime, todaySleep.wakeTime) : '—'}
            </div>
            {todaySleep && <div className={`${styles.statChange} ${styles.positive}`}>Записано</div>}
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Кроки</div>
            <div className={styles.statValue}>{todaySteps > 0 ? todaySteps.toLocaleString('uk') : '—'}</div>
            {todaySteps > 0 && <div className={styles.statChange}>{Math.round((todaySteps / 10000) * 100)}% від цілі</div>}
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Вага</div>
            <div className={styles.statValue}>{latestWeight?.weight ? `${latestWeight.weight} кг` : '—'}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>ІМТ</div>
            <div className={styles.statValue}>{bmi ?? '—'}</div>
            {bmi && (
              <div className={`${styles.statChange} ${bmi >= 18.5 && bmi < 25 ? styles.positive : styles.warning}`}>
                {bmi < 18.5 ? 'Недостатня вага' : bmi < 25 ? 'Норма' : bmi < 30 ? 'Надмірна вага' : 'Ожиріння'}
              </div>
            )}
          </div>
        </div>

        <div className={styles.contentGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Прийом ліків сьогодні</h3>
              <Link to="/health/intake" className={styles.cardAction}>Всі</Link>
            </div>
            {todayIntakes.length === 0 ? (
              <div className={styles.emptyState} style={{ padding: '24px 12px' }}>
                <div className={styles.emptyIcon}>💊</div>
                <div className={styles.emptyText}>Сьогодні немає записів прийому</div>
              </div>
            ) : (
              <div className={styles.listGroup}>
                {todayIntakes.slice(0, 5).map((r) => (
                  <div key={r.id} className={styles.listItem}>
                    <div className={styles.listIcon}>💊</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{r.medicationName}</div>
                      <div className={styles.listSubtitle}>{r.quantity} {r.unit}{r.dosage && `, ${r.dosage}`}</div>
                    </div>
                    <div className={styles.listRight}>
                      <div className={styles.listValue}>{r.time}</div>
                      <div className={`${styles.listDate} ${styles.positive}`}>Прийнято</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <h3 className={styles.cardTitle}>Активність</h3>
              <Link to="/health/sport" className={styles.cardAction}>Деталі</Link>
            </div>
            {todayActivities.length === 0 ? (
              <div className={styles.emptyState} style={{ padding: '24px 12px' }}>
                <div className={styles.emptyIcon}>🏃</div>
                <div className={styles.emptyText}>Сьогодні немає активностей</div>
              </div>
            ) : (
              <div className={styles.listGroup}>
                {todayActivities.slice(0, 5).map((a) => (
                  <div key={a.id} className={styles.listItem}>
                    <div className={styles.listIcon}>🏃</div>
                    <div className={styles.listInfo}>
                      <div className={styles.listTitle}>{a.name}</div>
                      <div className={styles.listSubtitle}>{a.duration} хвилин</div>
                    </div>
                    <div className={styles.listRight}>
                      {a.calories && <div className={styles.listValue}>~{a.calories} ккал</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
