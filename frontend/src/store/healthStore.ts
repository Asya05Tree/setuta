import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  CycleRecord,
  SexRecord,
  PregnancyInfo,
  SleepRecord,
  DoctorVisit,
  MedProcedure,
  Vaccination,
  HealthMetrics,
  VitaminMineral,
  ActivityRecord,
  MedicationIntakeRecord,
  BloodGroup,
  MedAllergy,
} from '../types/health';

interface HealthState {
  // Cycle
  cycleRecords: CycleRecord[];
  sexRecords: SexRecord[];
  pregnancy: PregnancyInfo;
  averageCycleLength: number;
  averagePeriodLength: number;
  addCycleRecord: (r: CycleRecord) => void;
  removeCycleRecord: (id: string) => void;
  addSexRecord: (r: SexRecord) => void;
  removeSexRecord: (id: string) => void;
  setPregnancy: (p: PregnancyInfo) => void;

  // Sleep
  sleepRecords: SleepRecord[];
  addSleepRecord: (r: SleepRecord) => void;
  updateSleepRecord: (id: string, data: Partial<SleepRecord>) => void;
  removeSleepRecord: (id: string) => void;

  // Medical Profile
  bloodGroup: BloodGroup;
  setBloodGroup: (g: BloodGroup) => void;
  medAllergies: MedAllergy[];
  addMedAllergy: (a: MedAllergy) => void;
  removeMedAllergy: (id: string) => void;
  doctorVisits: DoctorVisit[];
  procedures: MedProcedure[];
  addDoctorVisit: (v: DoctorVisit) => void;
  updateDoctorVisit: (id: string, data: Partial<DoctorVisit>) => void;
  removeDoctorVisit: (id: string) => void;
  addProcedure: (p: MedProcedure) => void;
  updateProcedure: (id: string, data: Partial<MedProcedure>) => void;
  removeProcedure: (id: string) => void;

  // Vaccinations
  vaccinations: Vaccination[];
  addVaccination: (v: Vaccination) => void;
  updateVaccination: (id: string, data: Partial<Vaccination>) => void;
  removeVaccination: (id: string) => void;

  // Health Monitoring
  healthMetrics: HealthMetrics[];
  vitamins: VitaminMineral[];
  addHealthMetrics: (m: HealthMetrics) => void;
  removeHealthMetrics: (id: string) => void;
  addVitamin: (v: VitaminMineral) => void;
  updateVitamin: (id: string, data: Partial<VitaminMineral>) => void;
  removeVitamin: (id: string) => void;

  // Activity
  activities: ActivityRecord[];
  addActivity: (a: ActivityRecord) => void;
  updateActivity: (id: string, data: Partial<ActivityRecord>) => void;
  removeActivity: (id: string) => void;

  // Medication Intake
  medicationIntakes: MedicationIntakeRecord[];
  addMedicationIntake: (r: MedicationIntakeRecord) => void;
  removeMedicationIntake: (id: string) => void;
}

export const useHealthStore = create<HealthState>()(
  persist(
    (set) => ({
      // Cycle
      cycleRecords: [],
      sexRecords: [],
      pregnancy: { active: false, startDate: '' },
      averageCycleLength: 28,
      averagePeriodLength: 5,
      addCycleRecord: (r) =>
        set((s) => {
          const records = [...s.cycleRecords, r].sort(
            (a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()
          );
          // recalculate averages
          if (records.length >= 2) {
            const diffs: number[] = [];
            const periodLengths: number[] = [];
            for (let i = 0; i < records.length - 1; i++) {
              const diff = Math.round(
                (new Date(records[i].startDate).getTime() - new Date(records[i + 1].startDate).getTime()) /
                  (1000 * 60 * 60 * 24)
              );
              diffs.push(diff);
            }
            for (const rec of records) {
              const len = Math.round(
                (new Date(rec.endDate).getTime() - new Date(rec.startDate).getTime()) /
                  (1000 * 60 * 60 * 24)
              ) + 1;
              periodLengths.push(len);
            }
            return {
              cycleRecords: records,
              averageCycleLength: Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length),
              averagePeriodLength: Math.round(periodLengths.reduce((a, b) => a + b, 0) / periodLengths.length),
            };
          }
          return { cycleRecords: records };
        }),
      removeCycleRecord: (id) =>
        set((s) => ({ cycleRecords: s.cycleRecords.filter((r) => r.id !== id) })),
      addSexRecord: (r) =>
        set((s) => ({ sexRecords: [...s.sexRecords, r] })),
      removeSexRecord: (id) =>
        set((s) => ({ sexRecords: s.sexRecords.filter((r) => r.id !== id) })),
      setPregnancy: (p) => set({ pregnancy: p }),

      // Sleep
      sleepRecords: [],
      addSleepRecord: (r) =>
        set((s) => ({ sleepRecords: [...s.sleepRecords, r] })),
      updateSleepRecord: (id, data) =>
        set((s) => ({
          sleepRecords: s.sleepRecords.map((r) => (r.id === id ? { ...r, ...data } : r)),
        })),
      removeSleepRecord: (id) =>
        set((s) => ({ sleepRecords: s.sleepRecords.filter((r) => r.id !== id) })),

      // Medical Profile
      bloodGroup: '' as BloodGroup,
      setBloodGroup: (g) => set({ bloodGroup: g }),
      medAllergies: [],
      addMedAllergy: (a) => set((s) => ({ medAllergies: [...s.medAllergies, a] })),
      removeMedAllergy: (id) => set((s) => ({ medAllergies: s.medAllergies.filter((a) => a.id !== id) })),
      doctorVisits: [],
      procedures: [],
      addDoctorVisit: (v) =>
        set((s) => ({ doctorVisits: [...s.doctorVisits, v] })),
      updateDoctorVisit: (id, data) =>
        set((s) => ({
          doctorVisits: s.doctorVisits.map((v) => (v.id === id ? { ...v, ...data } : v)),
        })),
      removeDoctorVisit: (id) =>
        set((s) => ({ doctorVisits: s.doctorVisits.filter((v) => v.id !== id) })),
      addProcedure: (p) =>
        set((s) => ({ procedures: [...s.procedures, p] })),
      updateProcedure: (id, data) =>
        set((s) => ({
          procedures: s.procedures.map((p) => (p.id === id ? { ...p, ...data } : p)),
        })),
      removeProcedure: (id) =>
        set((s) => ({ procedures: s.procedures.filter((p) => p.id !== id) })),

      // Vaccinations
      vaccinations: [],
      addVaccination: (v) =>
        set((s) => ({ vaccinations: [...s.vaccinations, v] })),
      updateVaccination: (id, data) =>
        set((s) => ({
          vaccinations: s.vaccinations.map((v) => (v.id === id ? { ...v, ...data } : v)),
        })),
      removeVaccination: (id) =>
        set((s) => ({ vaccinations: s.vaccinations.filter((v) => v.id !== id) })),

      // Health Monitoring
      healthMetrics: [],
      vitamins: [],
      addHealthMetrics: (m) =>
        set((s) => ({ healthMetrics: [...s.healthMetrics, m] })),
      removeHealthMetrics: (id) =>
        set((s) => ({ healthMetrics: s.healthMetrics.filter((m) => m.id !== id) })),
      addVitamin: (v) =>
        set((s) => ({ vitamins: [...s.vitamins, v] })),
      updateVitamin: (id, data) =>
        set((s) => ({
          vitamins: s.vitamins.map((v) => (v.id === id ? { ...v, ...data } : v)),
        })),
      removeVitamin: (id) =>
        set((s) => ({ vitamins: s.vitamins.filter((v) => v.id !== id) })),

      // Activity
      activities: [],
      addActivity: (a) =>
        set((s) => ({ activities: [...s.activities, a] })),
      updateActivity: (id, data) =>
        set((s) => ({
          activities: s.activities.map((a) => (a.id === id ? { ...a, ...data } : a)),
        })),
      removeActivity: (id) =>
        set((s) => ({ activities: s.activities.filter((a) => a.id !== id) })),

      // Medication Intake
      medicationIntakes: [],
      addMedicationIntake: (r) =>
        set((s) => ({ medicationIntakes: [...s.medicationIntakes, r] })),
      removeMedicationIntake: (id) =>
        set((s) => ({ medicationIntakes: s.medicationIntakes.filter((r) => r.id !== id) })),
    }),
    { name: 'setuta_health' }
  )
);
