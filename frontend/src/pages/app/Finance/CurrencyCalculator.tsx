import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../../components/Header';
import styles from './Finance.module.css';

const CURRENCIES = ['UAH', 'USD', 'EUR', 'GBP', 'PLN', 'CZK', 'CHF', 'JPY'] as const;
type Currency = (typeof CURRENCIES)[number];

const CURRENCY_LABELS: Record<Currency, string> = {
  UAH: 'UAH (₴)',
  USD: 'USD ($)',
  EUR: 'EUR (€)',
  GBP: 'GBP (£)',
  PLN: 'PLN (zł)',
  CZK: 'CZK (Kč)',
  CHF: 'CHF (Fr)',
  JPY: 'JPY (¥)',
};

// Frankfurter API doesn't support UAH, so we use EUR as base and add manual UAH rate
const UAH_PER_EUR = 44.5; // approximate rate, updated from ECB-based sources

interface RatesData {
  rates: Record<string, number>;
  date: string;
}

export default function CurrencyCalculator() {
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [ratesDate, setRatesDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [fromCurrency, setFromCurrency] = useState<Currency>('UAH');
  const [toCurrency, setToCurrency] = useState<Currency>('USD');
  const [amount, setAmount] = useState('1000');
  const [result, setResult] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetch('https://api.frankfurter.app/latest?base=EUR')
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch rates');
        return res.json() as Promise<RatesData>;
      })
      .then((data) => {
        if (cancelled) return;
        // Add EUR itself and UAH to the rates (EUR base = 1)
        const allRates: Record<string, number> = { ...data.rates, EUR: 1, UAH: UAH_PER_EUR };
        setRates(allRates);
        setRatesDate(data.date);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setError('Не вдалося завантажити курси валют');
          setLoading(false);
        }
      });

    return () => { cancelled = true; };
  }, []);

  const convert = useCallback(
    (value: string, from: Currency, to: Currency) => {
      if (!rates) return null;
      const num = parseFloat(value);
      if (isNaN(num) || num <= 0) return null;
      const fromRate = rates[from];
      const toRate = rates[to];
      if (!fromRate || !toRate) return null;
      // Convert: amount in "from" → EUR → "to"
      return (num / fromRate) * toRate;
    },
    [rates],
  );

  useEffect(() => {
    setResult(convert(amount, fromCurrency, toCurrency));
  }, [amount, fromCurrency, toCurrency, convert]);

  const handleAmountChange = (val: string) => {
    // Allow only digits, one dot/comma, max 10 characters
    const cleaned = val.replace(',', '.');
    if (cleaned.length > 10) return;
    if (cleaned === '' || /^\d*\.?\d*$/.test(cleaned)) {
      setAmount(cleaned);
    }
  };

  const handleSwap = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
  };

  const getRate = (from: Currency, to: Currency): string => {
    if (!rates) return '...';
    const fromRate = rates[from];
    const toRate = rates[to];
    if (!fromRate || !toRate) return '—';
    return ((1 / fromRate) * toRate).toFixed(4);
  };

  // Key pairs to show in the rates grid
  const keyPairs: [Currency, Currency][] = [
    ['USD', 'UAH'],
    ['EUR', 'UAH'],
    ['GBP', 'UAH'],
    ['PLN', 'UAH'],
    ['EUR', 'USD'],
    ['USD', 'PLN'],
  ];

  return (
    <>
      <Header
        title="Курси валют"
        showBack
        breadcrumbs={[
          { label: 'Фінанси', path: '/finance' },
          { label: 'Курси валют' },
        ]}
      />
      <div className={styles.page}>
        <div className={styles.tabs}>
          <Link to="/finance" className={styles.tab}>Огляд</Link>
          <Link to="/finance/transactions" className={styles.tab}>Транзакції</Link>
          <Link to="/finance/wallet" className={styles.tab}>Гаманець</Link>
          <Link to="/finance/debts" className={styles.tab}>Борги</Link>
          <Link to="/finance/budget" className={styles.tab}>Бюджет</Link>
          <Link to="/finance/goals" className={styles.tab}>Цілі</Link>
          <Link to="/finance/analytics" className={styles.tab}>Аналітика</Link>
        </div>

        {loading && <div className={styles.loadingText}>Завантаження курсів...</div>}
        {error && <div className={styles.errorText}>{error}</div>}

        {!loading && !error && (
          <div className={styles.currencySection}>
            {/* Current rates */}
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>Актуальні курси</h3>
                <span className={styles.calcHint}>{ratesDate}</span>
              </div>
              <div className={styles.ratesGrid}>
                {keyPairs.map(([from, to]) => (
                  <div key={`${from}-${to}`} className={styles.rateCard}>
                    <div className={styles.ratePair}>{from}/{to}</div>
                    <div className={styles.rateValue}>{getRate(from, to)}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Calculator */}
            <div className={styles.calcCard}>
              <div className={styles.cardHeader}>
                <h3 className={styles.cardTitle}>Калькулятор валют</h3>
              </div>

              <div className={styles.calcRow}>
                <input
                  className={styles.calcInput}
                  type="text"
                  inputMode="decimal"
                  maxLength={10}
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  placeholder="Сума"
                />
                <select
                  className={styles.calcSelect}
                  value={fromCurrency}
                  onChange={(e) => setFromCurrency(e.target.value as Currency)}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>{CURRENCY_LABELS[c]}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'center', margin: '4px 0' }}>
                <button className={styles.calcSwap} onClick={handleSwap} title="Поміняти валюти">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="20" height="20">
                    <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />
                  </svg>
                </button>
              </div>

              <div className={styles.calcRow}>
                <div className={styles.calcInput} style={{ background: 'var(--color-surface)' }}>
                  {result !== null ? result.toFixed(2) : '—'}
                </div>
                <select
                  className={styles.calcSelect}
                  value={toCurrency}
                  onChange={(e) => setToCurrency(e.target.value as Currency)}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>{CURRENCY_LABELS[c]}</option>
                  ))}
                </select>
              </div>

              <div className={styles.calcHint}>
                1 {fromCurrency} = {getRate(fromCurrency, toCurrency)} {toCurrency}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
