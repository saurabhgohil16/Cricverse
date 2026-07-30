import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState, useEffect } from 'react';
import { ArrowLeft, User, Users, Activity, Target, Crosshair, Zap, Filter, Globe, Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import api from '../utils/api';
import { StatCard } from '../components/ui/StatCard';
import { GlassCard } from '../components/ui/GlassCard';

import { BarChartWidget } from '../components/charts/BarChartWidget';
import { CustomSelect } from '../components/ui/CustomSelect';
import { getPlayerCountry } from '../utils/playerDetails';
import { getTeamLogo, TEAM_CAPTAINS, getTeamShortId } from '../utils/teamLogos';

export default function PlayerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [season, setSeason] = useState('All');
  const [viewMode, setViewMode] = useState<'batting' | 'bowling'>('batting');

  // Fetch Player Info
  const { data: player } = useQuery({
    queryKey: ['player', id],
    queryFn: async () => (await api.get(`/api/players/${id}`)).data
  });

  useEffect(() => {
    if (player?.role) {
      if (player.role === 'Bowler') {
        setViewMode('bowling');
      } else {
        setViewMode('batting');
      }
    }
  }, [player?.role]);

  // Fetch Analysis
  const { data: analysis, isLoading: analysisLoading } = useQuery({
    queryKey: ['playerAnalysis', id, season],
    queryFn: async () => (await api.get(`/api/players/${id}/analysis?season=${season}`)).data,
    enabled: !!id
  });

  // Fetch Seasons for filter
  const { data: seasons } = useQuery({
    queryKey: ['seasons'],
    queryFn: async () => (await api.get('/api/seasons')).data
  });

  const getBattingChartData = () => {
    if (!analysis?.trend) return [];
    
    if (season === 'All') {
      // Aggregate by season
      const seasonData: Record<string, {runs: number, balls: number, team: string}> = {};
      analysis.trend.forEach((match: any) => {
        const s = match.season;
        if (!seasonData[s]) seasonData[s] = { runs: 0, balls: 0, team: match.team };
        seasonData[s].runs += match.runs;
        seasonData[s].balls += match.balls || 0;
      });
      
      return Object.keys(seasonData).map(s => {
        const d = seasonData[s];
        const sr = d.balls > 0 ? (d.runs / d.balls) * 100 : 0;
        return {
          label: s,
          team: d.team,
          runs: d.runs,
          strike_rate: Math.round(sr * 100) / 100
        };
      }).sort((a, b) => a.label.localeCompare(b.label));
    }
    
    // Match by match for specific season
    return analysis.trend.map((match: any, idx: number) => ({
      label: `Match ${idx + 1}`,
      team: match.team,
      runs: match.runs,
      strike_rate: match.strike_rate
    }));
  };

  const getBowlingChartData = () => {
    if (!analysis?.bowling_trend) return [];
    
    if (season === 'All') {
      // Aggregate by season
      const seasonData: Record<string, {wickets: number, runs_conceded: number, legal_balls: number, team: string}> = {};
      analysis.bowling_trend.forEach((match: any) => {
        const s = match.season;
        if (!seasonData[s]) seasonData[s] = { wickets: 0, runs_conceded: 0, legal_balls: 0, team: match.team };
        seasonData[s].wickets += match.wickets || 0;
        seasonData[s].runs_conceded += match.runs_conceded || 0;
        seasonData[s].legal_balls += match.legal_balls || 0;
      });
      
      return Object.keys(seasonData).map(s => {
        const d = seasonData[s];
        const overs = d.legal_balls / 6.0;
        const eco = overs > 0 ? d.runs_conceded / overs : 0;
        return {
          label: s,
          team: d.team,
          wickets: d.wickets,
          economy: Math.round(eco * 100) / 100
        };
      }).sort((a, b) => a.label.localeCompare(b.label));
    }
    
    // Match by match for specific season
    return analysis.bowling_trend.map((match: any, idx: number) => ({
      label: `Match ${idx + 1}`,
      team: match.team,
      wickets: match.wickets,
      economy: match.economy
    }));
  };

  const customTooltipFormatter = (value: any, name: any, props: any) => {
    const team = props.payload.team;
    const shortTeam = team ? getTeamShortId(team).toUpperCase() : '';
    const formattedName = name === 'strike_rate' ? 'Strike Rate' : name.charAt(0).toUpperCase() + name.slice(1);
    return [
      shortTeam ? `${value} (${shortTeam})` : value,
      formattedName
    ] as [any, string];
  };

  if (!player) return null;

  const isCaptain = Object.values(TEAM_CAPTAINS).includes(player.name);

  return (
    <>
      {/* Team Background */}
      {player.team && (
        <div className="fixed top-0 right-0 h-screen w-full md:w-1/2 pointer-events-none z-0 flex justify-end opacity-30 dark:opacity-20">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
          >
            <motion.img 
              src={getTeamLogo(player.team)} 
              alt="Team Background" 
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
      )}

    <div className="space-y-6 pb-12 relative z-10">
      <div className="flex items-center gap-4 mb-6 relative z-20">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </button>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">{player.name}</h1>
            {isCaptain && (
              <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-100 dark:bg-amber-900/30 rounded-full border border-amber-200 dark:border-amber-700/50">
                <Shield className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider">Captain</span>
              </div>
            )}
          </div>
          <p className="text-slate-500 dark:text-slate-400 mt-1">{player?.team || 'Unknown Team'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Profile Sidebar (With placeholders for missing dataset info) */}
        <div className="lg:col-span-1 space-y-6">
          <GlassCard className="flex flex-col items-center p-6 text-center">
            <div className="w-24 h-24 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
              <User className="w-12 h-12 text-slate-400" />
            </div>
            <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100">{player.name}</h2>
            
            <div className="w-full mt-6 space-y-4">
              <div className="flex items-center justify-between text-sm border-b border-emerald-200 dark:border-emerald-800/50 pb-2">
                <div className="flex items-center gap-2 text-slate-500">
                  <Globe className="w-4 h-4" /> Country
                </div>
                <span className="font-semibold text-slate-700 dark:text-slate-300">{getPlayerCountry(player.name)}</span>
              </div>
              <div className="flex items-center justify-between text-sm pb-2">
                <div className="flex items-center gap-2 text-slate-500">
                  <Target className="w-4 h-4" /> Role
                </div>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {player.role || 'Unknown'}
                </span>
              </div>
            </div>
          </GlassCard>

          {/* Season Filter */}
          <GlassCard className="p-4 relative z-50 !overflow-visible">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
              <Filter className="w-4 h-4" /> Filter by Season
            </h3>
            <CustomSelect
              value={season}
              onChange={(val) => setSeason(val)}
              className="w-full bg-emerald-50/50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50 rounded-lg p-2.5 outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
              placeholder="Overall Career"
              options={[
                { value: 'All', label: 'Overall Career' },
                ...(seasons?.map((s: string) => ({ value: s, label: s })) || [])
              ]}
            />
          </GlassCard>

          {/* Past Teams List */}
          {player?.past_teams && player.past_teams.length > 0 && (
            <GlassCard className="p-4 mt-6">
              <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-2">
                <Users className="w-4 h-4" /> Past Teams
              </h3>
              <div className="space-y-2">
                {player.past_teams.map((teamData: any, idx: number) => {
                  const teamName = teamData.team;
                  const teamLogo = getTeamLogo(getTeamShortId(teamName));
                  const yearsText = teamData.first_season === teamData.last_season 
                    ? teamData.first_season 
                    : `${teamData.first_season} - ${teamData.last_season}`;
                    
                  return (
                    <div key={idx} className="flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/50">
                      <div className="w-8 h-8 rounded-full bg-white dark:bg-slate-700 p-1 flex items-center justify-center shadow-sm">
                        <img src={teamLogo} alt={teamName} className="w-6 h-6 object-contain" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {teamName}
                        </span>
                        <span className="text-xs text-slate-500">
                          {yearsText}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </GlassCard>
          )}
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-3 space-y-6">

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard 
              title="Runs" 
              value={analysisLoading ? '...' : analysis?.runs || 0} 
              icon={Target} 
            />
            <StatCard 
              title="Highest Score" 
              value={analysisLoading ? '...' : analysis?.highest_score || 0} 
              icon={Activity} 
            />
            <StatCard 
              title="Average" 
              value={analysisLoading ? '...' : analysis?.average || 0} 
              icon={Crosshair} 
            />
            <StatCard 
              title="Strike Rate" 
              value={analysisLoading ? '...' : analysis?.strike_rate || 0} 
              icon={Zap} 
            />
            <StatCard 
              title="Wickets" 
              value={analysisLoading ? '...' : analysis?.wickets || 0} 
              icon={Target} 
            />
            <StatCard 
              title="Economy" 
              value={analysisLoading ? '...' : analysis?.economy || 0} 
              icon={Activity} 
            />
          </div>

          <div className="flex justify-end mt-[-1.5rem] mb-2 relative z-10 pr-4">
            <div className="inline-flex bg-white/40 dark:bg-slate-800/60 p-1 rounded-xl backdrop-blur-md shadow-sm border border-white/50 dark:border-slate-700/50">
              <button
                onClick={() => setViewMode('batting')}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                  viewMode === 'batting' 
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50'
                }`}
              >
                Bat
              </button>
              <button
                onClick={() => setViewMode('bowling')}
                className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                  viewMode === 'bowling' 
                    ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-white/50 dark:hover:bg-slate-700/50'
                }`}
              >
                Bowl
              </button>
            </div>
          </div>

          {viewMode === 'batting' ? (
            <>
              <div className="grid grid-cols-1 mt-6">
                <BarChartWidget 
                  title={season === 'All' ? 'Runs per Year' : `Runs Trend (${season})`} 
                  data={getBattingChartData()} 
                  xKey="label" 
                  yKey="runs" 
                  isLoading={analysisLoading} 
                  colorByTeam={true}
                  tooltipFormatter={customTooltipFormatter}
                />
              </div>
              
              <div className="grid grid-cols-1 mt-6">
                <BarChartWidget 
                  title={season === 'All' ? 'Strike Rate per Year' : `Strike Rate Trend (${season})`} 
                  data={getBattingChartData()} 
                  xKey="label" 
                  yKey="strike_rate" 
                  isLoading={analysisLoading} 
                  colorByTeam={true}
                  tooltipFormatter={customTooltipFormatter}
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 mt-6">
                <BarChartWidget 
                  title={season === 'All' ? 'Wickets per Year' : `Wickets Trend (${season})`} 
                  data={getBowlingChartData()} 
                  xKey="label" 
                  yKey="wickets" 
                  isLoading={analysisLoading} 
                  colorByTeam={true}
                  tooltipFormatter={customTooltipFormatter}
                />
              </div>
              
              <div className="grid grid-cols-1 mt-6">
                <BarChartWidget 
                  title={season === 'All' ? 'Economy per Year' : `Economy Trend (${season})`} 
                  data={getBowlingChartData()} 
                  xKey="label" 
                  yKey="economy" 
                  isLoading={analysisLoading} 
                  colorByTeam={true}
                  tooltipFormatter={customTooltipFormatter}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
