import { useState, useMemo, useRef } from 'react';
import Header from '../../../components/Header';
import { useContactsStore } from '../../../store/contactsStore';
import type { Contact, ContactCategory, PhoneNumber, Birthday } from '../../../types/contacts';
import {
  contactCategoryLabels,
  detectOperator,
  isUkrainianNumber,
  detectCountry,
  getMaxPhoneDigits,
  formatPhoneDisplay,
  formatBirthday,
  parseVCF,
  CONTACT_LIMITS,
} from '../../../types/contacts';
import styles from '../Finance/Finance.module.css';

const categories: ContactCategory[] = [
  'family', 'friends', 'work', 'study', 'neighbors', 'services', 'medical', 'other',
];

type SortMode = 'nickname' | 'fullName' | 'operator' | 'country' | 'category' | 'social';

const sortLabels: Record<SortMode, string> = {
  nickname: 'За нікнеймом (А-Я)',
  fullName: 'За ПІБ (А-Я)',
  operator: 'За оператором',
  country: 'За країною',
  category: 'За категорією',
  social: 'За наявністю соц. мережі',
};

export default function Contacts() {
  const { contacts, addContact, updateContact, removeContact } = useContactsStore();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('nickname');
  const [filterValue, setFilterValue] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  // Form state
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [patronymic, setPatronymic] = useState('');
  const [matronymic, setMatronymic] = useState('');
  const [email, setEmail] = useState('');
  const [nickname, setNickname] = useState('');
  const [telegram, setTelegram] = useState('');
  const [phones, setPhones] = useState<PhoneNumber[]>([{ number: '' }]);
  const [category, setCategory] = useState<ContactCategory>('friends');
  const [notes, setNotes] = useState('');
  const [allergies, setAllergies] = useState('');
  const [diseases, setDiseases] = useState('');
  const [likes, setLikes] = useState('');
  const [dislikes, setDislikes] = useState('');
  const [photo, setPhoto] = useState('');
  const [bdayDay, setBdayDay] = useState('');
  const [bdayMonth, setBdayMonth] = useState('');
  const [bdayYear, setBdayYear] = useState('');
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [showImportMenu, setShowImportMenu] = useState(false);
  const [importMessage, setImportMessage] = useState<{ kind: 'ok' | 'warn'; text: string } | null>(null);
  const photoRef = useRef<HTMLInputElement>(null);
  const vcfRef = useRef<HTMLInputElement>(null);
  const screenshotRef = useRef<HTMLInputElement>(null);

  const NOTES_MAX = CONTACT_LIMITS.notes;

  const allPhoneNumbers = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of contacts) {
      for (const p of c.phones) {
        const normalized = p.number.replace(/\D/g, '');
        if (normalized) map.set(normalized, c.nickname || c.firstName);
      }
    }
    return map;
  }, [contacts]);

  const resetForm = () => {
    setLastName(''); setFirstName(''); setPatronymic(''); setMatronymic('');
    setEmail(''); setNickname(''); setTelegram('');
    setPhones([{ number: '' }]); setCategory('friends');
    setNotes(''); setAllergies(''); setDiseases('');
    setLikes(''); setDislikes(''); setPhoto('');
    setBdayDay(''); setBdayMonth(''); setBdayYear('');
    setFormErrors([]); setEditingId(null); setShowForm(false);
  };

  const handleEdit = (contact: Contact) => {
    setLastName(contact.lastName); setFirstName(contact.firstName);
    setPatronymic(contact.patronymic); setMatronymic(contact.matronymic);
    setEmail(contact.email); setNickname(contact.nickname);
    setTelegram(contact.telegram);
    setPhones(contact.phones.length > 0 ? contact.phones : [{ number: '' }]);
    setCategory(contact.category);
    setNotes(contact.notes || ''); setAllergies(contact.allergies || '');
    setDiseases(contact.diseases || ''); setLikes(contact.likes || '');
    setDislikes(contact.dislikes || ''); setPhoto(contact.photo || '');
    setBdayDay(contact.birthday ? String(contact.birthday.day) : '');
    setBdayMonth(contact.birthday ? String(contact.birthday.month) : '');
    setBdayYear(contact.birthday?.year ? String(contact.birthday.year) : '');
    setEditingId(contact.id); setFormErrors([]); setShowForm(true);
  };

  const handlePhoneInput = (index: number, raw: string) => {
    // Strip everything except digits
    const digits = raw.replace(/\D/g, '');
    const maxLen = getMaxPhoneDigits(digits);
    const clamped = digits.slice(0, maxLen);
    setPhones(phones.map((p, i) => (i === index ? { number: clamped } : p)));
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(file);
  };

  const copyPhone = (digits: string) => {
    navigator.clipboard.writeText('+' + digits);
    setCopiedPhone(digits);
    setTimeout(() => setCopiedPhone(null), 1500);
  };

  const validate = (): string[] => {
    const errors: string[] = [];
    if (!lastName.trim()) errors.push("Прізвище є обов'язковим");
    if (!firstName.trim()) errors.push("Ім'я є обов'язковим");
    if (!nickname.trim()) {
      errors.push("Нікнейм є обов'язковим");
    } else {
      const dup = contacts.find(
        (c) => c.nickname.toLowerCase() === nickname.trim().toLowerCase() && c.id !== editingId
      );
      if (dup) errors.push(`Нікнейм "${nickname.trim()}" вже існує`);
    }
    if (firstName.trim()) {
      const fullNameKey = `${lastName.trim().toLowerCase()}|${firstName.trim().toLowerCase()}`;
      const fullDuplicate = contacts.find((c) => {
        if (c.id === editingId) return false;
        const key = `${c.lastName.trim().toLowerCase()}|${c.firstName.trim().toLowerCase()}`;
        const fullPib = `${lastName.trim()}|${firstName.trim()}|${patronymic.trim()}|${matronymic.trim()}`.toLowerCase();
        const cPib = `${c.lastName.trim()}|${c.firstName.trim()}|${c.patronymic.trim()}|${c.matronymic.trim()}`.toLowerCase();
        if (fullPib === cPib) return true;
        if (lastName.trim() && c.lastName.trim() && key === fullNameKey) return true;
        return false;
      });
      if (fullDuplicate) errors.push('Контакт з таким ПІБ вже існує');
    }
    // Birthday: if any of day/month is set, both are required.
    if (bdayDay || bdayMonth) {
      const d = Number(bdayDay), m = Number(bdayMonth);
      if (!Number.isInteger(d) || d < 1 || d > 31) errors.push('День народження: вкажіть коректний день (1–31)');
      if (!Number.isInteger(m) || m < 1 || m > 12) errors.push('Місяць народження: вкажіть коректний місяць (1–12)');
    }
    if (bdayYear) {
      const y = Number(bdayYear), cur = new Date().getFullYear();
      if (!Number.isInteger(y) || y < 1900 || y > cur) errors.push(`Рік народження: 1900–${cur}`);
    }
    const validPhones = phones.filter((p) => p.number.trim());
    if (validPhones.length > 5) errors.push('Максимум 5 номерів');
    const phoneDigitsSet = new Set<string>();
    for (const p of validPhones) {
      const digits = p.number.replace(/\D/g, '');
      if (!digits) continue;
      if (phoneDigitsSet.has(digits)) { errors.push(`Номер дублюється`); break; }
      phoneDigitsSet.add(digits);
      const existingOwner = allPhoneNumbers.get(digits);
      if (existingOwner) {
        const editingContact = editingId ? contacts.find((c) => c.id === editingId) : null;
        const belongsToEditing = editingContact?.phones.some(
          (ep) => ep.number.replace(/\D/g, '') === digits
        );
        if (!belongsToEditing) errors.push(`Номер вже належить "${existingOwner}"`);
      }
    }
    return errors;
  };

  const handleSubmit = () => {
    const errors = validate();
    if (errors.length > 0) { setFormErrors(errors); return; }
    const validPhones = phones.filter((p) => p.number.trim());
    let birthday: Birthday | undefined;
    if (bdayDay && bdayMonth) {
      birthday = { day: Number(bdayDay), month: Number(bdayMonth) };
      if (bdayYear) birthday.year = Number(bdayYear);
    }
    const data = {
      lastName: lastName.trim(), firstName: firstName.trim(),
      patronymic: patronymic.trim(), matronymic: matronymic.trim(),
      email: email.trim(), nickname: nickname.trim(),
      telegram: telegram.trim(), phones: validPhones, category,
      notes: notes.trim().slice(0, NOTES_MAX), allergies: allergies.trim(),
      diseases: diseases.trim(), likes: likes.trim(), dislikes: dislikes.trim(),
      photo,
      birthday,
    };
    if (editingId) {
      updateContact(editingId, data);
    } else {
      addContact({ id: crypto.randomUUID(), ...data, createdAt: new Date().toISOString() });
    }
    resetForm();
  };

  const addPhoneField = () => { if (phones.length < 5) setPhones([...phones, { number: '' }]); };
  const removePhoneField = (i: number) => setPhones(phones.filter((_, idx) => idx !== i));

  const handleVcfImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseVCF(text);
      if (parsed.length === 0) {
        setImportMessage({ kind: 'warn', text: 'У файлі не знайдено контактів' });
        return;
      }
      const existingNicks = new Set(contacts.map((c) => c.nickname.toLowerCase()));
      const existingPhones = new Set<string>();
      for (const c of contacts) for (const p of c.phones) {
        const d = p.number.replace(/\D/g, ''); if (d) existingPhones.add(d);
      }
      let imported = 0, skipped = 0;
      for (const p of parsed) {
        const dup = p.phones.some((ph) => existingPhones.has(ph));
        if (dup) { skipped++; continue; }
        let nick = (p.nickname || p.firstName || p.lastName || 'contact').toLowerCase().replace(/\s+/g, '_').slice(0, CONTACT_LIMITS.nickname);
        let finalNick = nick, i = 2;
        while (existingNicks.has(finalNick)) { finalNick = `${nick}${i++}`; }
        existingNicks.add(finalNick);
        addContact({
          id: crypto.randomUUID(),
          lastName: (p.lastName || '').slice(0, CONTACT_LIMITS.name),
          firstName: (p.firstName || 'Без імені').slice(0, CONTACT_LIMITS.name),
          patronymic: (p.patronymic || '').slice(0, CONTACT_LIMITS.name),
          matronymic: '',
          email: (p.email || '').slice(0, CONTACT_LIMITS.email),
          nickname: finalNick,
          telegram: '',
          phones: p.phones.map((n) => ({ number: n })),
          category: 'other',
          notes: (p.notes || '').slice(0, CONTACT_LIMITS.notes),
          allergies: '', diseases: '', likes: '', dislikes: '',
          photo: '',
          birthday: p.birthday,
          createdAt: new Date().toISOString(),
        });
        for (const ph of p.phones) existingPhones.add(ph);
        imported++;
      }
      setImportMessage({
        kind: 'ok',
        text: `Імпортовано: ${imported}${skipped ? `, пропущено (дублі): ${skipped}` : ''}`,
      });
    } catch {
      setImportMessage({ kind: 'warn', text: 'Не вдалося прочитати файл' });
    } finally {
      if (vcfRef.current) vcfRef.current.value = '';
      setShowImportMenu(false);
    }
  };

  const handleScreenshotImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Browser-side OCR is not available; acknowledge and guide the user.
    const file = e.target.files?.[0];
    if (!file) return;
    setImportMessage({
      kind: 'warn',
      text: 'Розпізнавання зі скриншоту ще в розробці. Будь ласка, додайте контакт вручну або імпортуйте .vcf.',
    });
    if (screenshotRef.current) screenshotRef.current.value = '';
    setShowImportMenu(false);
  };

  const getFullName = (c: Contact) =>
    [c.lastName, c.firstName, c.patronymic, c.matronymic].filter(Boolean).join(' ');

  const getMainOperator = (c: Contact): string => {
    for (const p of c.phones) {
      if (isUkrainianNumber(p.number)) {
        const op = detectOperator(p.number);
        if (op && op !== 'Інший') return op;
      }
    }
    return 'Немає';
  };

  const getMainCountry = (c: Contact): string => {
    if (c.phones.length === 0 || !c.phones[0].number.trim()) return 'Немає';
    return detectCountry(c.phones[0].number);
  };

  const hasSocial = (c: Contact): boolean => !!(c.telegram);

  const filterOptions = useMemo((): { value: string; label: string }[] | null => {
    if (sortMode === 'nickname' || sortMode === 'fullName') return null;
    if (sortMode === 'category') {
      return [...new Set(contacts.map((c) => c.category))].map((cat) => ({
        value: cat, label: contactCategoryLabels[cat],
      }));
    }
    if (sortMode === 'operator') return [...new Set(contacts.map(getMainOperator))].map((op) => ({ value: op, label: op }));
    if (sortMode === 'country') return [...new Set(contacts.map(getMainCountry))].map((c) => ({ value: c, label: c }));
    if (sortMode === 'social') return [{ value: 'yes', label: 'Є' }, { value: 'no', label: 'Немає' }];
    return null;
  }, [sortMode, contacts]);

  const handleSortChange = (mode: SortMode) => { setSortMode(mode); setFilterValue('all'); };

  const filtered = useMemo(() => {
    let result = contacts.filter((c) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return getFullName(c).toLowerCase().includes(q) || c.nickname.toLowerCase().includes(q) ||
        c.phones.some((p) => p.number.includes(q)) || (c.email && c.email.toLowerCase().includes(q));
    });
    if (filterValue !== 'all') {
      result = result.filter((c) => {
        if (sortMode === 'category') return c.category === filterValue;
        if (sortMode === 'operator') return getMainOperator(c) === filterValue;
        if (sortMode === 'country') return getMainCountry(c) === filterValue;
        if (sortMode === 'social') return filterValue === 'yes' ? hasSocial(c) : !hasSocial(c);
        return true;
      });
    }
    result.sort((a, b) => {
      switch (sortMode) {
        case 'nickname': return a.nickname.localeCompare(b.nickname, 'uk');
        case 'fullName': return getFullName(a).localeCompare(getFullName(b), 'uk');
        case 'operator': return getMainOperator(a).localeCompare(getMainOperator(b), 'uk');
        case 'country': return getMainCountry(a).localeCompare(getMainCountry(b), 'uk');
        case 'category': return contactCategoryLabels[a.category].localeCompare(contactCategoryLabels[b.category], 'uk');
        case 'social': { const d = (hasSocial(a)?0:1)-(hasSocial(b)?0:1); return d || a.nickname.localeCompare(b.nickname,'uk'); }
        default: return 0;
      }
    });
    return result;
  }, [contacts, filterValue, searchQuery, sortMode]);

  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '0.8125rem', color: 'var(--color-text-secondary)', marginBottom: 4,
  };

  const filterLabel = useMemo(() => {
    if (filterValue === 'all') return '';
    if (sortMode === 'category') return contactCategoryLabels[filterValue as ContactCategory] || filterValue;
    return filterValue;
  }, [filterValue, sortMode]);

  return (
    <>
      <Header
        title="Контакти"
        breadcrumbs={[
          { label: 'Головна', path: '/home' },
          { label: 'Контакти' },
        ]}
      />
      <div className={styles.page}>
        {/* Stats */}
        <div className={styles.statsRow}>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Всього</div>
            <div className={styles.statValue}>{contacts.length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Категорій</div>
            <div className={styles.statValue}>{new Set(contacts.map((c) => c.category)).size}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>З телефоном</div>
            <div className={styles.statValue}>{contacts.filter((c) => c.phones.some((p) => p.number.trim())).length}</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statLabel}>Номерів</div>
            <div className={styles.statValue}>{contacts.reduce((s, c) => s + c.phones.filter((p) => p.number.trim()).length, 0)}</div>
          </div>
        </div>

        {/* Filters */}
        <div className={styles.filterBar}>
          <input type="text" placeholder="Пошук..." value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)} className={styles.filterSelect} style={{ flex: 1, minWidth: 160 }} />
          <select value={sortMode} onChange={(e) => handleSortChange(e.target.value as SortMode)} className={styles.filterSelect}>
            {(Object.keys(sortLabels) as SortMode[]).map((m) => <option key={m} value={m}>{sortLabels[m]}</option>)}
          </select>
          {filterOptions && (
            <select value={filterValue} onChange={(e) => setFilterValue(e.target.value)} className={styles.filterSelect}>
              <option value="all">Всі</option>
              {filterOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          )}
        </div>

        {/* Add + Import buttons */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 20, alignItems: 'center', position: 'relative' }}>
          <button className={styles.addButton} onClick={() => { resetForm(); setShowForm(!showForm); }}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 5v14M5 12h14" /></svg>
            {showForm ? 'Скасувати' : 'Додати контакт'}
          </button>

          <div style={{ position: 'relative' }}>
            <button
              onClick={() => setShowImportMenu((v) => !v)}
              style={{
                padding: '14px 20px', background: 'var(--color-surface)',
                border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)',
                cursor: 'pointer', color: 'var(--color-text)', fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: 8,
              }}
            >
              📥 Імпорт існуючих
            </button>
            {showImportMenu && (
              <div style={{
                position: 'absolute', top: 'calc(100% + 4px)', left: 0, zIndex: 20,
                background: 'var(--color-surface)', border: '1px solid var(--color-border)',
                borderRadius: 'var(--radius-md)', minWidth: 220, boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
                padding: 6, display: 'flex', flexDirection: 'column', gap: 2,
              }}>
                <button
                  onClick={() => vcfRef.current?.click()}
                  style={{ textAlign: 'left', padding: '10px 12px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text)', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem' }}
                >
                  📇 З файлу .vcf
                </button>
                <button
                  onClick={() => screenshotRef.current?.click()}
                  style={{ textAlign: 'left', padding: '10px 12px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text)', borderRadius: 'var(--radius-sm)', fontSize: '0.875rem' }}
                >
                  🖼️ Зі скриншоту
                </button>
              </div>
            )}
            <input ref={vcfRef} type="file" accept=".vcf,text/vcard" onChange={handleVcfImport} style={{ display: 'none' }} />
            <input ref={screenshotRef} type="file" accept="image/*" onChange={handleScreenshotImport} style={{ display: 'none' }} />
          </div>

          {importMessage && (
            <div style={{
              padding: '10px 14px', borderRadius: 'var(--radius-md)',
              background: importMessage.kind === 'ok' ? 'rgba(52,199,89,0.1)' : 'rgba(232,85,85,0.1)',
              border: `1px solid ${importMessage.kind === 'ok' ? 'var(--color-success)' : 'var(--color-danger)'}`,
              color: importMessage.kind === 'ok' ? 'var(--color-success)' : 'var(--color-danger)',
              fontSize: '0.875rem', display: 'flex', gap: 8, alignItems: 'center',
            }}>
              {importMessage.text}
              <button onClick={() => setImportMessage(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', fontWeight: 700 }}>×</button>
            </div>
          )}
        </div>

        {/* Form */}
        {showForm && (
          <div className={styles.card} style={{ marginBottom: 20 }}>
            <h3 className={styles.cardTitle} style={{ marginBottom: 16 }}>
              {editingId ? 'Редагувати контакт' : 'Новий контакт'}
            </h3>

            {formErrors.length > 0 && (
              <div style={{ background: 'rgba(232,85,85,0.1)', border: '1px solid var(--color-danger)', borderRadius: 'var(--radius-md)', padding: 12, marginBottom: 16 }}>
                {formErrors.map((err, i) => <div key={i} style={{ color: 'var(--color-danger)', fontSize: '0.875rem' }}>{err}</div>)}
              </div>
            )}

            {/* Photo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
              <div onClick={() => photoRef.current?.click()} style={{
                width: 64, height: 64, borderRadius: 'var(--radius-full)', cursor: 'pointer',
                background: photo ? `url(${photo}) center/cover` : 'var(--color-accent-light)',
                border: '2px dashed var(--color-border)', display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: 'var(--color-accent)', fontSize: '1.5rem', flexShrink: 0,
              }}>
                {!photo && '+'}
              </div>
              <div>
                <span style={{ fontSize: '0.8125rem', color: 'var(--color-text-secondary)' }}>Фото контакту</span>
                <input ref={photoRef} type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
                {photo && <button onClick={() => setPhoto('')} style={{ display: 'block', background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.75rem', padding: 0, marginTop: 2 }}>Видалити</button>}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
              <div><label style={labelStyle}>Прізвище *</label><input type="text" maxLength={CONTACT_LIMITS.name} placeholder="Шевченко" value={lastName} onChange={(e) => setLastName(e.target.value.slice(0, CONTACT_LIMITS.name))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>Ім'я *</label><input type="text" maxLength={CONTACT_LIMITS.name} placeholder="Олексій" value={firstName} onChange={(e) => setFirstName(e.target.value.slice(0, CONTACT_LIMITS.name))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>По-батькові</label><input type="text" maxLength={CONTACT_LIMITS.name} placeholder="Іванович" value={patronymic} onChange={(e) => setPatronymic(e.target.value.slice(0, CONTACT_LIMITS.name))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>По матері</label><input type="text" maxLength={CONTACT_LIMITS.name} placeholder="(необов'язково)" value={matronymic} onChange={(e) => setMatronymic(e.target.value.slice(0, CONTACT_LIMITS.name))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>Нікнейм *</label><input type="text" maxLength={CONTACT_LIMITS.nickname} placeholder="oleksiy_shev" value={nickname} onChange={(e) => setNickname(e.target.value.slice(0, CONTACT_LIMITS.nickname))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>Пошта</label><input type="email" maxLength={CONTACT_LIMITS.email} placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value.slice(0, CONTACT_LIMITS.email))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>Telegram</label><input type="text" maxLength={CONTACT_LIMITS.telegram} placeholder="https://t.me/username" value={telegram} onChange={(e) => setTelegram(e.target.value.slice(0, CONTACT_LIMITS.telegram))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>Категорія *</label><select value={category} onChange={(e) => setCategory(e.target.value as ContactCategory)} className={styles.filterSelect} style={{ width: '100%' }}>{categories.map((cat) => <option key={cat} value={cat}>{contactCategoryLabels[cat]}</option>)}</select></div>
              <div>
                <label style={labelStyle}>День народження (день / місяць / рік — рік за бажанням)</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input type="number" min={1} max={31} placeholder="ДД" value={bdayDay} onChange={(e) => setBdayDay(e.target.value.replace(/\D/g, '').slice(0, 2))} className={styles.filterSelect} style={{ width: 70 }} />
                  <select value={bdayMonth} onChange={(e) => setBdayMonth(e.target.value)} className={styles.filterSelect} style={{ flex: 1 }}>
                    <option value="">Місяць</option>
                    {['Січень','Лютий','Березень','Квітень','Травень','Червень','Липень','Серпень','Вересень','Жовтень','Листопад','Грудень'].map((m, i) => (
                      <option key={i} value={i + 1}>{m}</option>
                    ))}
                  </select>
                  <input type="number" min={1900} max={new Date().getFullYear()} placeholder="Рік" value={bdayYear} onChange={(e) => setBdayYear(e.target.value.replace(/\D/g, '').slice(0, 4))} className={styles.filterSelect} style={{ width: 90 }} />
                </div>
              </div>
            </div>

            {/* Phones — compact, horizontal */}
            <div style={{ marginTop: 16 }}>
              <label style={{ ...labelStyle, marginBottom: 8 }}>Телефони (до 5)</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {phones.map((phone, index) => {
                  const digits = phone.number;
                  const op = digits && isUkrainianNumber(digits) ? detectOperator(digits) : null;
                  const country = digits.length >= 2 ? detectCountry(digits) : '';
                  return (
                    <div key={index} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <span style={{
                          padding: '6px 0 6px 10px', background: 'var(--color-surface)',
                          border: '1px solid var(--color-border)', borderRight: 'none',
                          borderRadius: 'var(--radius-sm) 0 0 var(--radius-sm)',
                          fontSize: '0.8125rem', color: 'var(--color-text)', lineHeight: '1.4',
                        }}>+</span>
                        <input
                          type="text" inputMode="numeric"
                          placeholder="380671234567"
                          value={digits}
                          onChange={(e) => handlePhoneInput(index, e.target.value)}
                          className={styles.filterSelect}
                          style={{ width: 140, padding: '6px 10px', fontSize: '0.8125rem', borderRadius: '0 var(--radius-sm) var(--radius-sm) 0', borderLeft: 'none' }}
                        />
                      </div>
                      {(op || country) && (
                        <span style={{ fontSize: '0.6875rem', color: 'var(--color-accent)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {op && op !== 'Інший' ? op : country}
                        </span>
                      )}
                      {phones.length > 1 && (
                        <button onClick={() => removePhoneField(index)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '1rem', padding: '0 2px' }}>x</button>
                      )}
                    </div>
                  );
                })}
                {phones.length < 5 && (
                  <button onClick={addPhoneField} style={{ background: 'none', border: '1px dashed var(--color-border)', borderRadius: 'var(--radius-sm)', padding: '6px 12px', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.8125rem' }}>+</button>
                )}
              </div>
            </div>

            {/* Extra fields */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, marginTop: 16 }}>
              <div><label style={labelStyle}>Алергії</label><input type="text" maxLength={CONTACT_LIMITS.freeText} placeholder="пилок, горіхи" value={allergies} onChange={(e) => setAllergies(e.target.value.slice(0, CONTACT_LIMITS.freeText))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>Хвороби</label><input type="text" maxLength={CONTACT_LIMITS.freeText} placeholder="астма" value={diseases} onChange={(e) => setDiseases(e.target.value.slice(0, CONTACT_LIMITS.freeText))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>Полюбляє</label><input type="text" maxLength={CONTACT_LIMITS.freeText} placeholder="каву, книги" value={likes} onChange={(e) => setLikes(e.target.value.slice(0, CONTACT_LIMITS.freeText))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
              <div><label style={labelStyle}>Не полюбляє</label><input type="text" maxLength={CONTACT_LIMITS.freeText} placeholder="гучну музику" value={dislikes} onChange={(e) => setDislikes(e.target.value.slice(0, CONTACT_LIMITS.freeText))} className={styles.filterSelect} style={{ width: '100%' }} /></div>
            </div>

            <div style={{ marginTop: 16 }}>
              <label style={{ ...labelStyle, marginBottom: 4 }}>Замітки ({notes.length}/{NOTES_MAX})</label>
              <textarea placeholder="Додаткова інформація..." value={notes} onChange={(e) => setNotes(e.target.value.slice(0, NOTES_MAX))} maxLength={NOTES_MAX} className={styles.filterSelect} style={{ width: '100%', minHeight: 60, resize: 'vertical' }} />
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
              <button className={styles.addButton} onClick={handleSubmit}>{editingId ? 'Зберегти' : 'Додати'}</button>
              <button onClick={resetForm} style={{ padding: '14px 24px', background: 'var(--color-bg)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', cursor: 'pointer', color: 'var(--color-text)', fontWeight: 600 }}>Скасувати</button>
            </div>
          </div>
        )}

        {/* Contacts list */}
        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Контакти{filterValue !== 'all' ? ` (${filterLabel})` : ''}</h3>
            <span style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>{filtered.length} з {contacts.length}</span>
          </div>
          <div className={styles.debtsList}>
            {filtered.length === 0 ? (
              <p style={{ color: 'var(--color-text-secondary)', textAlign: 'center', padding: 32 }}>
                {contacts.length === 0 ? 'Немає контактів. Додайте перший!' : 'Нічого не знайдено'}
              </p>
            ) : (
              filtered.map((contact) => {
                const fullName = getFullName(contact);
                const avatar = contact.firstName.charAt(0).toUpperCase();
                const isExpanded = expandedId === contact.id;

                return (
                  <div key={contact.id}>
                    <div className={styles.debtItem} style={{ cursor: 'pointer' }} onClick={() => setExpandedId(isExpanded ? null : contact.id)}>
                      {contact.photo ? (
                        <div style={{ width: 40, height: 40, borderRadius: 'var(--radius-full)', background: `url(${contact.photo}) center/cover`, flexShrink: 0 }} />
                      ) : (
                        <div className={styles.debtAvatar}>{avatar}</div>
                      )}
                      <div className={styles.debtInfo}>
                        <div className={styles.debtName}>
                          {fullName}{' '}
                          <span style={{ color: 'var(--color-text-secondary)', fontWeight: 400, fontSize: '0.875rem' }}>@{contact.nickname}</span>
                        </div>
                        <div className={styles.debtDue}>
                          {contactCategoryLabels[contact.category]}
                          {contact.phones.length > 0 && contact.phones[0].number.trim()
                            ? ` | ${formatPhoneDisplay(contact.phones[0].number)}`
                            : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }} onClick={(e) => e.stopPropagation()}>
                        <button onClick={() => handleEdit(contact)} style={{ background: 'none', border: 'none', color: 'var(--color-accent)', cursor: 'pointer', fontSize: '0.8125rem', padding: 0 }}>Змінити</button>
                        <button onClick={() => removeContact(contact.id)} style={{ background: 'none', border: 'none', color: 'var(--color-danger)', cursor: 'pointer', fontSize: '0.8125rem', padding: 0 }}>Видалити</button>
                      </div>
                    </div>

                    {/* Expanded detail */}
                    {isExpanded && (
                      <div style={{ padding: '8px 16px 16px 56px', borderTop: '1px solid var(--color-border)', fontSize: '0.8125rem' }}>
                        {/* All phones with copy */}
                        {contact.phones.filter((p) => p.number.trim()).map((p, i) => {
                          const d = p.number.replace(/\D/g, '');
                          const country = detectCountry(d);
                          const op = isUkrainianNumber(d) ? detectOperator(d) : null;
                          return (
                            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                              <a href={`tel:+${d}`} style={{ color: 'var(--color-text)', fontWeight: 500, fontFamily: 'var(--font-mono)', fontSize: '0.8125rem' }}>
                                {formatPhoneDisplay(d)}
                              </a>
                              <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>
                                {op && op !== 'Інший' ? op : country}
                              </span>
                              <button onClick={() => copyPhone(d)} style={{ background: 'none', border: 'none', color: copiedPhone === d ? 'var(--color-success)' : 'var(--color-accent)', cursor: 'pointer', fontSize: '0.75rem', padding: 0 }}>
                                {copiedPhone === d ? 'Скопійовано!' : 'Копіювати'}
                              </button>
                            </div>
                          );
                        })}
                        {contact.birthday && <div style={{ marginTop: 4, color: 'var(--color-muted)' }}>🎂 {formatBirthday(contact.birthday)}</div>}
                        {contact.email && <div style={{ marginTop: 4, color: 'var(--color-muted)' }}>{contact.email}</div>}
                        {contact.telegram && <div style={{ marginTop: 2, color: 'var(--color-muted)' }}>TG: {contact.telegram}</div>}
                        {contact.allergies && <div style={{ marginTop: 4, color: 'var(--color-warning)' }}>Алергії: {contact.allergies}</div>}
                        {contact.diseases && <div style={{ marginTop: 2, color: 'var(--color-danger)' }}>Хвороби: {contact.diseases}</div>}
                        {contact.likes && <div style={{ marginTop: 2, color: 'var(--color-muted)' }}>Любить: {contact.likes}</div>}
                        {contact.dislikes && <div style={{ marginTop: 2, color: 'var(--color-muted)' }}>Не любить: {contact.dislikes}</div>}
                        {contact.notes && <div style={{ marginTop: 4, fontStyle: 'italic', color: 'var(--color-text-secondary)' }}>{contact.notes}</div>}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </>
  );
}
