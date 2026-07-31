import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, Activity, Trophy, Crosshair, Filter, Home, Map, Users } from 'lucide-react';
import api from '../utils/api';
import { StatCard } from '../components/ui/StatCard';
import { GlassCard } from '../components/ui/GlassCard';
import { BarChartWidget } from '../components/charts/BarChartWidget';
import { getTeamLogo, getTeamCaptain } from '../utils/teamLogos';
import { CustomSelect } from '../components/ui/CustomSelect';

export default function TeamDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [season, setSeason] = useState('All');
  const [venue, setVenue] = useState('All');

  // Fetch Team Info
  const { data: team } = useQuery({
    queryKey: ['team', id],
    queryFn: async () => (await api.get(`/api/teams/${id}`)).data
  });

  // Fetch Analysis
  const { data: analysis, isLoading: analysisLoading } = useQuery({
    queryKey: ['teamAnalysis', id, season, venue],
    queryFn: async () => (await api.get(`/api/teams/${id}/analysis?season=${season}&venue_id=${venue}`)).data,
    enabled: !!id
  });

  // Fetch Seasons for filter
  const { data: seasons } = useQuery({
    queryKey: ['seasons'],
    queryFn: async () => (await api.get('/api/seasons')).data
  });

  // Fetch Venues where this team has played
  const { data: venues } = useQuery({
    queryKey: ['teamVenues', id],
    queryFn: async () => (await api.get(`/api/teams/${id}/venues`)).data,
    enabled: !!id
  });

  if (!team) return null;

  return (
    <>
      {/* Team Logo Background */}
      <div className="fixed top-0 right-0 h-screen w-full md:w-1/2 pointer-events-none z-0 flex justify-end opacity-20 dark:opacity-10 overflow-hidden">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
        <motion.img 
          src={getTeamLogo(team.name)} 
          alt="Team Logo Background" 
          className="h-screen w-auto object-contain object-right translate-x-1/4"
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
      <div className="flex items-center gap-4 mb-2">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </button>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white dark:bg-slate-800 flex items-center justify-center p-2 shadow-sm border border-emerald-200 dark:border-emerald-800/50">
            <img 
              src={getTeamLogo(team.name)} 
              alt={team.name} 
              className="w-full h-full object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${team.name}&background=random&color=fff&rounded=true&bold=true`;
              }}
            />
          </div>
          <div>
            <div className="flex items-center gap-6 flex-wrap">
              <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">{team.name}</h1>
              
              {team.titles > 0 && team.championship_years && (
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  {team.championship_years.map((year: string) => (
                    <div key={year} className="flex flex-col items-center justify-center p-1.5 px-2 rounded-lg bg-yellow-500/10 border border-yellow-500/20">
                      <Trophy className="w-4 h-4 fill-yellow-500 text-yellow-500 drop-shadow-sm" />
                      <span className="text-[10px] font-bold text-yellow-600 dark:text-yellow-400 mt-1 leading-none">{year}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <p className="text-slate-500 dark:text-slate-400 mt-2">Deep Dive Analysis</p>
          </div>
        </div>
      </div>

      {/* Filters & Captain */}
      <div className="relative z-50 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-between gap-4 mb-6">
        <div className="flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 w-full sm:w-auto">
          <div className="w-full sm:w-auto">
            <CustomSelect 
            value={season}
            onChange={(val) => setSeason(val)}
            icon={<Filter className="w-4 h-4" />}
            className="w-full bg-white/40 dark:bg-slate-900/40 backdrop-blur-md border border-white/50 dark:border-slate-700/50 p-2 rounded-2xl shadow-sm sm:min-w-[150px]"
            options={[
              { value: 'All', label: 'All Seasons' },
              ...(seasons?.map((s: string) => ({ value: s, label: s })) || [])
            ]}
          />
          </div>
          <div className="w-full sm:w-auto">
            <CustomSelect 
            value={venue}
            onChange={(val) => setVenue(val)}
            icon={<Map className="w-4 h-4" />}
            className="w-full bg-white/40 dark:bg-slate-900/40 backdrop-blur-md border border-white/50 dark:border-slate-700/50 p-2 rounded-2xl shadow-sm sm:max-w-[200px]"
            options={[
              { value: 'All', label: 'All Venues' },
              ...(venues?.map((v: any) => ({ value: v.id, label: v.name })) || [])
            ]}
          />
          </div>
        </div>

        {/* Current Captain Block */}
        {(() => {
          const captainName = getTeamCaptain(team.name);
          const parts = captainName.split(' ');
          const lastName = parts[parts.length - 1];
          const captainPlayer = team.current_squad?.find((p: any) => 
            p.name.toLowerCase().includes(lastName.toLowerCase()) || 
            p.name.toLowerCase() === captainName.toLowerCase()
          );
          
          const CardContent = (
            <GlassCard className={`flex items-center gap-3 px-5 py-3 w-full sm:w-auto ${captainPlayer ? 'hover:scale-105 transition-transform cursor-pointer group' : ''}`} noPadding>
              <div className="w-10 h-10 rounded-full bg-emerald-100 dark:bg-emerald-900/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                <Users className="w-5 h-5" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Current Captain</span>
                <span className={`text-sm font-bold text-slate-800 dark:text-slate-100 ${captainPlayer ? 'group-hover:text-emerald-600 transition-colors' : ''}`}>
                  {captainName}
                </span>
              </div>
            </GlassCard>
          );

          return captainPlayer ? (
            <Link to={`/players/${captainPlayer.id}`} className="block">
              {CardContent}
            </Link>
          ) : (
            <div>{CardContent}</div>
          );
        })()}
      </div>

      {/* Primary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Matches" 
          value={analysisLoading ? '...' : analysis?.total_matches || 0} 
          icon={Activity} 
        />
        <StatCard 
          title="Wins" 
          value={analysisLoading ? '...' : analysis?.wins || 0} 
          icon={Trophy} 
        />
        <StatCard 
          title="Win Percentage" 
          value={analysisLoading ? '...' : `${analysis?.total_matches ? Math.round((analysis.wins / analysis.total_matches) * 100) : 0}%`} 
          icon={Crosshair} 
        />
        <StatCard 
          title="Highest Score" 
          value={analysisLoading ? '...' : analysis?.highest_score || 0} 
          icon={Activity} 
        />
      </div>

      {/* Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <GlassCard className="flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <Home className="w-6 h-6 text-emerald-500" />
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Home Record</h3>
          </div>
          <div className="flex justify-around text-center flex-1 items-center gap-2 flex-wrap py-2">
            <div className="min-w-[80px]">
              <p className="text-sm text-slate-500 mb-1">Matches</p>
              <p className="text-3xl sm:text-4xl font-bold">{analysis?.home_matches || 0}</p>
            </div>
            <div className="min-w-[80px]">
              <p className="text-sm text-slate-500 mb-1">Wins</p>
              <p className="text-3xl sm:text-4xl font-bold text-emerald-500">{analysis?.home_wins || 0}</p>
            </div>
            <div className="min-w-[80px]">
              <p className="text-sm text-slate-500 mb-1">Win %</p>
              <p className="text-3xl sm:text-4xl font-bold text-teal-500">
                {analysis?.home_matches ? Math.round((analysis.home_wins / analysis.home_matches) * 100) : 0}%
              </p>
            </div>
          </div>
        </GlassCard>
        
        <GlassCard className="flex flex-col">
          <div className="flex items-center gap-3 mb-6">
            <Map className="w-6 h-6 text-indigo-500" />
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Away Record</h3>
          </div>
          <div className="flex justify-around text-center flex-1 items-center gap-2 flex-wrap py-2">
            <div className="min-w-[80px]">
              <p className="text-sm text-slate-500 mb-1">Matches</p>
              <p className="text-3xl sm:text-4xl font-bold">{analysis?.away_matches || 0}</p>
            </div>
            <div className="min-w-[80px]">
              <p className="text-sm text-slate-500 mb-1">Wins</p>
              <p className="text-3xl sm:text-4xl font-bold text-emerald-500">{analysis?.away_wins || 0}</p>
            </div>
            <div className="min-w-[80px]">
              <p className="text-sm text-slate-500 mb-1">Win %</p>
              <p className="text-3xl sm:text-4xl font-bold text-teal-500">
                {analysis?.away_matches ? Math.round((analysis.away_wins / analysis.away_matches) * 100) : 0}%
              </p>
            </div>
          </div>
        </GlassCard>
      </div>

      {/* Trend Chart */}
      <div className="mt-6">
        <BarChartWidget 
          title="Scoring Trend (Runs per Match)" 
          data={analysis?.trend || []} 
          xKey="date" 
          yKey="runs" 
          isLoading={analysisLoading} 
          colorByResult={true}
        />
      </div>
      
      {/* Squad */}
      {team.current_squad && team.current_squad.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center gap-3 mb-6">
            <Users className="w-6 h-6 text-emerald-500" />
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100">Current Squad</h3>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {team.current_squad.map((player: any) => (
              <Link key={player.id} to={`/players/${player.id}`}>
                <GlassCard 
                  className="flex flex-col items-center justify-center text-center p-4 hover:-translate-y-1 transition-all duration-300 group h-full"
                  noPadding
                >
                  <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3 border border-emerald-100 dark:border-emerald-900 group-hover:border-emerald-400 transition-colors flex-shrink-0 flex items-center justify-center">
                    <img 
                      src={`https://ui-avatars.com/api/?name=${player.name}&background=random&color=fff&rounded=true&bold=true`}
                      alt={player.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 line-clamp-2">
                    {player.name}
                  </span>
                </GlassCard>
              </Link>
            ))}
          </div>
        </div>
      )}

      </div>
    </>
  );
}
