import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import AppShell from './components/layout/AppShell.jsx';
import AuthGate from './auth/AuthGate.jsx';
import Login from './pages/Login.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Overview from './pages/Overview.jsx';
import Matches from './pages/Matches.jsx';
import NewMatch from './pages/NewMatch.jsx';
import MatchDetail from './pages/MatchDetail.jsx';
import Players from './pages/Players.jsx';
import PlayerProgress from './pages/PlayerProgress.jsx';
import Lab from './pages/Lab.jsx';
import Testing from './pages/Testing.jsx';
import Shared from './pages/Shared.jsx';
import { AccountProvider } from './lib/account.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {/* for people with a link and without an account */}
      <Route path="/r/:token" element={<Shared />} />
      <Route path="/r/:token/:matchId" element={<Shared />} />
      <Route element={<AuthGate><AccountProvider><Outlet /></AccountProvider></AuthGate>}>
        <Route path="/onboarding" element={<Onboarding />} />
        <Route element={<AppShell />}>
          <Route index element={<Overview />} />
          <Route path="matches" element={<Matches />} />
          <Route path="matches/new" element={<NewMatch />} />
          <Route path="matches/:id" element={<MatchDetail />} />
          <Route path="players" element={<Players />} />
          <Route path="players/:id" element={<PlayerProgress />} />
          <Route path="lab" element={<Lab />} />
          <Route path="testing" element={<Testing />} />
          <Route path="testing/:stageId" element={<Testing />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
