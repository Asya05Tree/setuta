// ===== CYCLE =====
export interface CycleRecord {
  id: string;
  startDate: string; // ISO date
  endDate: string;   // ISO date
  symptoms?: string[];
  notes?: string;
}

export interface SexRecord {
  id: string;
  date: string;
  protected: boolean;
  notes?: string;
}

export interface PregnancyInfo {
  active: boolean;
  startDate: string; // ISO date of pregnancy start
}

export interface CycleState {
  records: CycleRecord[];
  sexRecords: SexRecord[];
  pregnancy: PregnancyInfo;
  averageCycleLength: number; // default 28
  averagePeriodLength: number; // default 5
}

// ===== SLEEP =====
export type SleepQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'terrible';

export interface SleepRecord {
  id: string;
  date: string;
  bedTime: string;   // HH:mm
  wakeTime: string;  // HH:mm
  quality: SleepQuality;
  dream?: string;
  notes?: string;
}

// ===== MEDICAL PROFILE =====
export type BloodGroup = '' | 'I+' | 'I-' | 'II+' | 'II-' | 'III+' | 'III-' | 'IV+' | 'IV-';

export type MedRecordType = 'visit' | 'operation' | 'chronic' | 'disease';

export const medRecordTypeLabels: Record<MedRecordType, string> = {
  visit: 'Візит до лікаря',
  operation: 'Операція',
  chronic: 'Хронічне захворювання',
  disease: 'Звичайне захворювання',
};

export interface MedAllergy {
  id: string;
  name: string;
  severity: 'mild' | 'moderate' | 'severe';
  notes?: string;
}

export type VisitStatus = 'planned' | 'completed' | 'cancelled';
export type ProcedureStatus = 'expected' | 'done';

export interface DoctorVisit {
  id: string;
  doctorName: string;
  specialty: string;
  date: string;
  status: VisitStatus;
  recordType: MedRecordType;
  clinic?: string;
  notes?: string;
  doctorNotes?: string;
}

export interface MedProcedure {
  id: string;
  name: string;
  date: string;
  status: ProcedureStatus;
  result?: string;
  doctorName?: string;
  notes?: string;
}

// ===== VACCINATIONS =====
export interface Vaccination {
  id: string;
  name: string;
  date: string;
  dose?: string;
  clinic?: string;
  nextDate?: string;
  notes?: string;
}

// ===== HEALTH MONITORING =====
export interface HealthMetrics {
  id: string;
  date: string;
  weight?: number;       // kg
  height?: number;       // cm
  systolic?: number;     // mmHg
  diastolic?: number;    // mmHg
  saturation?: number;   // %
  heartRate?: number;    // bpm
  mood?: 1 | 2 | 3 | 4 | 5;
  // Body measurements (cm)
  chest?: number;
  waist?: number;
  hips?: number;
  bicep?: number;
  thigh?: number;
  neck?: number;
  notes?: string;
}

export interface VitaminMineral {
  id: string;
  name: string;
  dosage: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  notes?: string;
}

// ===== ACTIVITY =====
export type ActivityType = 'walking' | 'running' | 'cycling' | 'swimming' | 'gym' | 'yoga' | 'exercise' | 'other';

export interface ActivityRecord {
  id: string;
  date: string;
  type: ActivityType;
  name: string;
  duration: number; // minutes
  calories?: number;
  steps?: number;
  distance?: number; // km
  notes?: string;
}

// ===== MEDICATION INTAKE =====
export interface MedicationIntakeRecord {
  id: string;
  medicationName: string;
  date: string;
  time: string; // HH:mm
  dosage: string;
  quantity: number;
  unit: string;
  fromKit: boolean; // from medicine cabinet
  notes?: string;
}

// ===== CONTENT =====
export type ContentCategory = 'hygiene' | 'sexual_health' | 'diseases' | 'nutrition' | 'mental_health' | 'first_aid';
export type ContentGender = 'male' | 'female' | 'all';

export interface HealthArticle {
  id: string;
  title: string;
  category: ContentCategory;
  gender: ContentGender;
  summary: string;
  content: string;
  tags: string[];
}
