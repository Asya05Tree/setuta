export type FoodUnit = 'шт' | 'г' | 'кг' | 'л' | 'мл';

export type FoodCategory =
  | 'fruits'
  | 'vegetables'
  | 'grains'
  | 'dishes'
  | 'dairy'
  | 'meat'
  | 'fish'
  | 'drinks'
  | 'spices'
  | 'sweets'
  | 'other';

export const foodCategoryLabels: Record<FoodCategory, string> = {
  fruits: 'Фрукти',
  vegetables: 'Овочі',
  grains: 'Крупи',
  dishes: 'Страви',
  dairy: 'Молочні',
  meat: "М'ясо",
  fish: 'Риба',
  drinks: 'Напої',
  spices: 'Спеції',
  sweets: 'Солодощі',
  other: 'Інше',
};

export interface FoodItem {
  id: string;
  name: string;
  quantity: number;
  unit: FoodUnit;
  expiryDate: string;
  content: string;
  calories: number;
  category: FoodCategory;
  createdAt: string;
}

export interface RecipeIngredient {
  name: string;
  quantity: number;
  unit: string;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  ingredients: RecipeIngredient[];
  imageUrl: string;
  videoUrl: string;
  cookingTime: string;
  servings: number;
  createdAt: string;
}

export interface HomeItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: string;
  notes: string;
  createdAt: string;
  // Optional fields used by the "Підрядники" (contractors) section of Ремонт.
  contact?: string;
  salary?: string;
  workTime?: string;
}

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack' | 'supper';

export const mealSlotLabels: Record<MealSlot, string> = {
  breakfast: 'Сніданок',
  lunch: 'Ланч',
  dinner: 'Обід',
  snack: 'Перекус',
  supper: 'Вечеря',
};

export const mealSlotIcons: Record<MealSlot, string> = {
  breakfast: '🍳',
  lunch: '🥪',
  dinner: '🍲',
  snack: '🍎',
  supper: '🍽️',
};

// MealPlan maps an ISO date (YYYY-MM-DD) to the meals for that day.
export type DailyMealPlan = Partial<Record<MealSlot, string>>;

export interface Plant {
  id: string;
  name: string;
  species: string;
  wateringSchedule: string;
  lastWatered: string;
  location: string;
  notes: string;
  createdAt: string;
}

export type ApplianceLocation = 'universal' | 'kitchen' | 'personal' | 'bathroom' | 'other';

export const applianceLocationLabels: Record<ApplianceLocation, string> = {
  universal: 'Універсальна',
  kitchen: 'Кухонна',
  personal: 'Особиста',
  bathroom: 'Для Ванної',
  other: 'Інше',
};

export interface Appliance {
  id: string;
  name: string;
  brand: string;
  model: string;
  serialNumber: string;
  warrantyUntil: string;
  purchaseDate: string;
  location: ApplianceLocation;
  status: 'working' | 'broken' | 'repair';
  conditionPhoto: string;
  receiptPhoto: string;
  notes: string;
  createdAt: string;
}

export type VehicleType = 'car' | 'bicycle' | 'moped' | 'motorcycle' | 'scooter' | 'other';

export const vehicleTypeLabels: Record<VehicleType, string> = {
  car: 'Автомобіль',
  bicycle: 'Велосипед',
  moped: 'Мопед',
  motorcycle: 'Мотоцикл',
  scooter: 'Скутер',
  other: 'Інше',
};

export interface VehicleService {
  id: string;
  type: 'oil' | 'filter' | 'brakes' | 'charge' | 'inspection' | 'other';
  date: string;
  mileage: string;
  notes: string;
}

export const vehicleServiceLabels: Record<VehicleService['type'], string> = {
  oil: 'Заміна масла / Підзарядка',
  filter: 'Заміна фільтрів',
  brakes: 'Гальмівні колодки',
  charge: 'Підзарядка',
  inspection: 'Техогляд',
  other: 'Інше',
};

export interface Vehicle {
  id: string;
  type: VehicleType;
  make: string;
  model: string;
  year: string;
  plateNumber: string;
  color: string;
  photo: string;
  receiptPhoto: string;
  insuranceUntil: string;
  inspectionUntil: string;
  lastServiceDate: string;
  services: VehicleService[];
  notes: string;
  createdAt: string;
}

export interface Tool {
  id: string;
  name: string;
  category: string;
  quantity: number;
  condition: 'good' | 'fair' | 'poor';
  location: string;
  notes: string;
  createdAt: string;
}

export type WardrobeSeason = 'winter' | 'spring' | 'summer' | 'autumn' | 'demi' | 'universal';
export type WardrobeWeather = 'cold' | 'cool' | 'warm' | 'hot' | 'rain' | 'any';
export type WardrobeCategory = 'clothing' | 'shoes' | 'accessories' | 'care';

export const wardrobeSeasonLabels: Record<WardrobeSeason, string> = {
  winter: 'Зима',
  spring: 'Весна',
  summer: 'Літо',
  autumn: 'Осінь',
  demi: 'Демісезон',
  universal: 'Універсальний',
};

export const wardrobeWeatherLabels: Record<WardrobeWeather, string> = {
  cold: 'Холодна',
  cool: 'Прохолодна',
  warm: 'Тепла',
  hot: 'Спекотна',
  rain: 'Дощова',
  any: 'Будь-яка',
};

export const wardrobeCategoryLabels: Record<WardrobeCategory, string> = {
  clothing: 'Одяг',
  shoes: 'Взуття',
  accessories: 'Аксесуари',
  care: 'Догляд за одягом',
};

export interface WardrobeItem {
  id: string;
  name: string;
  category: WardrobeCategory;
  season: WardrobeSeason;
  weather: WardrobeWeather;
  size: string;
  material: string;
  color: string;
  photo: string; // base64 or URL
  notes: string;
  createdAt: string;
}

export interface Outfit {
  id: string;
  name: string;
  itemIds: string[];
  season: WardrobeSeason;
  notes: string;
  createdAt: string;
}

export interface PetVaccination {
  id: string;
  name: string;
  date: string;
  nextDate: string;
  notes: string;
}

export interface Pet {
  id: string;
  // Base info
  name: string;
  species: string;
  breed: string;
  birthDate: string;
  gender: string;
  color: string;
  // Health
  weight: string;
  vaccinations: PetVaccination[];
  lastVetVisit: string;
  healthNotes: string;
  // Food
  feedingSchedule: string;
  foodType: string;
  foodNotes: string;
  // Documents
  microchip: string;
  passport: string;
  documentNotes: string;
  // General
  notes: string;
  createdAt: string;
}
