import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useInitSettings } from './hooks/useInitSettings';

// Layouts
import MainLayout from './layouts/MainLayout';
import PublicLayout from './layouts/PublicLayout';

// Public pages
import Landing from './pages/public/Landing';
import { Login, Register, ConfirmEmail, ForgotPassword, ResetPassword } from './pages/public/Auth';

// App pages
import Home from './pages/app/Home';
import Profile from './pages/app/Profile';
import Settings from './pages/app/Settings';
import Search from './pages/app/Search';

// Finance module
import Finance from './pages/app/Finance';
import { Transactions, Wallet, Debts, Budget, FinancialGoals, FinanceAnalytics, CurrencyCalculator } from './pages/app/Finance';

// Medications
import Medications from './pages/app/Medications';

// Health module
import Health from './pages/app/Health';
import {
  CyclePage, SleepPage, MedProfilePage, VaccinationsPage,
  HealthMonitorPage, ActivityPage, HealthContentPage, MedicationIntakePage,
} from './pages/app/Health';

// Other modules
import Inventory from './pages/app/Inventory';
import { KitchenRoom, FoodStorage, RecipeBook, BathroomRoom, BalconyRoom, BedroomRoom, AppliancesRoom, ToolsRoom, HallwayRoom, RenovationRoom, LivingRoom, WardrobeCareRoom, MealPlan } from './pages/app/Inventory';
import Kitchen from './pages/app/Kitchen';
import Calendar from './pages/app/Calendar';
import Tasks from './pages/app/Tasks';
import Projects from './pages/app/Projects';
import Contacts from './pages/app/Contacts';
import Hobbies from './pages/app/Hobbies';
import Media from './pages/app/Media';
import Notes from './pages/app/Notes';
import Study from './pages/app/Study';
import Pets from './pages/app/Pets';
import Safety from './pages/app/Safety';
import MapPage from './pages/app/Map';
import Partner from './pages/app/Partner';
import Family from './pages/app/Family';
import VehiclePage, { FuelPrices } from './pages/app/Vehicle';

// Error pages
import { NotFound, ServerError, Offline } from './pages/errors';

import './index.css';

function App() {
  useInitSettings();

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/confirm-email" element={<ConfirmEmail />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
        </Route>

        {/* App routes (authenticated) */}
        <Route element={<MainLayout />}>
          {/* Main pages */}
          <Route path="/home" element={<Home />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/search" element={<Search />} />

          {/* Finance module */}
          <Route path="/finance" element={<Finance />} />
          <Route path="/finance/transactions" element={<Transactions />} />
          <Route path="/finance/wallet" element={<Wallet />} />
          <Route path="/finance/currency" element={<CurrencyCalculator />} />
          <Route path="/finance/debts" element={<Debts />} />
          <Route path="/finance/budget" element={<Budget />} />
          <Route path="/finance/goals" element={<FinancialGoals />} />
          <Route path="/finance/analytics" element={<FinanceAnalytics />} />

          {/* Health module */}
          <Route path="/health" element={<Health />} />
          <Route path="/health/medications" element={<Medications />} />
          <Route path="/health/profile" element={<MedProfilePage />} />
          <Route path="/health/vaccinations" element={<VaccinationsPage />} />
          <Route path="/health/sleep" element={<SleepPage />} />
          <Route path="/health/body" element={<HealthMonitorPage />} />
          <Route path="/health/sport" element={<ActivityPage />} />
          <Route path="/health/cycle" element={<CyclePage />} />
          <Route path="/health/content" element={<HealthContentPage />} />
          <Route path="/health/intake" element={<MedicationIntakePage />} />

          {/* Inventory (Home) module */}
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/inventory/kitchen" element={<KitchenRoom />} />
          <Route path="/inventory/kitchen/food" element={<FoodStorage />} />
          <Route path="/inventory/kitchen/recipes" element={<RecipeBook />} />
          <Route path="/inventory/kitchen/meal-plan" element={<MealPlan />} />
          <Route path="/inventory/bathroom" element={<BathroomRoom />} />
          <Route path="/inventory/balcony" element={<BalconyRoom />} />
          <Route path="/inventory/bedroom" element={<BedroomRoom />} />
          <Route path="/inventory/living-room" element={<LivingRoom />} />
          <Route path="/inventory/hallway" element={<HallwayRoom />} />
          <Route path="/inventory/wardrobe-care" element={<WardrobeCareRoom />} />
          <Route path="/inventory/appliances" element={<AppliancesRoom />} />
          <Route path="/inventory/tools" element={<ToolsRoom />} />
          <Route path="/inventory/renovation" element={<RenovationRoom />} />

          {/* Kitchen module */}
          <Route path="/kitchen" element={<Kitchen />} />
          <Route path="/kitchen/*" element={<Kitchen />} />

          {/* Planner module */}
          <Route path="/calendar" element={<Calendar />} />
          <Route path="/tasks" element={<Tasks />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:id" element={<Projects />} />

          {/* Contacts module */}
          <Route path="/contacts" element={<Contacts />} />
          <Route path="/contacts/add" element={<Contacts />} />
          <Route path="/contacts/:id" element={<Contacts />} />

          {/* Hobbies module */}
          <Route path="/hobbies" element={<Hobbies />} />
          <Route path="/hobbies/:id" element={<Hobbies />} />

          {/* Media module */}
          <Route path="/media" element={<Media />} />
          <Route path="/media/*" element={<Media />} />

          {/* Notes module */}
          <Route path="/notes" element={<Notes />} />
          <Route path="/notes/*" element={<Notes />} />

          {/* Study module */}
          <Route path="/study" element={<Study />} />
          <Route path="/study/*" element={<Study />} />

          {/* Pets module */}
          <Route path="/pets" element={<Pets />} />
          <Route path="/pets/:id" element={<Pets />} />

          {/* Safety & Map */}
          <Route path="/safety" element={<Safety />} />
          <Route path="/map" element={<MapPage />} />

          {/* Vehicle */}
          <Route path="/vehicle" element={<VehiclePage />} />
          <Route path="/vehicle/fuel-prices" element={<FuelPrices />} />

          {/* Shared spaces */}
          <Route path="/partner" element={<Partner />} />
          <Route path="/family" element={<Family />} />
        </Route>

        {/* Error pages */}
        <Route path="/500" element={<ServerError />} />
        <Route path="/offline" element={<Offline />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
