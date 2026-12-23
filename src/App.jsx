import { Routes, Route, Navigate } from 'react-router-dom';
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

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/onboarding" element={<AuthGate><Onboarding /></AuthGate>} />
      <Route element={<AuthGate><AppShell /></AuthGate>}>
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
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
