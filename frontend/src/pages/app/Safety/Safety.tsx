import { useState, useEffect, useCallback } from 'react';
import Header from '../../../components/Header';
import { useSafetyStore } from '../../../store/safetyStore';
import type { ChannelMessage, SafetyCategory } from '../../../types/safety';
import styles from './Safety.module.css';

const API_BASE = 'http://localhost:5253/api';

const CATEGORIES: { key: SafetyCategory; label: string }[] = [
  { key: 'alert', label: 'Тривога' },
  { key: 'news', label: 'Новини' },
  { key: 'energy', label: 'Енергетика' },
];

const COUNTRY_LABELS: Record<string, string> = {
  UA: 'Україна',
  FR: 'Франція',
};

const emergencyServices = [
  { name: 'Поліція', number: '102', icon: '👮' },
  { name: 'Швидка допомога', number: '103', icon: '🚑' },
  { name: 'Пожежна служба', number: '101', icon: '🚒' },
  { name: 'Газова служба', number: '104', icon: '⚡' },
];

function formatTime(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'щойно';
  if (diffMin < 60) return `${diffMin} хв тому`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH} год тому`;
  return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function getTelegramLink(username: string, messageId: number) {
  return `https://t.me/${username}/${messageId}`;
}

export default function Safety() {
  const {
    selectedCountry, selectedRegion, selectedCategory,
    setCountry, setRegion, setCategory,
  } = useSafetyStore();

  const [messages, setMessages] = useState<ChannelMessage[]>([]);
  const [regions, setRegions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMessages = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      params.set('category', selectedCategory);
      params.set('country', selectedCountry);
      params.set('limit', '50');
      if (selectedRegion && selectedRegion !== 'Все') {
        params.set('region', selectedRegion);
      }

      const res = await fetch(`${API_BASE}/safety/messages?${params}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setMessages(data);
      setError('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Помилка завантаження');
    } finally {
      setLoading(false);
    }
  }, [selectedRegion, selectedCategory, selectedCountry]);

  const loadRegions = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/safety/regions?country=${selectedCountry}`);
      if (!res.ok) return;
      const data = await res.json();
      setRegions(data);
    } catch {
      // offline
    }
  }, [selectedCountry]);

  useEffect(() => {
    setLoading(true);
    loadMessages();
    const interval = setInterval(loadMessages, 30000);
    return () => clearInterval(interval);
  }, [loadMessages]);

  useEffect(() => {
    loadRegions();
  }, [loadRegions]);

  const latestAlert = messages[0];
  const quickRegions = ['Все', ...regions.filter(r => r !== 'Все')];

  return (
    <>
      <Header title="Безпека та тривоги" />
      <div className={styles.page}>
        {/* Alert Banner */}
        <div className={styles.alertBanner}>
          <div className={styles.alertHeader}>
            <span className={styles.alertFlag}>🇺🇦</span>
            <span className={styles.alertTitle}>БЕЗПЕКА</span>
            <span className={styles.alertStatus}>
              {latestAlert ? formatTime(latestAlert.date) : 'Немає даних'}
            </span>
          </div>
          {latestAlert && (
            <div className={styles.alertContent}>
              <p className={styles.alertMessage}>{latestAlert.text.slice(0, 200)}</p>
              <span className={styles.alertTime}>
                {latestAlert.channel.title}
                {latestAlert.channel.username && (
                  <> &middot;{' '}
                    <a
                      href={getTelegramLink(latestAlert.channel.username, latestAlert.telegramMessageId)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.telegramLink}
                    >
                      @{latestAlert.channel.username}
                    </a>
                  </>
                )}
              </span>
            </div>
          )}
        </div>

        {/* Alerts map */}
        {selectedCountry === 'UA' && selectedCategory === 'alert' && (
          <div className={styles.mapSection}>
            <div className={styles.mapHeader}>
              <h3>Мапа тривог</h3>
              <a href="https://alerts.in.ua" target="_blank" rel="noopener noreferrer" className={styles.mapLink}>
                alerts.in.ua
              </a>
            </div>
            <div className={styles.mapContainer}>
              <iframe
                src="https://alerts.in.ua/lite"
                title="Мапа повітряних тривог України"
                className={styles.mapIframe}
              />
            </div>
          </div>
        )}

        {/* Country selector */}
        <div className={styles.regionBar}>
          <span className={styles.regionLabel}>Країна:</span>
          <div className={styles.regionChips}>
            {Object.entries(COUNTRY_LABELS).map(([code, label]) => (
              <button
                key={code}
                className={`${styles.chip} ${selectedCountry === code ? styles.chipActive : ''}`}
                onClick={() => setCountry(code)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Region selector */}
        {quickRegions.length > 1 && (
          <div className={styles.regionBar}>
            <span className={styles.regionLabel}>Регіон:</span>
            <div className={styles.regionChips}>
              {quickRegions.map(r => (
                <button
                  key={r}
                  className={`${styles.chip} ${selectedRegion === r ? styles.chipActive : ''}`}
                  onClick={() => setRegion(r)}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Category tabs */}
        <div className={styles.tabs}>
          {CATEGORIES.map(cat => (
            <button
              key={cat.key}
              className={`${styles.tab} ${selectedCategory === cat.key ? styles.tabActive : ''}`}
              onClick={() => setCategory(cat.key)}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Messages feed */}
        <div className={styles.feed}>
          {loading ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyTitle}>Завантаження...</div>
            </div>
          ) : error ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>⚠️</div>
              <div className={styles.emptyTitle}>Не вдалося завантажити</div>
              <div className={styles.emptyText}>
                Переконайтесь, що бекенд запущено (dotnet run).
                <br />
                <span className={styles.errorDetail}>{error}</span>
              </div>
            </div>
          ) : messages.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📡</div>
              <div className={styles.emptyTitle}>Немає повідомлень</div>
              <div className={styles.emptyText}>
                Сервер ще не зібрав повідомлень для цього фільтру.
                Повідомлення з&apos;являться автоматично.
              </div>
            </div>
          ) : (
            messages.map(msg => (
              <a
                key={msg.id}
                href={getTelegramLink(msg.channel.username, msg.telegramMessageId)}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.messageCard}
              >
                <div className={styles.messageHeader}>
                  <span className={styles.messageChannel}>{msg.channel.title}</span>
                  <span className={styles.messageTime}>{formatTime(msg.date)}</span>
                </div>
                <p className={styles.messageText}>{msg.text}</p>
                <div className={styles.messageFooter}>
                  <span className={styles.messageRegion}>{msg.channel.region}</span>
                  <span className={styles.messageTg}>@{msg.channel.username}</span>
                </div>
              </a>
            ))
          )}
        </div>

        {/* Emergency services */}
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Екстрені служби</h2>
          <div className={styles.servicesGrid}>
            {emergencyServices.map((service, index) => (
              <a key={index} href={`tel:${service.number}`} className={styles.serviceCard}>
                <span className={styles.serviceIcon}>{service.icon}</span>
                <span className={styles.serviceName}>{service.name}</span>
                <span className={styles.serviceNumber}>{service.number}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
