import { Link } from 'react-router-dom';
import styles from './Landing.module.css';

const features = [
  {
    icon: '💰',
    title: 'Фінанси',
    description: 'Контроль витрат, бюджетування, фінансові цілі та аналітика'
  },
  {
    icon: '❤️',
    title: "Здоров'я",
    description: 'Медичний профіль, ліки, щеплення, сон та спорт'
  },
  {
    icon: '🏠',
    title: 'Дім та інвентар',
    description: 'Облік речей, техніки, гардеробу та рослин'
  },
  {
    icon: '🍳',
    title: 'Кухня',
    description: 'Рецепти, планування харчування та списки покупок'
  },
  {
    icon: '📅',
    title: 'Календар',
    description: 'Задачі, проєкти та нагадування в одному місці'
  },
  {
    icon: '👥',
    title: 'Контакти',
    description: "Зберігайте важливу інформацію про близьких"
  },
  {
    icon: '🎨',
    title: 'Хобі',
    description: 'Відстежуйте прогрес та витрати на захоплення'
  },
  {
    icon: '📚',
    title: 'Медіатека',
    description: 'Фільми, серіали, книги та музика з оцінками'
  },
  {
    icon: '📝',
    title: 'Нотатки',
    description: 'Текстові нотатки, дошки для малювання та голосові записи'
  },
  {
    icon: '🎓',
    title: 'Навчання',
    description: 'Розклад занять, дедлайни та сесія'
  },
  {
    icon: '🐾',
    title: 'Тварини',
    description: 'Догляд за домашніми улюбленцями'
  },
  {
    icon: '🛡️',
    title: 'Безпека',
    description: 'Екстрені служби та сповіщення про тривоги'
  }
];

export default function Landing() {
  return (
    <div className={styles.landing}>
      <header className={styles.header}>
        <div className={styles.container}>
          <div className={styles.logo}>
            <span className={styles.logoIcon}>S</span>
            <span className={styles.logoText}>Setuta</span>
          </div>
          <nav className={styles.nav}>
            <Link to="/login" className={styles.navLink}>Увійти</Link>
            <Link to="/register" className={styles.registerBtn}>Реєстрація</Link>
          </nav>
        </div>
      </header>

      <main>
        <section className={styles.hero}>
          <div className={styles.container}>
            <h1 className={styles.heroTitle}>
              Ваш персональний<br />
              <span className={styles.accent}>цифровий асистент</span>
            </h1>
            <p className={styles.heroSubtitle}>
              Setuta — це єдина точка входу для управління фінансами, здоров'ям,
              домом, задачами та всіма аспектами вашого життя
            </p>
            <div className={styles.heroActions}>
              <Link to="/register" className={styles.primaryBtn}>
                Почати безкоштовно
              </Link>
              <Link to="/login" className={styles.secondaryBtn}>
                Вже є акаунт?
              </Link>
            </div>
          </div>
        </section>

        <section className={styles.features}>
          <div className={styles.container}>
            <h2 className={styles.sectionTitle}>Все в одному місці</h2>
            <p className={styles.sectionSubtitle}>
              Об'єднайте всі сфери життя в єдиній екосистемі
            </p>
            <div className={styles.featuresGrid}>
              {features.map((feature, index) => (
                <div key={index} className={styles.featureCard}>
                  <div className={styles.featureIcon}>{feature.icon}</div>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDescription}>{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={styles.cta}>
          <div className={styles.container}>
            <h2 className={styles.ctaTitle}>Готові почати?</h2>
            <p className={styles.ctaSubtitle}>
              Створіть акаунт безкоштовно та почніть організовувати своє життя
            </p>
            <Link to="/register" className={styles.primaryBtn}>
              Створити акаунт
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.container}>
          <div className={styles.footerContent}>
            <div className={styles.footerLogo}>
              <span className={styles.logoIcon}>S</span>
              <span className={styles.logoText}>Setuta</span>
            </div>
            <p className={styles.footerText}>
              © 2024 Setuta. Всі права захищено.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
