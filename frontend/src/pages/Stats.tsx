import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, Users, Activity, Medal, Target, MapPin, Zap, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { GlassCard } from '../components/ui/GlassCard';
import { BarChartWidget } from '../components/charts/BarChartWidget';
import { CustomSelect } from '../components/ui/CustomSelect';
import { getTeamLogo, getTeamShortId } from '../utils/teamLogos';

export default function Stats() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'players' | 'teams' | 'analysis'>('players');
  const [season, setSeason] = useState('All');

  // Fetch Seasons
  const { data: seasons } = useQuery({
    queryKey: ['seasons'],
    queryFn: async () => (await api.get('/api/seasons')).data
  });

  // Queries
  const { data: topScorers, isLoading: scorersLoading } = useQuery({
    queryKey: ['topScorers', season],
    queryFn: async () => (await api.get(`/api/stats/players/top-scorers?limit=10${season !== 'All' ? `&season=${season}` : ''}`)).data
  });

  const { data: topWickets, isLoading: wicketsLoading } = useQuery({
    queryKey: ['topWickets', season],
    queryFn: async () => (await api.get(`/api/stats/players/top-wicket-takers?limit=10${season !== 'All' ? `&season=${season}` : ''}`)).data
  });

  const { data: mostSixes, isLoading: sixesLoading } = useQuery({
    queryKey: ['mostSixes', season],
    queryFn: async () => (await api.get(`/api/stats/players/most-sixes${season !== 'All' ? `?season=${season}` : ''}`)).data
  });

  const { data: mostDotBalls, isLoading: dotsLoading } = useQuery({
    queryKey: ['mostDotBalls', season],
    queryFn: async () => (await api.get(`/api/stats/players/most-dot-balls${season !== 'All' ? `?season=${season}` : ''}`)).data
  });

  const { data: mostFours, isLoading: foursLoading } = useQuery({
    queryKey: ['mostFours', season],
    queryFn: async () => (await api.get(`/api/stats/players/most-fours${season !== 'All' ? `?season=${season}` : ''}`)).data
  });

  const { data: lowestEconomy, isLoading: ecoLoading } = useQuery({
    queryKey: ['lowestEconomy', season],
    queryFn: async () => (await api.get(`/api/stats/players/lowest-economy${season !== 'All' ? `?season=${season}` : ''}`)).data
  });

  // Removed successfulTeams query as it was replaced by mostTrophiesData

  const { data: powerplay, isLoading: ppLoading } = useQuery({
    queryKey: ['powerplay', season],
    queryFn: async () => (await api.get(`/api/stats/analysis/powerplay${season !== 'All' ? `?season=${season}` : ''}`)).data
  });

  const { data: deathOvers, isLoading: deathLoading } = useQuery({
    queryKey: ['deathOvers', season],
    queryFn: async () => (await api.get(`/api/stats/analysis/death-overs${season !== 'All' ? `?season=${season}` : ''}`)).data
  });

  const { data: runRates, isLoading: rrLoading } = useQuery({
    queryKey: ['runRates', season],
    queryFn: async () => (await api.get(`/api/stats/analysis/run-rate${season !== 'All' ? `?season=${season}` : ''}`)).data
  });

  const { data: champions, isLoading: champLoading } = useQuery({
    queryKey: ['champions'],
    queryFn: async () => (await api.get(`/api/stats/seasons/champions`)).data
  });

  const mostTrophiesData = useMemo(() => {
    if (!champions) return [];
    const counts = champions.reduce((acc: any, curr: any) => {
      acc[curr.champion] = (acc[curr.champion] || 0) + 1;
      return acc;
    }, {});
    
    return Object.entries(counts)
      .map(([team, trophies]) => ({
         team: getTeamShortId(team).toUpperCase(),
         trophies,
         team_id: champions.find((c: any) => c.champion === team)?.team_id || ''
      }))
      .sort((a: any, b: any) => (b.trophies as number) - (a.trophies as number));
  }, [champions]);

  const handleChartClick = (data: any) => {
    if (!data) return;
    if (data.player_id) {
      navigate(`/players/${data.player_id}`);
    } else if (data.team_id) {
      navigate(`/teams/${data.team_id}`);
    } else if (data.payload && data.payload.player_id) {
      navigate(`/players/${data.payload.player_id}`);
    } else if (data.payload && data.payload.team_id) {
      navigate(`/teams/${data.payload.team_id}`);
    }
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'players':
        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BarChartWidget 
                title="Top Run Scorers" 
                data={topScorers || []} 
                xKey="player" 
                yKey="runs" 
                isLoading={scorersLoading}
                onChartClick={handleChartClick}
                colorByTeam={true}
              />
              <BarChartWidget 
                title="Top Wicket Takers" 
                data={topWickets || []} 
                xKey="player" 
                yKey="wickets" 
                isLoading={wicketsLoading}
                onChartClick={handleChartClick}
                colorByTeam={true}
              />
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              <GlassCard className="p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-rose-600 dark:text-rose-400">
                  <Target className="w-5 h-5" /> Most Sixes Hit {season !== 'All' ? `(${season})` : ''}
                </h3>
                {sixesLoading ? (
                  <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-rose-500/30 border-t-rose-500 rounded-full animate-spin" /></div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {mostSixes?.map((player: any, idx: number) => (
                      <div 
                        key={idx} 
                        onClick={() => navigate(`/players/${player.player_id}`)}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-rose-50 dark:hover:bg-rose-900/20 border border-transparent hover:border-rose-200 dark:hover:border-rose-800/50 cursor-pointer transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 shadow-sm flex items-center justify-center font-bold text-rose-600 dark:text-rose-400">
                            {idx + 1}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{player.player}</p>
                            <p className="text-xs text-slate-500">{player.team}</p>
                          </div>
                        </div>
                        <div className="font-bold text-rose-600 dark:text-rose-400">{player.sixes} Sixes</div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>

              <GlassCard className="p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                  <Activity className="w-5 h-5" /> Most Dot Balls Bowled {season !== 'All' ? `(${season})` : ''}
                </h3>
                {dotsLoading ? (
                  <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" /></div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {mostDotBalls?.map((player: any, idx: number) => (
                      <div 
                        key={idx} 
                        onClick={() => navigate(`/players/${player.player_id}`)}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 border border-transparent hover:border-indigo-200 dark:hover:border-indigo-800/50 cursor-pointer transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 shadow-sm flex items-center justify-center font-bold text-indigo-600 dark:text-indigo-400">
                            {idx + 1}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{player.player}</p>
                            <p className="text-xs text-slate-500">{player.team}</p>
                          </div>
                        </div>
                        <div className="font-bold text-indigo-600 dark:text-indigo-400">{player.dot_balls} Dots</div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
              <GlassCard className="p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-amber-500 dark:text-amber-400">
                  <Zap className="w-5 h-5" /> Most Fours Hit {season !== 'All' ? `(${season})` : ''}
                </h3>
                {foursLoading ? (
                  <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-amber-500/30 border-t-amber-500 rounded-full animate-spin" /></div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {mostFours?.map((player: any, idx: number) => (
                      <div 
                        key={idx} 
                        onClick={() => navigate(`/players/${player.player_id}`)}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-amber-50 dark:hover:bg-amber-900/20 border border-transparent hover:border-amber-200 dark:hover:border-amber-800/50 cursor-pointer transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 shadow-sm flex items-center justify-center font-bold text-amber-500 dark:text-amber-400">
                            {idx + 1}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{player.player}</p>
                            <p className="text-xs text-slate-500">{player.team}</p>
                          </div>
                        </div>
                        <div className="font-bold text-amber-500 dark:text-amber-400">{player.fours} Fours</div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>

              <GlassCard className="p-6">
                <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-teal-600 dark:text-teal-400">
                  <Shield className="w-5 h-5" /> Lowest Economy Rate {season !== 'All' ? `(${season})` : ''}
                </h3>
                {ecoLoading ? (
                  <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-teal-500/30 border-t-teal-500 rounded-full animate-spin" /></div>
                ) : (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                    {lowestEconomy?.map((player: any, idx: number) => (
                      <div 
                        key={idx} 
                        onClick={() => navigate(`/players/${player.player_id}`)}
                        className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-teal-50 dark:hover:bg-teal-900/20 border border-transparent hover:border-teal-200 dark:hover:border-teal-800/50 cursor-pointer transition-all"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-white dark:bg-slate-700 shadow-sm flex items-center justify-center font-bold text-teal-600 dark:text-teal-400">
                            {idx + 1}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-800 dark:text-slate-200">{player.player}</p>
                            <p className="text-xs text-slate-500">{player.team}</p>
                          </div>
                        </div>
                        <div className="font-bold text-teal-600 dark:text-teal-400">{player.economy.toFixed(2)}</div>
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            </div>
          </motion.div>
        );
      case 'teams':
        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
            <BarChartWidget 
              title="Most Trophies (Historical)" 
              data={mostTrophiesData} 
              xKey="team" 
              yKey="trophies" 
              isLoading={champLoading}
              onChartClick={handleChartClick}
              colorByTeam={true}
              tooltipFormatter={(value) => {
                return [`${value} Trophies`, 'Total Trophies'];
              }}
            />
            
            <GlassCard className="p-6">
              <h3 className="text-lg font-bold mb-6 flex items-center gap-2 text-yellow-600 dark:text-yellow-500">
                <Trophy className="w-5 h-5" /> IPL Champions Timeline
              </h3>
              {champLoading ? (
                <div className="flex justify-center p-8"><div className="w-8 h-8 border-4 border-yellow-500/30 border-t-yellow-500 rounded-full animate-spin" /></div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                  {champions?.map((champ: any) => (
                    <div 
                      key={champ.season} 
                      onClick={() => navigate(`/teams/${champ.team_id}`)}
                      className="flex flex-col items-center justify-center p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-yellow-50 dark:hover:bg-yellow-900/20 border border-transparent hover:border-yellow-200 dark:hover:border-yellow-800/50 cursor-pointer transition-all text-center group"
                    >
                      <span className="text-xs font-bold text-slate-400 dark:text-slate-500 mb-2">{champ.season}</span>
                      <div className="w-12 h-12 flex items-center justify-center bg-white dark:bg-slate-700 rounded-full shadow-sm mb-2 group-hover:scale-110 transition-transform p-2">
                        <img src={getTeamLogo(champ.champion)} alt={champ.champion} className="w-full h-full object-contain" />
                      </div>
                      <span className="font-semibold text-sm text-slate-800 dark:text-slate-200 line-clamp-2">{champ.champion}</span>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </motion.div>
        );
      case 'analysis':
        return (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
               <BarChartWidget 
                title={`Powerplay Runs (Avg) ${season !== 'All' ? `(${season})` : ''}`} 
                data={powerplay?.map((p: any) => ({ ...p, team_id: p.team_id })) || []} 
                xKey="team" 
                yKey="avg_powerplay_runs" 
                isLoading={ppLoading}
                onChartClick={handleChartClick}
                colorByTeam={true}
                tooltipFormatter={(value) => [`${Math.round(Number(value) * 10) / 10} Runs`, 'Avg Runs']}
              />
              <BarChartWidget 
                title={`Death Over Runs (Avg) ${season !== 'All' ? `(${season})` : ''}`} 
                data={deathOvers?.map((d: any) => ({ ...d, team_id: d.team_id })) || []} 
                xKey="team" 
                yKey="avg_death_overs_runs" 
                isLoading={deathLoading}
                onChartClick={handleChartClick}
                colorByTeam={true}
                tooltipFormatter={(value) => [`${Math.round(Number(value) * 10) / 10} Runs`, 'Avg Runs']}
              />
            </div>
            
            <BarChartWidget 
              title={`Overall Run Rate ${season !== 'All' ? `(${season})` : ''}`} 
              data={runRates || []} 
              xKey="team" 
              yKey="run_rate" 
              isLoading={rrLoading}
              onChartClick={handleChartClick}
              colorByTeam={true}
            />
          </motion.div>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Statistics Hub</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Deep dive into players, teams, and match analytics.</p>
        </div>
        
        <div className="w-full md:w-48 relative z-50">
          <CustomSelect
            value={season}
            onChange={(val) => setSeason(val)}
            className="w-full bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border border-slate-300 dark:border-slate-700 p-2.5 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500"
            placeholder="All Seasons"
            options={[
              { value: 'All', label: 'All-Time' },
              ...(seasons?.map((s: string) => ({ value: s, label: s })) || [])
            ]}
          />
        </div>
      </div>

      <div className="flex overflow-x-auto custom-scrollbar pb-2">
        <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800/50 rounded-xl">
          <button
            onClick={() => setActiveTab('players')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
              activeTab === 'players' 
                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Users className="w-4 h-4" /> Player Records
          </button>
          <button
            onClick={() => setActiveTab('teams')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
              activeTab === 'teams' 
                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Trophy className="w-4 h-4" /> Team Records
          </button>
          <button
            onClick={() => setActiveTab('analysis')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 whitespace-nowrap ${
              activeTab === 'analysis' 
                ? 'bg-white dark:bg-slate-700 text-emerald-600 dark:text-emerald-400 shadow-sm' 
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Activity className="w-4 h-4" /> Match Analysis
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {renderTabContent()}
      </AnimatePresence>
    </div>
  );
}
