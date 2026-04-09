import type { DrugDbEntry, RecommendedItem } from '../types/medications';

export const API_BASE = 'http://localhost:5253/api';

// ========== Drug Cache ==========
// Drugs are cached in memory after first fetch so that getDrugById stays synchronous.
const drugCache = new Map<string, DrugDbEntry>();

/**
 * Search drugs in the backend database.
 * Results are cached so getDrugById works synchronously afterwards.
 */
export async function searchDrugDb(query: string): Promise<DrugDbEntry[]> {
  if (query.length < 2) return [];

  try {
    const res = await fetch(`${API_BASE}/drugs/search?q=${encodeURIComponent(query)}`);
    if (!res.ok) return localSearchFallback(query);

    const data: ApiSearchResult[] = await res.json();
    const entries = data.map(mapSearchResultToEntry);
    // Cache search results
    entries.forEach((e) => drugCache.set(e.id, e));
    return entries;
  } catch {
    return localSearchFallback(query);
  }
}

/**
 * Get drug from cache (synchronous). If not cached, checks local fallback.
 * For full details, call fetchDrugDetail first.
 */
export function getDrugById(id: string): DrugDbEntry | undefined {
  return drugCache.get(id) ?? localDrugDb.find((d) => d.id === id);
}

/**
 * Fetch full drug details from API and cache them.
 * Call this when a drug is selected to ensure full data is available.
 */
export async function fetchDrugDetail(id: string): Promise<DrugDbEntry | undefined> {
  const numericId = parseInt(id.replace('drug-', ''), 10);
  if (isNaN(numericId)) return localDrugDb.find((d) => d.id === id);

  try {
    const res = await fetch(`${API_BASE}/drugs/${numericId}`);
    if (!res.ok) return drugCache.get(id);

    const data: ApiDrugDetail = await res.json();
    const entry = mapDetailToEntry(data);
    drugCache.set(entry.id, entry);
    return entry;
  } catch {
    return drugCache.get(id);
  }
}

/**
 * Prefetch details for multiple drugs (e.g., all existing medications on page load).
 */
export async function prefetchDrugDetails(ids: string[]): Promise<void> {
  const numericIds = ids
    .map((id) => parseInt(id.replace('drug-', ''), 10))
    .filter((id) => !isNaN(id));

  if (numericIds.length === 0) return;

  // Skip IDs already fully cached (have composition data)
  const toFetch = numericIds.filter((id) => {
    const cached = drugCache.get(`drug-${id}`);
    return !cached || !cached.composition;
  });

  if (toFetch.length === 0) return;

  try {
    const res = await fetch(`${API_BASE}/drugs/batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toFetch),
    });
    if (!res.ok) return;

    const data: ApiDrugDetail[] = await res.json();
    data.forEach((d) => {
      const entry = mapDetailToEntry(d);
      drugCache.set(entry.id, entry);
    });
  } catch {
    // Silently fail — cached data will be used
  }
}

/**
 * Check if two medications have a known interaction.
 * Runs client-side using cached drug data.
 */
export function checkPairInteraction(
  drugA: DrugDbEntry | undefined,
  drugB: DrugDbEntry | undefined
): 'critical' | 'medium' | 'info' | null {
  if (!drugA || !drugB) return null;

  // Check duplicate active substances
  for (const subA of drugA.activeSubstances) {
    for (const subB of drugB.activeSubstances) {
      if (
        subA.nameUa &&
        subB.nameUa &&
        subA.nameUa.toLowerCase() === subB.nameUa.toLowerCase()
      ) {
        return 'info';
      }
    }
  }

  const checkDirection = (
    source: DrugDbEntry,
    target: DrugDbEntry
  ): 'critical' | 'medium' | null => {
    if (source.interactionEntries.length === 0) return null;
    const targetTerms = [
      target.name.toLowerCase(),
      target.inn.toLowerCase(),
      ...target.activeSubstances.map((s) => s.nameUa.toLowerCase()),
      ...target.activeSubstances.map((s) => s.nameLat.toLowerCase()),
      ...target.synonyms.map((s) => s.toLowerCase()),
    ].filter(Boolean);
    for (const entry of source.interactionEntries) {
      const entryName = entry.substanceName.toLowerCase();
      if (targetTerms.some((t) => t.includes(entryName) || entryName.includes(t))) {
        return entry.type.includes('токсичн') ? 'critical' : 'medium';
      }
    }
    return null;
  };

  const forwardLevel = checkDirection(drugA, drugB);
  const reverseLevel = checkDirection(drugB, drugA);

  if (forwardLevel === 'critical' || reverseLevel === 'critical') return 'critical';
  if (forwardLevel === 'medium' || reverseLevel === 'medium') return 'medium';

  return null;
}

// ========== Recommended Kit ==========

export const recommendedKitItems: RecommendedItem[] = [
  { id: 'rk-1', nameUa: 'Жарознижуюче (Парацетамол / Ібупрофен)', nameEn: 'Antipyretic (Paracetamol / Ibuprofen)', category: 'pain', keywords: ['парацетамол', 'ібупрофен', 'жарознижуюче', 'панадол', 'нурофен'] },
  { id: 'rk-2', nameUa: 'Знеболююче', nameEn: 'Painkiller', category: 'pain', keywords: ['знеболююче', 'ібупрофен', 'парацетамол', 'анальгін', 'кетанов'] },
  { id: 'rk-3', nameUa: 'Антисептик (Хлоргексидин / Перекис водню)', nameEn: 'Antiseptic (Chlorhexidine / Hydrogen peroxide)', category: 'wound', keywords: ['антисептик', 'хлоргексидин', 'перекис', 'йод', 'зеленка'] },
  { id: 'rk-4', nameUa: 'Бинт стерильний', nameEn: 'Sterile bandage', category: 'wound', keywords: ['бинт', 'перев\'язка', 'перев\'язувальний'] },
  { id: 'rk-5', nameUa: 'Пластир бактерицидний', nameEn: 'Bactericidal plaster', category: 'wound', keywords: ['пластир', 'бактерицидний'] },
  { id: 'rk-6', nameUa: 'Активоване вугілля / Сорбент', nameEn: 'Activated charcoal / Sorbent', category: 'gi', keywords: ['вугілля', 'сорбент', 'ентеросгель', 'атоксіл', 'активоване'] },
  { id: 'rk-7', nameUa: 'Антигістамінне (Лоратадин / Цетиризин)', nameEn: 'Antihistamine (Loratadine / Cetirizine)', category: 'allergy', keywords: ['антигістамінне', 'лоратадин', 'цетиризин', 'від алергії'] },
  { id: 'rk-8', nameUa: 'Засіб від діареї (Лоперамід)', nameEn: 'Antidiarrheal (Loperamide)', category: 'gi', keywords: ['лоперамід', 'імодіум', 'від діареї'] },
  { id: 'rk-9', nameUa: 'Засіб для регідратації (Регідрон)', nameEn: 'Oral rehydration (Rehydron)', category: 'gi', keywords: ['регідрон', 'регідратація'] },
  { id: 'rk-10', nameUa: 'Термометр', nameEn: 'Thermometer', category: 'tools', keywords: ['термометр', 'градусник'] },
  { id: 'rk-11', nameUa: 'Тонометр', nameEn: 'Blood pressure monitor', category: 'tools', keywords: ['тонометр', 'тиск'] },
  { id: 'rk-12', nameUa: 'Краплі для очей (зволожуючі)', nameEn: 'Eye drops (moisturizing)', category: 'eyes', keywords: ['краплі для очей', 'зволожуючі'] },
  { id: 'rk-13', nameUa: 'Краплі від нежиті', nameEn: 'Nasal drops', category: 'cold', keywords: ['краплі для носа', 'від нежиті', 'назальні'] },
  { id: 'rk-14', nameUa: 'Засіб від болю в горлі', nameEn: 'Sore throat remedy', category: 'cold', keywords: ['горло', 'стрепсілс', 'фарингосепт'] },
];

// ========== API Types ==========

interface ApiSearchResult {
  id: number;
  name: string;
  inn: string;
  manufacturer: string;
  synonyms: string[];
}

interface ApiDrugDetail {
  id: number;
  name: string;
  inn: string;
  innLat: string;
  manufacturer: string;
  composition: string;
  indications: string;
  contraindications: string;
  usage: string;
  sideEffects: string;
  interactions: string;
  overdose: string;
  storage: string;
  dispensing: string;
  synonyms: string[];
  activeSubstances: { nameUa: string; nameLat: string; concentration: string }[];
  interactionEntries: { substanceName: string; type: string; quote: string }[];
  contraindicationKeywords: string[];
  sideEffectKeywords: string[];
  overdoseKeywords: string[];
}

// ========== Mappers ==========

function mapSearchResultToEntry(r: ApiSearchResult): DrugDbEntry {
  return {
    id: `drug-${r.id}`,
    name: r.name,
    inn: r.inn,
    synonyms: r.synonyms,
    manufacturer: r.manufacturer,
    activeSubstances: [],
    composition: '',
    indications: '',
    contraindications: '',
    contraindicationKeywords: [],
    usage: '',
    sideEffects: '',
    sideEffectKeywords: [],
    interactions: '',
    interactionEntries: [],
    overdose: '',
    overdoseKeywords: [],
    storage: '',
    dispensing: '',
  };
}

function mapDetailToEntry(d: ApiDrugDetail): DrugDbEntry {
  return {
    id: `drug-${d.id}`,
    name: d.name,
    inn: d.inn,
    synonyms: d.synonyms,
    manufacturer: d.manufacturer,
    activeSubstances: d.activeSubstances,
    composition: d.composition,
    indications: d.indications,
    contraindications: d.contraindications,
    contraindicationKeywords: d.contraindicationKeywords,
    usage: d.usage,
    sideEffects: d.sideEffects,
    sideEffectKeywords: d.sideEffectKeywords,
    interactions: d.interactions,
    interactionEntries: d.interactionEntries,
    overdose: d.overdose,
    overdoseKeywords: d.overdoseKeywords,
    storage: d.storage,
    dispensing: d.dispensing,
  };
}

// ========== Local Fallback ==========

const localDrugDb: DrugDbEntry[] = [
  {
    id: 'drug-1',
    name: 'Ібупрофен',
    inn: 'Ibuprofen',
    synonyms: ['Нурофен', 'Ібуфен', 'Бруфен'],
    manufacturer: 'Дарниця',
    activeSubstances: [{ nameUa: 'Ібупрофен', nameLat: 'Ibuprofenum', concentration: '400 мг' }],
    composition: 'Ібупрофен 400 мг.',
    indications: 'Головний біль, зубний біль, мігрень, біль у суглобах, гарячка.',
    contraindications: 'Виразкова хвороба, серцева недостатність, вагітність (III триместр).',
    contraindicationKeywords: ['виразкова хвороба', 'серцева недостатність', 'вагітність'],
    usage: 'По 200-400 мг 2-3 рази на добу після їжі.',
    sideEffects: 'Нудота, діарея, головний біль.',
    sideEffectKeywords: ['нудота', 'діарея', 'головний біль'],
    interactions: 'Підвищує ризик ураження ШКТ з іншими НПЗП.',
    interactionEntries: [
      { substanceName: 'НПЗП', type: 'підвищує ризик ураження ШКТ', quote: 'Підвищує ризик ураження ШКТ з іншими НПЗП.' },
      { substanceName: 'диклофенак', type: 'підвищує ризик ураження ШКТ', quote: 'Підвищує ризик ураження ШКТ з НПЗП.' },
      { substanceName: 'антикоагулянти', type: 'підвищує ризик кровотечі', quote: 'Підвищує ризик кровотечі з антикоагулянтами.' },
    ],
    overdose: 'Нудота, блювання, сплутаність свідомості.',
    overdoseKeywords: ['нудота', 'блювання'],
    storage: 'Не вище 25 °C.',
    dispensing: 'Без рецепта',
  },
  {
    id: 'drug-2',
    name: 'Парацетамол',
    inn: 'Paracetamol',
    synonyms: ['Панадол', 'Ефералган', 'Тайленол'],
    manufacturer: 'Дарниця',
    activeSubstances: [{ nameUa: 'Парацетамол', nameLat: 'Paracetamolum', concentration: '500 мг' }],
    composition: 'Парацетамол 500 мг.',
    indications: 'Головний біль, зубний біль, гарячка.',
    contraindications: 'Печінкова недостатність, ниркова недостатність.',
    contraindicationKeywords: ['печінкова недостатність', 'ниркова недостатність'],
    usage: 'По 500-1000 мг 3-4 рази на добу. Макс 4000 мг/добу.',
    sideEffects: 'Алергічні реакції, нудота.',
    sideEffectKeywords: ['алергія', 'нудота'],
    interactions: 'Посилює дію варфарину.',
    interactionEntries: [
      { substanceName: 'варфарин', type: 'посилює антикоагулянтний ефект', quote: 'Посилює дію варфарину.' },
    ],
    overdose: 'Нудота, блювання, ураження печінки. Антидот: ацетилцистеїн.',
    overdoseKeywords: ['нудота', 'ураження печінки'],
    storage: 'Не вище 25 °C.',
    dispensing: 'Без рецепта',
  },
];

// Initialize cache with local fallback data
localDrugDb.forEach((d) => drugCache.set(d.id, d));

function localSearchFallback(query: string): DrugDbEntry[] {
  const q = query.toLowerCase();
  return localDrugDb.filter(
    (d) =>
      d.name.toLowerCase().includes(q) ||
      d.inn.toLowerCase().includes(q) ||
      d.synonyms.some((s) => s.toLowerCase().includes(q))
  );
}
