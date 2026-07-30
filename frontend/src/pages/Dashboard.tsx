import { Activity, Users, Trophy, MapPin, Filter } from 'lucide-react';
import { motion } from 'framer-motion';
import { StatCard } from '../components/ui/StatCard';
import { GlassCard } from '../components/ui/GlassCard';
import { BarChartWidget } from '../components/charts/BarChartWidget';
import { LineChartWidget } from '../components/charts/LineChartWidget';
import { CustomSelect } from '../components/ui/CustomSelect';
import { getTeamShortId } from '../utils/teamLogos';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../utils/api';

export default function Dashboard() {
  const [selectedSeason, setSelectedSeason] = useState<string>('All');
  const navigate = useNavigate();

  // Fetch Seasons for Filter
  const { data: seasons } = useQuery({
    queryKey: ['seasons'],
    queryFn: async () => (await api.get('/api/seasons')).data
  });

  // Queries
  const getParam = () => selectedSeason !== 'All' ? `?season=${selectedSeason}` : '';

  const { data: summary, isLoading: sumLoading } = useQuery({
    queryKey: ['dashboardSummary', selectedSeason],
    queryFn: async () => (await api.get(`/api/dashboard${getParam()}`)).data
  });

  const { data: teams, isLoading: teamsLoading } = useQuery({
    queryKey: ['successfulTeams', selectedSeason],
    queryFn: async () => (await api.get(`/api/stats/teams/successful${getParam()}`)).data
  });

  const { data: orangeCap, isLoading: orangeLoading } = useQuery({
    queryKey: ['orangeCap', selectedSeason],
    queryFn: async () => (await api.get(`/api/stats/players/orange-cap${getParam()}`)).data
  });

  const { data: purpleCap, isLoading: purpleLoading } = useQuery({
    queryKey: ['purpleCap', selectedSeason],
    queryFn: async () => (await api.get(`/api/stats/players/purple-cap${getParam()}`)).data
  });

  const { data: highestScores, isLoading: highestLoading } = useQuery({
    queryKey: ['highestScores', selectedSeason],
    queryFn: async () => (await api.get(`/api/stats/teams/highest-scores${getParam()}`)).data
  });

  const { data: lowestScores, isLoading: lowestLoading } = useQuery({
    queryKey: ['lowestScores', selectedSeason],
    queryFn: async () => (await api.get(`/api/stats/teams/lowest-scores${getParam()}`)).data
  });

  // Prepare Powerplay vs Death data (Merging for Area Chart)
  // Backend returns: team, avg_powerplay_runs / avg_powerplay_wickets
  // Let's use run rate analysis for line chart
  const { data: runRate, isLoading: rrLoading } = useQuery({
    queryKey: ['runRate', selectedSeason],
    queryFn: async () => (await api.get(`/api/stats/analysis/run-rate${getParam()}`)).data
  });


  return (
    <>
      {/* Trophy Background */}
      <div className="fixed top-0 right-0 h-screen w-full md:w-1/2 pointer-events-none z-0 flex justify-end opacity-50 dark:opacity-30">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
        <motion.img 
          src="/assets/trophy/trophy.png" 
          alt="Trophy Background" 
          className="h-screen w-auto object-contain object-right translate-x-1/2"
          animate={{ y: [-15, 15, -15] }}
          transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          style={{
            maskImage: 'linear-gradient(to left, black 50%, transparent 95%)',
            WebkitMaskImage: 'linear-gradient(to left, black 50%, transparent 95%)'
          }}
        />
        </motion.div>
      </div>

      <div className="space-y-6 pb-12 relative z-10">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Analytics</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Deep dive into IPL historical data.</p>
        </div>
        
        {/* Responsive Filter Bar */}
        <CustomSelect 
          value={selectedSeason}
          onChange={(val) => setSelectedSeason(val)}
          icon={<Filter className="w-4 h-4" />}
          className="z-50 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md border border-white/50 dark:border-slate-700/50 p-2 rounded-2xl shadow-sm min-w-[200px]"
          options={[
            { value: 'All', label: 'All Seasons' },
            ...(seasons?.map((s: string) => ({ value: s, label: s })) || [])
          ]}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link to="/matches">
          <StatCard 
            title="Total Matches" 
            value={sumLoading ? '...' : summary?.total_matches?.toLocaleString() || 0} 
            icon={Activity} 
          />
        </Link>
        <Link to="/teams">
          <StatCard 
            title="Teams" 
            value={sumLoading ? '...' : summary?.total_teams || 0} 
            icon={Users} 
          />
        </Link>
        <Link to="/players">
          <StatCard 
            title="Players" 
            value={sumLoading ? '...' : summary?.total_players?.toLocaleString() || 0} 
            icon={Trophy} 
          />
        </Link>
        <Link to="/venues">
          <StatCard 
            title="Venues" 
            value={sumLoading ? '...' : summary?.total_venues || 0} 
            icon={MapPin} 
          />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <BarChartWidget 
          title="Most Successful Teams (Wins)" 
          data={teams?.map((t: any) => ({ ...t, team: getTeamShortId(t.team).toUpperCase() })) || []} 
          xKey="team" 
          yKey="wins" 
          isLoading={teamsLoading} 
          colorByTeam={true}
          onChartClick={(data) => { if (data.team_id) navigate(`/teams/${data.team_id}`) }}
        />
        <div className="flex flex-col h-96">
          {/* Orange Cap list */}
          <GlassCard className="flex-1 overflow-hidden flex flex-col p-4">
            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4">
              {selectedSeason === 'All' ? 'Orange Cap Winners (Historical)' : `Top 5 Run Scorers (${selectedSeason})`}
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
              {orangeLoading ? <div className="animate-pulse h-10 bg-slate-200 dark:bg-slate-700 rounded-lg" /> : 
                orangeCap?.map((player: any, idx: number) => (
                  <div 
                    key={idx} 
                    onClick={() => player.player_id && navigate(`/players/${player.player_id}`)}
                    className="flex justify-between items-center p-3 rounded-xl bg-white/40 dark:bg-slate-800/40 border border-white/50 dark:border-slate-700/50 cursor-pointer hover:bg-white/60 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    <div>
                      <div className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                        {player.name} <span className="text-xs text-slate-400 font-normal">({player.team ? getTeamShortId(player.team).toUpperCase() : 'N/A'})</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {selectedSeason === 'All' ? player.season : `SR: ${player.strike_rate || 'N/A'}`}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-orange-600 dark:text-orange-500">{player.total_runs}</div>
                      {selectedSeason === 'All' && <div className="text-[10px] text-slate-400 font-medium">SR: {player.strike_rate || 'N/A'}</div>}
                    </div>
                  </div>
                ))
              }
            </div>
          </GlassCard>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <BarChartWidget 
          title="Highest Runs by Team" 
          data={highestScores?.map((h: any) => ({ 
            ...h, 
            team: getTeamShortId(h.team).toUpperCase(),
            oppositionShort: getTeamShortId(h.opposition).toUpperCase()
          })) || []} 
          xKey="team" 
          yKey="score" 
          isLoading={highestLoading} 
          colorByTeam={true}
          tooltipFormatter={(value, _, props) => [value, props.payload.oppositionShort ? `vs ${props.payload.oppositionShort} (Score)` : 'Score']}
          onChartClick={(data) => { if (data.team_id) navigate(`/teams/${data.team_id}`) }}
        />
        <div className="flex flex-col h-96">
          {/* Purple Cap list */}
          <GlassCard className="flex-1 overflow-hidden flex flex-col p-4">
            <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4">
              {selectedSeason === 'All' ? 'Purple Cap Winners (Historical)' : `Top 5 Wicket Takers (${selectedSeason})`}
            </h3>
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
              {purpleLoading ? <div className="animate-pulse h-10 bg-slate-200 dark:bg-slate-700 rounded-lg" /> : 
                purpleCap?.map((player: any, idx: number) => (
                  <div 
                    key={idx} 
                    onClick={() => player.player_id && navigate(`/players/${player.player_id}`)}
                    className="flex justify-between items-center p-3 rounded-xl bg-white/40 dark:bg-slate-800/40 border border-white/50 dark:border-slate-700/50 cursor-pointer hover:bg-white/60 dark:hover:bg-slate-700/50 transition-colors"
                  >
                    <div>
                      <div className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                        {player.name} <span className="text-xs text-slate-400 font-normal">({player.team ? getTeamShortId(player.team).toUpperCase() : 'N/A'})</span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {selectedSeason === 'All' ? player.season : `Econ: ${player.economy || 'N/A'}`}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold text-purple-600 dark:text-purple-400">{player.total_wickets} W</div>
                      {selectedSeason === 'All' && <div className="text-[10px] text-slate-400 font-medium">Econ: {player.economy || 'N/A'}</div>}
                    </div>
                  </div>
                ))
              }
            </div>
          </GlassCard>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <BarChartWidget 
          title="Lowest Runs by Team" 
          data={lowestScores?.map((h: any) => ({ 
            ...h, 
            team: getTeamShortId(h.team).toUpperCase(),
            oppositionShort: getTeamShortId(h.opposition).toUpperCase()
          })) || []} 
          xKey="team" 
          yKey="score" 
          isLoading={lowestLoading} 
          colorByTeam={true}
          tooltipFormatter={(value, _, props) => [value, props.payload.oppositionShort ? `vs ${props.payload.oppositionShort} (Score)` : 'Score']}
          onChartClick={(data) => { if (data.team_id) navigate(`/teams/${data.team_id}`) }}
        />
        <LineChartWidget 
          title="Team Average Run Rate" 
          data={runRate?.map((r: any) => ({ ...r, team: getTeamShortId(r.team).toUpperCase() })) || []} 
          xKey="team" 
          yKey="run_rate" 
          isLoading={rrLoading} 
          colorByTeam={true}
          tooltipFormatter={(value: any) => [Number(value).toFixed(2), 'Run Rate']}
          onChartClick={(data) => { if (data.team_id) navigate(`/teams/${data.team_id}`) }}
        />
      </div>

    </div>
    </>
  );
}
