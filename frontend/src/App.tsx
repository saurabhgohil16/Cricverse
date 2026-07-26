import { Routes, Route } from 'react-router-dom';

import { Layout } from './components/Layout';
import { CricketScrollbar } from './components/ui/CricketScrollbar';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import Prediction from './pages/Prediction';
import Teams from './pages/Teams';
import TeamDetail from './pages/TeamDetail';
import Players from './pages/Players';
import PlayerDetail from './pages/PlayerDetail';
import Venues from './pages/Venues';
import VenueDetail from './pages/VenueDetail';
import Matches from './pages/Matches';
import MatchDetail from './pages/MatchDetail';
import Stats from './pages/Stats';
import { ProtectedRoute } from './components/ProtectedRoute';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';

function App() {
  return (
    <>
      <CricketScrollbar />
      <Routes>
        {/* Public Auth Routes */}
        <Route path="/login" element={<Login />} />

        {/* Protected App Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<Layout />}>
            <Route index element={<Landing />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="predict" element={<Prediction />} />
            <Route path="teams" element={<Teams />} />
            <Route path="teams/:id" element={<TeamDetail />} />
            <Route path="players" element={<Players />} />
            <Route path="players/:id" element={<PlayerDetail />} />
            <Route path="venues" element={<Venues />} />
            <Route path="venues/:id" element={<VenueDetail />} />
            <Route path="matches" element={<Matches />} />
            <Route path="matches/:id" element={<MatchDetail />} />
            <Route path="stats" element={<Stats />} />
            
            {/* Admin Only Route */}
            <Route element={<ProtectedRoute adminOnly />}>
              <Route path="admin" element={<AdminDashboard />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </>
  );
}

export default App;
