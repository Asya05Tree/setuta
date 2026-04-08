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
import { Transactions, Debts, Budget, FinancialGoals, FinanceAnalytics } from './pages/app/Finance';

// Medications
import Medications from './pages/app/Medications';

// Other modules
import Health from './pages/app/Health';
import Inventory from './pages/app/Inventory';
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
          <Route path="/finance/debts" element={<Debts />} />
          <Route path="/finance/budget" element={<Budget />} />
          <Route path="/finance/goals" element={<FinancialGoals />} />
          <Route path="/finance/analytics" element={<FinanceAnalytics />} />

          {/* Health module */}
          <Route path="/health" element={<Health />} />
          <Route path="/health/medications" element={<Medications />} />
          <Route path="/health/*" element={<Health />} />

          {/* Inventory module */}
          <Route path="/inventory" element={<Inventory />} />
          <Route path="/inventory/*" element={<Inventory />} />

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
