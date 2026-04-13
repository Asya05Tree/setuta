import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SafetyCategory } from '../types/safety';

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
}

interface SafetyState {
  // Filters
  selectedCountry: string;
  selectedRegion: string;
  selectedCategory: SafetyCategory;
  setCountry: (country: string) => void;
  setRegion: (region: string) => void;
  setCategory: (category: SafetyCategory) => void;

  // Emergency contacts
  emergencyContacts: EmergencyContact[];
  addEmergencyContact: (contact: EmergencyContact) => void;
  updateEmergencyContact: (id: string, data: Partial<EmergencyContact>) => void;
  removeEmergencyContact: (id: string) => void;
}

export const useSafetyStore = create<SafetyState>()(
  persist(
    (set) => ({
      selectedCountry: 'UA',
      selectedRegion: 'Україна',
      selectedCategory: 'alert',
      setCountry: (country) => set({ selectedCountry: country, selectedRegion: 'Все' }),
      setRegion: (region) => set({ selectedRegion: region }),
      setCategory: (category) => set({ selectedCategory: category }),

      emergencyContacts: [
        { id: '1', name: 'Мама', phone: '+380 67 123 4567' },
        { id: '2', name: 'Тато', phone: '+380 50 234 5678' },
      ],
      addEmergencyContact: (contact) =>
        set((s) => ({ emergencyContacts: [...s.emergencyContacts, contact] })),
      updateEmergencyContact: (id, data) =>
        set((s) => ({
          emergencyContacts: s.emergencyContacts.map((c) =>
            c.id === id ? { ...c, ...data } : c,
          ),
        })),
      removeEmergencyContact: (id) =>
        set((s) => ({
          emergencyContacts: s.emergencyContacts.filter((c) => c.id !== id),
        })),
    }),
    { name: 'setuta_safety' },
  ),
);
