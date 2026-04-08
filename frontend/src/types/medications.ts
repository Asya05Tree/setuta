export type MedicationForm = 'tablets' | 'ointment' | 'drops' | 'capsules' | 'syrup' | 'injection' | 'spray' | 'other';

export type ItemCategory =
  | 'medicines'
  | 'bandages'
  | 'antiseptics'
  | 'devices'
  | 'rehabilitation'
  | 'correction'
  | 'contraception';

export interface TimeSlot {
  time: string;
  label?: string;
}

export interface DrugInteraction {
  substanceName: string;
  type: string;
  quote: string;
}

export interface DrugDbEntry {
  id: string;
  name: string;
  inn: string;
  synonyms: string[];
  manufacturer: string;
  activeSubstances: { nameUa: string; nameLat: string; concentration: string }[];
  composition: string;
  indications: string;
  contraindications: string;
  contraindicationKeywords: string[];
  usage: string;
  sideEffects: string;
  sideEffectKeywords: string[];
  interactions: string;
  interactionEntries: DrugInteraction[];
  overdose: string;
  overdoseKeywords: string[];
  storage: string;
  dispensing: string;
}

export interface Medication {
  id: string;
  userId: string;
  name: string;
  category: ItemCategory;
  drugDbId?: string;
  substance: string;
  form: MedicationForm;
  dosage: string;
  schedule: TimeSlot[];
  stockAmount: number;
  stockUnit: string;
  expiryDate: string;
  locationPath: string;
  remindersOn: boolean;
  notes: string;
  intakeLogs: IntakeLog[];
  createdAt: string;
}

export interface IntakeLog {
  id: string;
  medicationId: string;
  timestamp: string;
}

export interface CompatibilityWarning {
  level: 'critical' | 'medium' | 'info';
  title: string;
  type: string;
  quote: string;
  relatedMedicationName?: string;
}

export interface CompatibilityResult {
  warnings: CompatibilityWarning[];
  checkedAspects: string[];
}

export interface RecommendedItem {
  id: string;
  nameUa: string;
  nameEn: string;
  category: string;
  keywords: string[];
}

export interface MedicationFormData {
  name: string;
  category: ItemCategory;
  drugDbId?: string;
  substance: string;
  form: MedicationForm;
  dosage: string;
  schedule: TimeSlot[];
  stockAmount: number;
  stockUnit: string;
  expiryDate: string;
  locationPath: string;
  remindersOn: boolean;
  notes: string;
}
