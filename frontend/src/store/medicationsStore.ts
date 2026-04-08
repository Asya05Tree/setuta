import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Medication, IntakeLog } from '../types/medications';

interface MedicationsState {
  medications: Medication[];
  addMedication: (med: Medication) => void;
  updateMedication: (id: string, data: Partial<Medication>) => void;
  removeMedication: (id: string) => void;
  logIntake: (medicationId: string) => void;
}

export const useMedicationsStore = create<MedicationsState>()(
  persist(
    (set) => ({
      medications: [],
      addMedication: (med) =>
        set((state) => ({ medications: [...state.medications, med] })),
      updateMedication: (id, data) =>
        set((state) => ({
          medications: state.medications.map((m) =>
            m.id === id ? { ...m, ...data } : m
          ),
        })),
      removeMedication: (id) =>
        set((state) => ({
          medications: state.medications.filter((m) => m.id !== id),
        })),
      logIntake: (medicationId) =>
        set((state) => ({
          medications: state.medications
            .map((m) => {
              if (m.id !== medicationId) return m;
              const log: IntakeLog = {
                id: crypto.randomUUID(),
                medicationId,
                timestamp: new Date().toISOString(),
              };
              const newStock = Math.max(0, m.stockAmount - 1);
              return {
                ...m,
                intakeLogs: [...m.intakeLogs, log],
                stockAmount: newStock,
              };
            })
            // Auto-remove items with 0 stock
            .filter((m) => m.id !== medicationId || m.stockAmount > 0),
        })),
    }),
    { name: 'setuta_medications' }
  )
);
