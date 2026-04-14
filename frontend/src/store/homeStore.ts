import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { FoodItem, Recipe, HomeItem, Plant, Appliance, Tool, Pet, WardrobeItem, Outfit, Vehicle, DailyMealPlan, MealSlot } from '../types/home';

interface HomeState {
  // Food storage
  foodItems: FoodItem[];
  addFoodItem: (item: FoodItem) => void;
  updateFoodItem: (id: string, item: Partial<FoodItem>) => void;
  removeFoodItem: (id: string) => void;

  // Recipes
  recipes: Recipe[];
  addRecipe: (recipe: Recipe) => void;
  updateRecipe: (id: string, recipe: Partial<Recipe>) => void;
  removeRecipe: (id: string) => void;

  // Bathroom items
  bathroomHygiene: HomeItem[];
  bathroomMakeup: HomeItem[];
  bathroomChemicals: HomeItem[];
  addBathroomItem: (section: 'hygiene' | 'makeup' | 'chemicals', item: HomeItem) => void;
  removeBathroomItem: (section: 'hygiene' | 'makeup' | 'chemicals', id: string) => void;

  // Balcony plants
  plants: Plant[];
  addPlant: (plant: Plant) => void;
  updatePlant: (id: string, plant: Partial<Plant>) => void;
  removePlant: (id: string) => void;

  // Bedroom items
  wardrobe: HomeItem[];
  bedding: HomeItem[];
  addBedroomItem: (section: 'wardrobe' | 'bedding', item: HomeItem) => void;
  removeBedroomItem: (section: 'wardrobe' | 'bedding', id: string) => void;

  // Kitchen items
  kitchenAppliances: HomeItem[];
  kitchenCookware: HomeItem[];
  addKitchenItem: (section: 'appliances' | 'cookware', item: HomeItem) => void;
  removeKitchenItem: (section: 'appliances' | 'cookware', id: string) => void;

  // Appliances (техніка)
  appliances: Appliance[];
  addAppliance: (item: Appliance) => void;
  updateAppliance: (id: string, updates: Partial<Appliance>) => void;
  removeAppliance: (id: string) => void;

  // Tools (інструменти)
  tools: Tool[];
  addTool: (item: Tool) => void;
  updateTool: (id: string, updates: Partial<Tool>) => void;
  removeTool: (id: string) => void;

  // Pets (тваринки)
  pets: Pet[];
  addPet: (pet: Pet) => void;
  updatePet: (id: string, updates: Partial<Pet>) => void;
  removePet: (id: string) => void;

  // Hallway (вітальня)
  hallway: Record<string, HomeItem[]>;
  addHallwayItem: (section: string, item: HomeItem) => void;
  removeHallwayItem: (section: string, id: string) => void;

  // Wardrobe (гардероб)
  wardrobeItems: WardrobeItem[];
  addWardrobeItem: (item: WardrobeItem) => void;
  updateWardrobeItem: (id: string, updates: Partial<WardrobeItem>) => void;
  removeWardrobeItem: (id: string) => void;

  // Outfits (образи)
  outfits: Outfit[];
  addOutfit: (outfit: Outfit) => void;
  updateOutfit: (id: string, updates: Partial<Outfit>) => void;
  removeOutfit: (id: string) => void;

  // Vehicles (транспорт)
  vehicles: Vehicle[];
  addVehicle: (v: Vehicle) => void;
  updateVehicle: (id: string, updates: Partial<Vehicle>) => void;
  removeVehicle: (id: string) => void;

  // Renovation (ремонт)
  renovation: Record<string, HomeItem[]>;
  addRenovationItem: (section: string, item: HomeItem) => void;
  removeRenovationItem: (section: string, id: string) => void;

  // Meal plan (план харчування) — keyed by ISO date (YYYY-MM-DD).
  mealPlan: Record<string, DailyMealPlan>;
  setMealSlot: (date: string, slot: MealSlot, value: string) => void;
  clearMealSlot: (date: string, slot: MealSlot) => void;
}

export const useHomeStore = create<HomeState>()(
  persist(
    (set) => ({
      // Food storage
      foodItems: [],
      addFoodItem: (item) => set((s) => ({ foodItems: [...s.foodItems, item] })),
      updateFoodItem: (id, updates) =>
        set((s) => ({
          foodItems: s.foodItems.map((f) => (f.id === id ? { ...f, ...updates } : f)),
        })),
      removeFoodItem: (id) =>
        set((s) => ({ foodItems: s.foodItems.filter((f) => f.id !== id) })),

      // Recipes
      recipes: [],
      addRecipe: (recipe) => set((s) => ({ recipes: [...s.recipes, recipe] })),
      updateRecipe: (id, updates) =>
        set((s) => ({
          recipes: s.recipes.map((r) => (r.id === id ? { ...r, ...updates } : r)),
        })),
      removeRecipe: (id) =>
        set((s) => ({ recipes: s.recipes.filter((r) => r.id !== id) })),

      // Bathroom
      bathroomHygiene: [],
      bathroomMakeup: [],
      bathroomChemicals: [],
      addBathroomItem: (section, item) =>
        set((s) => {
          if (section === 'hygiene') return { bathroomHygiene: [...s.bathroomHygiene, item] };
          if (section === 'makeup') return { bathroomMakeup: [...s.bathroomMakeup, item] };
          return { bathroomChemicals: [...s.bathroomChemicals, item] };
        }),
      removeBathroomItem: (section, id) =>
        set((s) => {
          if (section === 'hygiene')
            return { bathroomHygiene: s.bathroomHygiene.filter((i) => i.id !== id) };
          if (section === 'makeup')
            return { bathroomMakeup: s.bathroomMakeup.filter((i) => i.id !== id) };
          return { bathroomChemicals: s.bathroomChemicals.filter((i) => i.id !== id) };
        }),

      // Balcony
      plants: [],
      addPlant: (plant) => set((s) => ({ plants: [...s.plants, plant] })),
      updatePlant: (id, updates) =>
        set((s) => ({
          plants: s.plants.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        })),
      removePlant: (id) =>
        set((s) => ({ plants: s.plants.filter((p) => p.id !== id) })),

      // Bedroom
      wardrobe: [],
      bedding: [],
      addBedroomItem: (section, item) =>
        set((s) => {
          if (section === 'wardrobe') return { wardrobe: [...s.wardrobe, item] };
          return { bedding: [...s.bedding, item] };
        }),
      removeBedroomItem: (section, id) =>
        set((s) => {
          if (section === 'wardrobe')
            return { wardrobe: s.wardrobe.filter((i) => i.id !== id) };
          return { bedding: s.bedding.filter((i) => i.id !== id) };
        }),

      // Kitchen items
      kitchenAppliances: [],
      kitchenCookware: [],
      addKitchenItem: (section, item) =>
        set((s) => {
          if (section === 'appliances')
            return { kitchenAppliances: [...s.kitchenAppliances, item] };
          return { kitchenCookware: [...s.kitchenCookware, item] };
        }),
      removeKitchenItem: (section, id) =>
        set((s) => {
          if (section === 'appliances')
            return { kitchenAppliances: s.kitchenAppliances.filter((i) => i.id !== id) };
          return { kitchenCookware: s.kitchenCookware.filter((i) => i.id !== id) };
        }),

      // Appliances
      appliances: [],
      addAppliance: (item) => set((s) => ({ appliances: [...s.appliances, item] })),
      updateAppliance: (id, updates) =>
        set((s) => ({ appliances: s.appliances.map((a) => (a.id === id ? { ...a, ...updates } : a)) })),
      removeAppliance: (id) =>
        set((s) => ({ appliances: s.appliances.filter((a) => a.id !== id) })),

      // Tools
      tools: [],
      addTool: (item) => set((s) => ({ tools: [...s.tools, item] })),
      updateTool: (id, updates) =>
        set((s) => ({ tools: s.tools.map((t) => (t.id === id ? { ...t, ...updates } : t)) })),
      removeTool: (id) =>
        set((s) => ({ tools: s.tools.filter((t) => t.id !== id) })),

      // Pets
      pets: [],
      addPet: (pet) => set((s) => ({ pets: [...s.pets, pet] })),
      updatePet: (id, updates) =>
        set((s) => ({ pets: s.pets.map((p) => (p.id === id ? { ...p, ...updates } : p)) })),
      removePet: (id) =>
        set((s) => ({ pets: s.pets.filter((p) => p.id !== id) })),

      // Hallway
      hallway: {},
      addHallwayItem: (section, item) =>
        set((s) => ({
          hallway: { ...s.hallway, [section]: [...(s.hallway[section] || []), item] },
        })),
      removeHallwayItem: (section, id) =>
        set((s) => ({
          hallway: { ...s.hallway, [section]: (s.hallway[section] || []).filter((i) => i.id !== id) },
        })),

      // Wardrobe
      wardrobeItems: [],
      addWardrobeItem: (item) => set((s) => ({ wardrobeItems: [...s.wardrobeItems, item] })),
      updateWardrobeItem: (id, updates) =>
        set((s) => ({ wardrobeItems: s.wardrobeItems.map((w) => (w.id === id ? { ...w, ...updates } : w)) })),
      removeWardrobeItem: (id) =>
        set((s) => ({ wardrobeItems: s.wardrobeItems.filter((w) => w.id !== id) })),

      // Outfits
      outfits: [],
      addOutfit: (outfit) => set((s) => ({ outfits: [...s.outfits, outfit] })),
      updateOutfit: (id, updates) =>
        set((s) => ({ outfits: s.outfits.map((o) => (o.id === id ? { ...o, ...updates } : o)) })),
      removeOutfit: (id) =>
        set((s) => ({ outfits: s.outfits.filter((o) => o.id !== id) })),

      // Vehicles
      vehicles: [],
      addVehicle: (v) => set((s) => ({ vehicles: [...s.vehicles, v] })),
      updateVehicle: (id, updates) =>
        set((s) => ({ vehicles: s.vehicles.map((v) => (v.id === id ? { ...v, ...updates } : v)) })),
      removeVehicle: (id) =>
        set((s) => ({ vehicles: s.vehicles.filter((v) => v.id !== id) })),

      // Renovation
      renovation: {},
      addRenovationItem: (section, item) =>
        set((s) => ({
          renovation: { ...s.renovation, [section]: [...(s.renovation[section] || []), item] },
        })),
      removeRenovationItem: (section, id) =>
        set((s) => ({
          renovation: { ...s.renovation, [section]: (s.renovation[section] || []).filter((i) => i.id !== id) },
        })),

      // Meal plan
      mealPlan: {},
      setMealSlot: (date, slot, value) =>
        set((s) => ({
          mealPlan: {
            ...s.mealPlan,
            [date]: { ...(s.mealPlan[date] || {}), [slot]: value },
          },
        })),
      clearMealSlot: (date, slot) =>
        set((s) => {
          const day = { ...(s.mealPlan[date] || {}) };
          delete day[slot];
          return { mealPlan: { ...s.mealPlan, [date]: day } };
        }),
    }),
    {
      name: 'setuta_home',
    }
  )
);
