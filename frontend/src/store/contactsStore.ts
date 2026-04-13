import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Contact } from '../types/contacts';

const exampleContacts: Contact[] = [
  {
    id: '1a2b3c4d-0001',
    lastName: 'Шевченко',
    firstName: 'Олексій',
    patronymic: 'Іванович',
    matronymic: '',
    email: 'oleksiy.shev@gmail.com',
    nickname: 'oleksiy_shev',
    telegram: 'https://t.me/oleksiy_shev',
    phones: [
      { number: '380671234567'},
      { number: '380501112233'},
    ],
    category: 'friends',
    notes: '', allergies: '', diseases: '', likes: '', dislikes: '', photo: '',
    createdAt: '2025-12-01T10:00:00.000Z',
  },
  {
    id: '1a2b3c4d-0002',
    lastName: 'Коваленко',
    firstName: 'Марина',
    patronymic: '',
    matronymic: 'Олегівна',
    email: 'marina.k@ukr.net',
    nickname: 'marina_kov',
    telegram: '',
    phones: [{ number: '380502345678'}],
    category: 'work',
    notes: '', allergies: '', diseases: '', likes: '', dislikes: '', photo: '',
    createdAt: '2025-12-02T10:00:00.000Z',
  },
  {
    id: '1a2b3c4d-0003',
    lastName: 'Бондаренко',
    firstName: 'Андрій',
    patronymic: 'Петрович',
    matronymic: '',
    email: '',
    nickname: 'bond_andrey',
    telegram: 'https://t.me/bond_andrey',
    phones: [
      { number: '380933456789'},
      { number: '380963334455'},
      { number: '48501234567'},
    ],
    category: 'friends',
    notes: '', allergies: '', diseases: '', likes: '', dislikes: '', photo: '',
    createdAt: '2025-12-03T10:00:00.000Z',
  },
  {
    id: '1a2b3c4d-0004',
    lastName: 'Мельник',
    firstName: 'Юлія',
    patronymic: '',
    matronymic: '',
    email: 'yulia.melnyk@outlook.com',
    nickname: 'yulia_mel',
    telegram: 'https://t.me/yulia_mel',
    phones: [{ number: '380664567890'}],
    category: 'family',
    notes: '', allergies: '', diseases: '', likes: '', dislikes: '', photo: '',
    createdAt: '2025-12-04T10:00:00.000Z',
  },
  {
    id: '1a2b3c4d-0005',
    lastName: 'Ткаченко',
    firstName: 'Сергій',
    patronymic: 'Олександрович',
    matronymic: '',
    email: '',
    nickname: 'serhiy_tk',
    telegram: '',
    phones: [{ number: '380975678901'}],
    category: 'work',
    notes: '', allergies: '', diseases: '', likes: '', dislikes: '', photo: '',
    createdAt: '2025-12-05T10:00:00.000Z',
  },
  {
    id: '1a2b3c4d-0006',
    lastName: '',
    firstName: 'Ганна',
    patronymic: '',
    matronymic: '',
    email: 'hanna.doc@gmail.com',
    nickname: 'dr_hanna',
    telegram: 'https://t.me/dr_hanna',
    phones: [{ number: '380631112233'}],
    category: 'medical',
    notes: '', allergies: '', diseases: '', likes: '', dislikes: '', photo: '',
    createdAt: '2025-12-06T10:00:00.000Z',
  },
  {
    id: '1a2b3c4d-0007',
    lastName: 'Nowak',
    firstName: 'Piotr',
    patronymic: '',
    matronymic: '',
    email: 'piotr.nowak@wp.pl',
    nickname: 'piotr_pl',
    telegram: '',
    phones: [{ number: '48512345678'}],
    category: 'study',
    notes: '', allergies: '', diseases: '', likes: '', dislikes: '', photo: '',
    createdAt: '2025-12-07T10:00:00.000Z',
  },
];

interface ContactsState {
  contacts: Contact[];
  addContact: (contact: Contact) => void;
  updateContact: (id: string, updates: Partial<Contact>) => void;
  removeContact: (id: string) => void;
}

export const useContactsStore = create<ContactsState>()(
  persist(
    (set) => ({
      contacts: exampleContacts,
      addContact: (contact) =>
        set((s) => ({ contacts: [...s.contacts, contact] })),
      updateContact: (id, updates) =>
        set((s) => ({
          contacts: s.contacts.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        })),
      removeContact: (id) =>
        set((s) => ({ contacts: s.contacts.filter((c) => c.id !== id) })),
    }),
    { name: 'setuta_contacts' }
  )
);
