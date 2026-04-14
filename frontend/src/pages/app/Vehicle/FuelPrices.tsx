import { useEffect, useState } from 'react';
import Header from '../../../components/Header';
import styles from '../Finance/Finance.module.css';

const REGIONS: { id: number; name: string }[] = [
  { id: 1, name: 'Вінницька' },
  { id: 2, name: 'Волинська' },
  { id: 3, name: 'Дніпропетровська' },
  { id: 4, name: 'Донецька' },
  { id: 5, name: 'Житомирська' },
  { id: 6, name: 'Закарпатська' },
  { id: 7, name: 'Запорізька' },
  { id: 8, name: 'Івано-Франківська' },
  { id: 9, name: 'Київська' },
  { id: 10, name: 'Кіровоградська' },
  { id: 11, name: 'Крим' },
  { id: 12, name: 'Луганська' },
  { id: 13, name: 'Львівська' },
  { id: 14, name: 'Миколаївська' },
  { id: 15, name: 'Одеська' },
  { id: 16, name: 'Полтавська' },
  { id: 17, name: 'Рівненська' },
  { id: 18, name: 'Сумська' },
  { id: 19, name: 'Тернопільська' },
  { id: 20, name: 'Харківська' },
  { id: 21, name: 'Херсонська' },
  { id: 22, name: 'Хмельницька' },
  { id: 23, name: 'Черкаська' },
  { id: 24, name: 'Чернігівська' },
  { id: 25, name: 'Чернівецька' },
];

const FUELS: { id: number; name: string; icon: string }[] = [
  { id: 1, name: 'A-98', icon: '⛽' },
  { id: 2, name: 'A-95+', icon: '⛽' },
  { id: 3, name: 'A-95', icon: '⛽' },
  { id: 4, name: 'A-92', icon: '⛽' },
  { id: 5, name: 'A-80', icon: '⛽' },
  { id: 6, name: 'ДП', icon: '🛢️' },
  { id: 7, name: 'ДП+', icon: '🛢️' },
  { id: 8, name: 'Газ', icon: '🔥' },
];

interface PriceGroup {
  price: number;
  companies: string[];
}

const STORAGE_REGION = 'setuta.fuelPrices.region';
const STORAGE_FUEL = 'setuta.fuelPrices.fuel';

function formatDateForVseazs(iso: string): string {
  // iso: YYYY-MM-DD → DD.MM.YYYY
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parsePricesTable(html: string): PriceGroup[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const result: PriceGroup[] = [];
  const priceTrs = Array.from(doc.querySelectorAll('tr')).filter((tr) =>
    tr.querySelector('td.PriceTablePriceCell'),
  );

  for (const priceTr of priceTrs) {
    const priceCell = priceTr.querySelector('td.PriceTablePriceCell');
    if (!priceCell) continue;
    const priceText = (priceCell.querySelector('h4')?.textContent || '').trim();
    const price = parseFloat(priceText.replace(',', '.'));
    if (isNaN(price)) continue;
    const rowspan = parseInt(priceCell.getAttribute('rowspan') || '1', 10);
    const companiesExpected = Math.max(1, rowspan - 1);

    const companies: string[] = [];

    priceTr.querySelectorAll('.company_title').forEach((ct) => {
      const name = (ct.textContent || '').trim();
      if (name) companies.push(name);
    });

    let current = priceTr.nextElementSibling as HTMLElement | null;
    while (current && companies.length < companiesExpected) {
      if (current.querySelector('td.PriceTablePriceCell')) break;
      const ct = current.querySelector('.company_title');
      if (ct) {
        const name = (ct.textContent || '').trim();
        if (name) companies.push(name);
      }
      current = current.nextElementSibling as HTMLElement | null;
    }

    if (companies.length > 0) {
      result.push({ price, companies });
    }
  }

  return result;
}

export default function FuelPrices() {
  const [regionId, setRegionId] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_REGION);
    return saved ? Number(saved) : 14;
  });
  const [fuelId, setFuelId] = useState<number>(() => {
    const saved = localStorage.getItem(STORAGE_FUEL);
    return saved ? Number(saved) : 3;
  });
  const [dateIso, setDateIso] = useState<string>(todayIso());
  const [groups, setGroups] = useState<PriceGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [nonce, setNonce] = useState(0);

  useEffect(() => { localStorage.setItem(STORAGE_REGION, String(regionId)); }, [regionId]);
  useEffect(() => { localStorage.setItem(STORAGE_FUEL, String(fuelId)); }, [fuelId]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    const body = new URLSearchParams({
      ID_region: String(regionId),
      ID_fuel: String(fuelId),
      ID_brand: '89',
      UserDate: formatDateForVseazs(dateIso),
    });

    fetch('/api/vseazs/inc/get_prices_table.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
      .then((r) => { if (!r.ok) throw new Error('http'); return r.text(); })
      .then((html) => {
        if (cancelled) return;
        if (/access denied/i.test(html.slice(0, 200))) throw new Error('denied');
        const parsed = parsePricesTable(html);
        setGroups(parsed.sort((a, b) => a.price - b.price));
        setUpdatedAt(new Date().toISOString());
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Не вдалося завантажити ціни. Спробуйте оновити.');
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, [regionId, fuelId, dateIso, nonce]);

  const currentRegion = REGIONS.find((r) => r.id === regionId);
  const currentFuel = FUELS.find((f) => f.id === fuelId);

  const allPrices = groups.flatMap((g) => g.companies.map(() => g.price));
  const minPrice = allPrices.length ? Math.min(...allPrices) : null;
  const maxPrice = allPrices.length ? Math.max(...allPrices) : null;

  return (
    <>
      <Header title="Ціни на паливо" showBack />
      <div className={styles.page}>
        <div className={styles.card} style={{ marginBottom: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.9375rem', color: 'var(--color-text-secondary)', marginBottom: 6 }}>
                Дата
              </label>
              <input
                type="date"
                value={dateIso}
                max={todayIso()}
                onChange={(e) => setDateIso(e.target.value)}
                className={styles.filterSelect}
                style={{ width: '100%', fontSize: '1rem' }}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.9375rem', color: 'var(--color-text-secondary)', marginBottom: 6 }}>
                Область
              </label>
              <select
                value={regionId}
                onChange={(e) => setRegionId(Number(e.target.value))}
                className={styles.filterSelect}
                style={{ width: '100%', fontSize: '1rem' }}
              >
                {REGIONS.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
          </div>

          <div style={{ marginTop: 18 }}>
            <label style={{ display: 'block', fontSize: '0.9375rem', color: 'var(--color-text-secondary)', marginBottom: 10 }}>
              Тип палива
            </label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {FUELS.map((f) => {
                const active = f.id === fuelId;
                return (
                  <button
                    key={f.id}
                    onClick={() => setFuelId(f.id)}
                    style={{
                      padding: '12px 20px',
                      borderRadius: 'var(--radius-full)',
                      border: '1px solid var(--color-border)',
                      background: active ? 'var(--color-accent)' : 'var(--color-bg)',
                      color: active ? '#fff' : 'var(--color-text)',
                      fontWeight: active ? 700 : 500,
                      fontSize: '1.0625rem',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <span style={{ fontSize: '1.25rem' }}>{f.icon}</span>
                    {f.name}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            className={styles.addButton}
            onClick={() => setNonce((n) => n + 1)}
            disabled={loading}
            style={{ marginTop: 18, padding: '12px 22px', fontSize: '1rem' }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20"><path d="M21 12a9 9 0 1 1-3-6.7L21 8" /><path d="M21 3v5h-5" /></svg>
            {loading ? 'Оновлення…' : 'Оновити'}
          </button>
        </div>

        <div className={styles.card}>
          <h3 className={styles.cardTitle} style={{ marginBottom: 4, fontSize: '1.375rem' }}>
            <span style={{ fontSize: '1.5rem', marginRight: 8 }}>{currentFuel?.icon}</span>
            {currentFuel?.name} · {currentRegion?.name} область
          </h3>
          <div style={{ fontSize: '0.9375rem', color: 'var(--color-text-secondary)', marginBottom: 16 }}>
            {new Date(dateIso).toLocaleDateString('uk')}
          </div>

          {loading && (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-secondary)' }}>
              Завантаження…
            </div>
          )}

          {!loading && error && (
            <div style={{ padding: 16, color: 'var(--color-danger)' }}>{error}</div>
          )}

          {!loading && !error && groups.length === 0 && (
            <div style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-secondary)' }}>
              Немає цін за обраними фільтрами
            </div>
          )}

          {!loading && !error && groups.map((group, idx) => {
            const isMin = group.price === minPrice;
            const isMax = group.price === maxPrice && minPrice !== maxPrice;
            return (
              <div
                key={`${group.price}-${idx}`}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '170px 1fr auto',
                  alignItems: 'center',
                  gap: 18,
                  padding: '18px 8px',
                  borderBottom: '1px solid var(--color-border)',
                }}
              >
                <div style={{
                  fontSize: '1.875rem', fontWeight: 700, fontVariantNumeric: 'tabular-nums',
                  color: isMin ? 'var(--color-success)' : isMax ? 'var(--color-danger)' : 'var(--color-text)',
                }}>
                  {group.price.toFixed(2)}
                  <span style={{ fontSize: '0.875rem', fontWeight: 400, color: 'var(--color-text-secondary)', marginLeft: 6 }}>
                    ₴/л
                  </span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {group.companies.map((c) => (
                    <span
                      key={c}
                      style={{
                        padding: '8px 16px',
                        background: 'var(--color-accent-light)',
                        color: 'var(--color-text)',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '1rem',
                        fontWeight: 600,
                      }}
                    >
                      {c}
                    </span>
                  ))}
                </div>
                <div>
                  {isMin && (
                    <span style={{
                      padding: '6px 14px', borderRadius: 'var(--radius-full)',
                      fontSize: '0.875rem', fontWeight: 600,
                      background: 'rgba(136,196,144,0.15)', color: 'var(--color-success)',
                      whiteSpace: 'nowrap',
                    }}>
                      Найдешевше
                    </span>
                  )}
                  {isMax && (
                    <span style={{
                      padding: '6px 14px', borderRadius: 'var(--radius-full)',
                      fontSize: '0.875rem', fontWeight: 600,
                      background: 'rgba(232,85,85,0.1)', color: 'var(--color-danger)',
                      whiteSpace: 'nowrap',
                    }}>
                      Найдорожче
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {updatedAt && !loading && !error && (
          <div style={{ marginTop: 14, fontSize: '0.75rem', color: 'var(--color-text-secondary)', textAlign: 'center' }}>
            Джерело:{' '}
            <a href="https://vseazs.com" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--color-accent)' }}>
              vseazs.com
            </a>
            {' · Оновлено: '}{new Date(updatedAt).toLocaleTimeString('uk')}
          </div>
        )}
      </div>
    </>
  );
}
