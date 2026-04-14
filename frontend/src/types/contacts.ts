export type ContactCategory =
  | 'family'
  | 'friends'
  | 'work'
  | 'study'
  | 'neighbors'
  | 'services'
  | 'medical'
  | 'other';

export const contactCategoryLabels: Record<ContactCategory, string> = {
  family: 'Родина',
  friends: 'Друзі',
  work: 'Робота',
  study: 'Навчання',
  neighbors: 'Сусіди',
  services: 'Послуги',
  medical: 'Медицина',
  other: 'Інше',
};

export interface PhoneNumber {
  number: string;
}

export type UkrainianOperator =
  | 'Kyivstar'
  | 'Vodafone'
  | 'lifecell'
  | 'Інший';

export const ukrainianPrefixes: Record<string, UkrainianOperator> = {
  '067': 'Kyivstar',
  '068': 'Kyivstar',
  '096': 'Kyivstar',
  '097': 'Kyivstar',
  '098': 'Kyivstar',
  '050': 'Vodafone',
  '066': 'Vodafone',
  '095': 'Vodafone',
  '099': 'Vodafone',
  '063': 'lifecell',
  '073': 'lifecell',
  '093': 'lifecell',
};

export function detectOperator(phone: string): UkrainianOperator | null {
  const digits = phone.replace(/\D/g, '');
  let prefix = '';
  if (digits.startsWith('380') && digits.length >= 5) {
    prefix = digits.substring(2, 5);
  } else if (digits.startsWith('0') && digits.length >= 3) {
    prefix = digits.substring(0, 3);
  } else {
    return null;
  }
  return ukrainianPrefixes[prefix] || 'Інший';
}

export function isUkrainianNumber(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.startsWith('380') || (digits.startsWith('0') && digits.length <= 10);
}

export function detectCountry(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('380') || (digits.startsWith('0') && !digits.startsWith('00'))) return 'Україна';
  if (digits.startsWith('48')) return 'Польща';
  if (digits.startsWith('49')) return 'Німеччина';
  if (digits.startsWith('1')) return 'США/Канада';
  if (digits.startsWith('44')) return 'Великобританія';
  if (digits.startsWith('33')) return 'Франція';
  if (digits.startsWith('39')) return 'Італія';
  if (digits.startsWith('34')) return 'Іспанія';
  if (digits.startsWith('420')) return 'Чехія';
  if (digits.startsWith('421')) return 'Словаччина';
  if (digits.startsWith('40')) return 'Румунія';
  if (digits.startsWith('36')) return 'Угорщина';
  if (digits.startsWith('370')) return 'Литва';
  if (digits.startsWith('371')) return 'Латвія';
  if (digits.startsWith('372')) return 'Естонія';
  if (digits.startsWith('7')) return 'Інше (+7)';
  return 'Інше';
}

// Country phone rules: { code prefix, max digits (including code), format function }
interface CountryPhoneRule {
  maxDigits: number;
  format: (d: string) => string;
}

const countryRules: [string, string, CountryPhoneRule][] = [
  ['380', 'Україна', { maxDigits: 12, format: (d) => `${d.slice(0,3)} ${d.slice(3,5)} ${d.slice(5,8)} ${d.slice(8)}` }],
  ['48', 'Польща', { maxDigits: 11, format: (d) => `${d.slice(0,2)} ${d.slice(2,5)} ${d.slice(5,8)} ${d.slice(8)}` }],
  ['49', 'Німеччина', { maxDigits: 13, format: (d) => `${d.slice(0,2)} ${d.slice(2,5)} ${d.slice(5)}` }],
  ['44', 'UK', { maxDigits: 12, format: (d) => `${d.slice(0,2)} ${d.slice(2,6)} ${d.slice(6)}` }],
  ['33', 'Франція', { maxDigits: 11, format: (d) => `${d.slice(0,2)} ${d.slice(2,3)} ${d.slice(3,5)} ${d.slice(5,7)} ${d.slice(7)}` }],
  ['39', 'Італія', { maxDigits: 12, format: (d) => `${d.slice(0,2)} ${d.slice(2,5)} ${d.slice(5)}` }],
  ['34', 'Іспанія', { maxDigits: 11, format: (d) => `${d.slice(0,2)} ${d.slice(2,5)} ${d.slice(5,8)} ${d.slice(8)}` }],
  ['420', 'Чехія', { maxDigits: 12, format: (d) => `${d.slice(0,3)} ${d.slice(3,6)} ${d.slice(6,9)} ${d.slice(9)}` }],
  ['421', 'Словаччина', { maxDigits: 12, format: (d) => `${d.slice(0,3)} ${d.slice(3,6)} ${d.slice(6)}` }],
  ['40', 'Румунія', { maxDigits: 11, format: (d) => `${d.slice(0,2)} ${d.slice(2,5)} ${d.slice(5)}` }],
  ['36', 'Угорщина', { maxDigits: 11, format: (d) => `${d.slice(0,2)} ${d.slice(2,4)} ${d.slice(4,7)} ${d.slice(7)}` }],
  ['370', 'Литва', { maxDigits: 11, format: (d) => `${d.slice(0,3)} ${d.slice(3,5)} ${d.slice(5,8)} ${d.slice(8)}` }],
  ['371', 'Латвія', { maxDigits: 11, format: (d) => `${d.slice(0,3)} ${d.slice(3,5)} ${d.slice(5)}` }],
  ['372', 'Естонія', { maxDigits: 11, format: (d) => `${d.slice(0,3)} ${d.slice(3,6)} ${d.slice(6)}` }],
  ['1', 'США/Канада', { maxDigits: 11, format: (d) => `${d.slice(0,1)} ${d.slice(1,4)} ${d.slice(4,7)} ${d.slice(7)}` }],
];

export function getPhoneRule(digits: string): { country: string; rule: CountryPhoneRule } | null {
  for (const [prefix, country, rule] of countryRules) {
    if (digits.startsWith(prefix)) return { country, rule };
  }
  return null;
}

export function getMaxPhoneDigits(digits: string): number {
  const r = getPhoneRule(digits);
  return r ? r.rule.maxDigits : 15;
}

export function formatPhoneDisplay(digits: string): string {
  if (!digits) return '';
  const r = getPhoneRule(digits);
  if (r && digits.length >= 4) return '+' + r.rule.format(digits).trim();
  return '+' + digits;
}

// Birthday: day + month required, year optional.
export interface Birthday {
  day: number; // 1..31
  month: number; // 1..12
  year?: number; // optional
}

export interface Contact {
  id: string;
  lastName: string;
  firstName: string;
  patronymic: string;
  matronymic: string;
  email: string;
  nickname: string;
  telegram: string;
  phones: PhoneNumber[];
  category: ContactCategory;
  notes: string;
  allergies: string;
  diseases: string;
  likes: string;
  dislikes: string;
  photo: string;
  birthday?: Birthday;
  createdAt: string;
}

export function formatBirthday(b?: Birthday): string {
  if (!b) return '';
  const months = [
    'січня', 'лютого', 'березня', 'квітня', 'травня', 'червня',
    'липня', 'серпня', 'вересня', 'жовтня', 'листопада', 'грудня',
  ];
  const m = months[b.month - 1] || '';
  return b.year ? `${b.day} ${m} ${b.year}` : `${b.day} ${m}`;
}

// Field length limits used across the contacts UI.
export const CONTACT_LIMITS = {
  name: 50,
  nickname: 30,
  email: 100,
  telegram: 100,
  category: 30,
  freeText: 200,
  notes: 500,
} as const;

// Minimal vCard (vcf) parser: extracts FN / N / TEL / EMAIL / BDAY / ORG / NOTE / NICKNAME.
export interface ParsedVCard {
  lastName: string;
  firstName: string;
  patronymic: string;
  nickname: string;
  email: string;
  phones: string[];
  notes: string;
  birthday?: Birthday;
}

export function parseVCF(text: string): ParsedVCard[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
  const cards: ParsedVCard[] = [];
  const blocks = normalized.split(/BEGIN:VCARD/i).slice(1);
  for (const block of blocks) {
    const body = block.split(/END:VCARD/i)[0];
    const lines = body.split('\n').map((l) => l.trim()).filter(Boolean);
    const card: ParsedVCard = {
      lastName: '', firstName: '', patronymic: '',
      nickname: '', email: '', phones: [], notes: '',
    };
    for (const line of lines) {
      const colon = line.indexOf(':');
      if (colon < 0) continue;
      const rawKey = line.slice(0, colon).toUpperCase();
      const value = line.slice(colon + 1);
      const key = rawKey.split(';')[0];
      if (key === 'FN' && !card.firstName) {
        const parts = value.split(/\s+/);
        card.lastName ||= parts[0] || '';
        card.firstName ||= parts[1] || parts[0] || '';
        card.patronymic ||= parts[2] || '';
      } else if (key === 'N') {
        const parts = value.split(';');
        card.lastName = parts[0] || card.lastName;
        card.firstName = parts[1] || card.firstName;
        card.patronymic = parts[2] || card.patronymic;
      } else if (key === 'NICKNAME') {
        card.nickname = value;
      } else if (key === 'TEL') {
        const digits = value.replace(/\D/g, '');
        if (digits) card.phones.push(digits);
      } else if (key === 'EMAIL') {
        card.email = value;
      } else if (key === 'NOTE') {
        card.notes = value;
      } else if (key === 'BDAY') {
        // Accept YYYY-MM-DD, YYYYMMDD, --MM-DD, --MMDD.
        const m1 = value.match(/^(\d{4})-?(\d{2})-?(\d{2})$/);
        const m2 = value.match(/^--(\d{2})-?(\d{2})$/);
        if (m1) card.birthday = { year: Number(m1[1]), month: Number(m1[2]), day: Number(m1[3]) };
        else if (m2) card.birthday = { month: Number(m2[1]), day: Number(m2[2]) };
      }
    }
    if (card.firstName || card.lastName || card.phones.length) cards.push(card);
  }
  return cards;
}
