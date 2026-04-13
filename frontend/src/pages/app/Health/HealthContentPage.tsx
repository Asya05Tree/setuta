import { useState } from 'react';
import Header from '../../../components/Header';
import type { ContentCategory, ContentGender, HealthArticle } from '../../../types/health';
import styles from './Health.module.css';
import HealthTabs from './HealthTabs';

const CATEGORY_LABELS: Record<ContentCategory, string> = {
  hygiene: 'Гігієна',
  sexual_health: 'Сексуальне здоров\'я',
  diseases: 'Хвороби',
  nutrition: 'Харчування',
  mental_health: 'Ментальне здоров\'я',
  first_aid: 'Перша допомога',
};

const GENDER_LABELS: Record<ContentGender, string> = {
  all: 'Для всіх',
  male: 'Для чоловіків',
  female: 'Для жінок',
};

// Built-in educational content
const ARTICLES: HealthArticle[] = [
  {
    id: '1', title: 'Основи особистої гігієни', category: 'hygiene', gender: 'all',
    summary: 'Базові правила щоденної гігієни для підтримки здоров\'я та профілактики захворювань.',
    content: 'Щоденна гігієна включає: регулярне миття рук з милом (мінімум 20 секунд), чистка зубів двічі на день, щоденний душ, використання дезодоранту, регулярна зміна білизни та одягу. Не забувайте про гігієну нігтів — підстригайте їх регулярно. Використовуйте індивідуальні рушники та засоби гігієни. Регулярно мийте волосся відповідно до типу шкіри голови.',
    tags: ['гігієна', 'щоденний догляд', 'профілактика'],
  },
  {
    id: '2', title: 'Інтимна гігієна для жінок', category: 'hygiene', gender: 'female',
    summary: 'Правила інтимної гігієни, вибір засобів та профілактика інфекцій.',
    content: 'Використовуйте спеціальні засоби для інтимної гігієни з нейтральним pH (3.8-4.5). Уникайте спринцювання — воно порушує природну мікрофлору. Змінюйте прокладки кожні 3-4 години, тампони — кожні 4-6 годин. Носіть білизну з натуральних тканин. Підмивайтесь спереду назад. Регулярно відвідуйте гінеколога (щонайменше раз на рік).',
    tags: ['інтимна гігієна', 'жіноче здоров\'я', 'профілактика'],
  },
  {
    id: '3', title: 'Чоловіча інтимна гігієна', category: 'hygiene', gender: 'male',
    summary: 'Основи інтимної гігієни для чоловіків, профілактика захворювань.',
    content: 'Щоденне підмивання теплою водою з м\'яким милом або спеціальним засобом. Ретельно промивайте зону під крайньою плоттю. Носіть білизну з натуральних тканин, що дозволяє шкірі дихати. Уникайте надто тісної білизни та одягу. Регулярно перевіряйте стан шкіри та при будь-яких змінах зверніться до уролога. Щорічне обстеження у уролога рекомендоване після 40 років.',
    tags: ['чоловіче здоров\'я', 'гігієна', 'урологія'],
  },
  {
    id: '4', title: 'Безпечний секс: основи контрацепції', category: 'sexual_health', gender: 'all',
    summary: 'Методи контрацепції, профілактика ІПСШ та планування сім\'ї.',
    content: 'Бар\'єрні методи (презервативи) — єдиний метод, що захищає від ІПСШ та небажаної вагітності одночасно. Гормональні контрацептиви (таблетки, пластирі, кільця) — ефективні при правильному використанні, призначаються лікарем. ВМС (внутрішньоматкова спіраль) — довготривалий метод. Регулярно здавайте аналізи на ІПСШ при зміні партнера. Екстрена контрацепція — не метод регулярного використання.',
    tags: ['контрацепція', 'ІПСШ', 'безпечний секс'],
  },
  {
    id: '5', title: 'Поширені інфекційні захворювання', category: 'diseases', gender: 'all',
    summary: 'Симптоми, профілактика та перша допомога при поширених інфекціях.',
    content: 'ГРВІ та грип: симптоми — температура, кашель, нежить, біль у м\'язах. Лікування симптоматичне, постільний режим, рясне пиття. Ангіна: сильний біль у горлі, температура вище 38°C — потрібна консультація лікаря, можуть знадобитися антибіотики. COVID-19: вакцинація — найефективніший метод профілактики. При симптомах — тест, ізоляція, консультація лікаря. Кишкові інфекції: миття рук, термічна обробка їжі, чиста вода — основа профілактики.',
    tags: ['інфекції', 'профілактика', 'лікування'],
  },
  {
    id: '6', title: 'Здорове харчування', category: 'nutrition', gender: 'all',
    summary: 'Принципи збалансованого харчування та корисні звички.',
    content: 'Збалансований раціон включає: 50% вуглеводів (складних), 30% жирів (переважно ненасичених), 20% білків. Вживайте щонайменше 5 порцій овочів та фруктів на день. Пийте достатньо води (1.5-2 літри). Обмежте цукор, сіль та трансжири. Їжте регулярно, не пропускайте сніданок. Готуйте вдома — так ви контролюєте якість та кількість інгредієнтів.',
    tags: ['харчування', 'дієта', 'здоровий спосіб життя'],
  },
  {
    id: '7', title: 'Ментальне здоров\'я та стрес', category: 'mental_health', gender: 'all',
    summary: 'Як розпізнати стрес, тривожність та депресію. Коли звертатися до спеціаліста.',
    content: 'Ознаки стресу: порушення сну, дратівливість, втома, зниження апетиту або переїдання, труднощі з концентрацією. Методи боротьби: фізична активність, медитація, дихальні вправи, спілкування з близькими, хобі. Якщо симптоми тривають понад 2 тижні — зверніться до психолога або психотерапевта. Депресія — це хвороба, а не слабкість. Не соромтесь просити допомогу.',
    tags: ['ментальне здоров\'я', 'стрес', 'депресія', 'психологія'],
  },
  {
    id: '8', title: 'Перша допомога: базові навички', category: 'first_aid', gender: 'all',
    summary: 'Основні навички першої допомоги, які повинен знати кожен.',
    content: 'При кровотечі: натисніть на рану чистою тканиною, підніміть кінцівку вище рівня серця. При опіку: охолодіть прохолодною водою 10-20 хвилин, не використовуйте масло чи зубну пасту. При переломі: зафіксуйте кінцівку, не намагайтеся вправити. При втраті свідомості: покладіть на бік, перевірте дихання, викличте швидку (103). СЛР: 30 натискань на грудну клітку, 2 вдихи. AED — автоматичний зовнішній дефібрилятор.',
    tags: ['перша допомога', 'СЛР', 'невідкладні стани'],
  },
  {
    id: '9', title: 'Менструальний цикл та здоров\'я', category: 'sexual_health', gender: 'female',
    summary: 'Розуміння менструального циклу, норми та відхилення.',
    content: 'Нормальний цикл: 21-35 днів, тривалість менструації 3-7 днів. Фази циклу: менструальна, фолікулярна, овуляторна, лютеїнова. Овуляція зазвичай на 14-й день 28-денного циклу. Ведення календаря допомагає виявити порушення. Зверніться до гінеколога якщо: цикл менше 21 або більше 35 днів, сильний біль, надмірна кровотеча, кровотечі між менструаціями.',
    tags: ['менструація', 'жіноче здоров\'я', 'гінекологія'],
  },
  {
    id: '10', title: 'Чоловіче репродуктивне здоров\'я', category: 'sexual_health', gender: 'male',
    summary: 'Профілактика захворювань та підтримка чоловічого здоров\'я.',
    content: 'Регулярне самообстеження яєчок — важливий метод раннього виявлення новоутворень. Уникайте перегріву паху (гарячі ванни, сауни) — це впливає на якість сперми. Фізична активність та здорове харчування підтримують рівень тестостерону. Після 40 років — щорічний огляд у уролога, включаючи перевірку простати. Еректильна дисфункція може бути ознакою серцево-судинних захворювань.',
    tags: ['чоловіче здоров\'я', 'урологія', 'профілактика'],
  },
];

export default function HealthContentPage() {
  const [categoryFilter, setCategoryFilter] = useState<ContentCategory | 'all'>('all');
  const [genderFilter, setGenderFilter] = useState<ContentGender | 'all'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = ARTICLES.filter((a) => {
    if (categoryFilter !== 'all' && a.category !== categoryFilter) return false;
    if (genderFilter !== 'all' && a.gender !== genderFilter && a.gender !== 'all') return false;
    return true;
  });

  return (
    <>
      <Header title="Контент" breadcrumbs={[{ label: "Здоров'я", to: '/health' }, { label: 'Контент' }]} />
      <div className={styles.page}>
        <HealthTabs active="content" />

        <div className={styles.filterBar}>
          <button className={`${styles.filterChip} ${genderFilter === 'all' ? styles.filterChipActive : ''}`}
            onClick={() => setGenderFilter('all')}>Все</button>
          <button className={`${styles.filterChip} ${genderFilter === 'female' ? styles.filterChipActive : ''}`}
            onClick={() => setGenderFilter('female')}>Для жінок</button>
          <button className={`${styles.filterChip} ${genderFilter === 'male' ? styles.filterChipActive : ''}`}
            onClick={() => setGenderFilter('male')}>Для чоловіків</button>
        </div>

        <div className={styles.filterBar}>
          <button className={`${styles.filterChip} ${categoryFilter === 'all' ? styles.filterChipActive : ''}`}
            onClick={() => setCategoryFilter('all')}>Всі теми</button>
          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
            <button key={k}
              className={`${styles.filterChip} ${categoryFilter === k ? styles.filterChipActive : ''}`}
              onClick={() => setCategoryFilter(k as ContentCategory)}>
              {v}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className={styles.card}>
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>📚</div>
              <div className={styles.emptyTitle}>Немає статей</div>
              <div className={styles.emptyText}>Спробуйте змінити фільтри</div>
            </div>
          </div>
        ) : (
          <div className={styles.articleGrid}>
            {filtered.map((article) => (
              <div
                key={article.id}
                className={styles.articleCard}
                onClick={() => setExpandedId(expandedId === article.id ? null : article.id)}
              >
                <div className={styles.articleCategory}>
                  {CATEGORY_LABELS[article.category]} | {GENDER_LABELS[article.gender]}
                </div>
                <div className={styles.articleTitle}>{article.title}</div>
                <div className={styles.articleSummary}>{article.summary}</div>
                <div className={styles.articleTags}>
                  {article.tags.map((tag) => (
                    <span key={tag} className={`${styles.tag} ${styles.tagNeutral}`}>#{tag}</span>
                  ))}
                </div>
                {expandedId === article.id && (
                  <div className={styles.articleExpanded}>{article.content}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
