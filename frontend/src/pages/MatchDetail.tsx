import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState, useMemo, useEffect, useRef } from 'react';
import { ArrowLeft, Calendar, MapPin, Trophy, Activity, Swords, History } from 'lucide-react';
import api from '../utils/api';
import { GlassCard } from '../components/ui/GlassCard';
import { CricketTimelineWidget } from '../components/charts/CricketTimelineWidget';
import { getTeamLogo } from '../utils/teamLogos';
import { getTeamColor } from '../utils/teamColors';
import { motion } from 'framer-motion';

export default function MatchDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'inning1' | 'inning2' | 'timeline' | 'h2h'>('inning1');
  const topRef = useRef<HTMLDivElement>(null);

  // Scroll to top when match ID changes
  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [id]);

  const { data: summary } = useQuery({
    queryKey: ['matchSummary', id],
    queryFn: async () => (await api.get(`/api/matches/${id}`)).data,
    enabled: !!id
  });

  const { data: scorecard, isLoading: scoreLoading } = useQuery({
    queryKey: ['matchScorecard', id],
    queryFn: async () => (await api.get(`/api/matches/${id}/scorecard`)).data,
    enabled: !!id
  });

  const { data: timeline, isLoading: timeLoading } = useQuery({
    queryKey: ['matchTimeline', id],
    queryFn: async () => (await api.get(`/api/matches/${id}/timeline`)).data,
    enabled: !!id
  });

  const { data: pastMatchups } = useQuery({
    queryKey: ['matchPastMatchups', id],
    queryFn: async () => (await api.get(`/api/matches/${id}/past-matchups`)).data,
    enabled: !!id
  });

  if (!summary) return (
    <div className="flex justify-center py-20 text-emerald-500">
      <div className="animate-pulse text-lg font-semibold">Loading Match...</div>
    </div>
  );

  const renderBatting = (inningNum: number) => {
    const batData = scorecard?.batting?.[inningNum] || [];
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-slate-700 dark:text-slate-300">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-800/50">
            <tr>
              <th className="px-4 py-3">Batter</th>
              <th className="px-4 py-3">Dismissal</th>
              <th className="px-4 py-3 text-right">R</th>
              <th className="px-4 py-3 text-right">B</th>
              <th className="px-4 py-3 text-right">4s</th>
              <th className="px-4 py-3 text-right">6s</th>
              <th className="px-4 py-3 text-right">SR</th>
            </tr>
          </thead>
          <tbody>
            {batData.map((b: any, idx: number) => (
              <tr key={idx} className="border-b border-emerald-200/50 dark:border-emerald-800/30 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                  <Link to={`/players/${b.batter_id}`} className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                    {b.batter}
                  </Link>
                </td>
                <td className="px-4 py-3 text-slate-500 text-xs">{b.dismissal}</td>
                <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-slate-100">{b.runs}</td>
                <td className="px-4 py-3 text-right">{b.balls}</td>
                <td className="px-4 py-3 text-right">{b.fours}</td>
                <td className="px-4 py-3 text-right">{b.sixes}</td>
                <td className="px-4 py-3 text-right">{b.strike_rate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const renderBowling = (inningNum: number) => {
    const bowlData = scorecard?.bowling?.[inningNum] || [];
    return (
      <div className="overflow-x-auto mt-6">
        <table className="w-full text-sm text-left text-slate-700 dark:text-slate-300">
          <thead className="text-xs text-slate-500 uppercase bg-slate-50 dark:bg-slate-800/50">
            <tr>
              <th className="px-4 py-3">Bowler</th>
              <th className="px-4 py-3 text-right">O</th>
              <th className="px-4 py-3 text-right">R</th>
              <th className="px-4 py-3 text-right">W</th>
              <th className="px-4 py-3 text-right">ECON</th>
              <th className="px-4 py-3 text-right">WD</th>
              <th className="px-4 py-3 text-right">NB</th>
            </tr>
          </thead>
          <tbody>
            {bowlData.map((b: any, idx: number) => (
              <tr key={idx} className="border-b border-emerald-200/50 dark:border-emerald-800/30 hover:bg-slate-50 dark:hover:bg-slate-800/50">
                <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                  <Link to={`/players/${b.bowler_id}`} className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                    {b.bowler}
                  </Link>
                </td>
                <td className="px-4 py-3 text-right">{b.overs}</td>
                <td className="px-4 py-3 text-right">{b.runs}</td>
                <td className="px-4 py-3 text-right font-bold text-emerald-600 dark:text-emerald-400">{b.wickets}</td>
                <td className="px-4 py-3 text-right">{b.economy}</td>
                <td className="px-4 py-3 text-right">{b.wides}</td>
                <td className="px-4 py-3 text-right">{b.noballs}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const getTimelineData = () => {
    if (!timeline) return [];
    const maxOvers = Math.max(timeline[1]?.length || 0, timeline[2]?.length || 0);
    const chartData = [];
    for (let i = 0; i < maxOvers; i++) {
      const in1 = timeline[1]?.[i];
      const in2 = timeline[2]?.[i];
      
      chartData.push({
        over: `Over ${i + 1}`,
        inning1_score: in1 ? in1.total_score : (timeline[1]?.[timeline[1].length - 1]?.total_score || 0),
        inning2_score: in2 ? in2.total_score : (timeline[2]?.[timeline[2].length - 1]?.total_score || null),
        
        inning1_wickets: in1 ? in1.wickets_in_over : 0,
        inning2_wickets: in2 ? in2.wickets_in_over : 0,
        
        inning1_runs_in_over: in1 ? in1.runs_in_over : 0,
        inning2_runs_in_over: in2 ? in2.runs_in_over : 0,
        
        inning1_total_wickets: in1 ? in1.total_wickets : (timeline[1]?.[timeline[1].length - 1]?.total_wickets || 0),
        inning2_total_wickets: in2 ? in2.total_wickets : (timeline[2]?.[timeline[2].length - 1]?.total_wickets || 0),
      });
    }
    return chartData;
  };

  return (
    <div className="space-y-6 pb-12" ref={topRef}>
      {/* Header */}
      <div className="flex items-center gap-4 mb-2">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
          <ArrowLeft className="w-5 h-5 text-slate-500" />
        </button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Match Centre</h1>
        </div>
      </div>

      {/* Match Summary Card */}
      <GlassCard className="relative overflow-hidden p-6 md:p-8 min-h-[420px] md:min-h-0 md:h-[320px] flex flex-col justify-center">
        {/* Background Logos */}
        <div className="absolute inset-y-0 left-0 w-1/2 flex items-center justify-start pointer-events-none overflow-hidden z-0">
          <motion.img 
            src={getTeamLogo(summary.team1_name)} 
            className="h-[120%] w-auto max-w-none opacity-20 -translate-x-1/2 mix-blend-multiply dark:mix-blend-screen" 
            style={{ WebkitMaskImage: 'linear-gradient(to right, black 20%, transparent 100%)', maskImage: 'linear-gradient(to right, black 20%, transparent 100%)' }}
            alt=""
            animate={{ y: [-15, 15, -15] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        <div className="absolute inset-y-0 right-0 w-1/2 flex items-center justify-end pointer-events-none overflow-hidden z-0">
          <motion.img 
            src={getTeamLogo(summary.team2_name)} 
            className="h-[120%] w-auto max-w-none opacity-20 translate-x-1/2 mix-blend-multiply dark:mix-blend-screen" 
            style={{ WebkitMaskImage: 'linear-gradient(to left, black 20%, transparent 100%)', maskImage: 'linear-gradient(to left, black 20%, transparent 100%)' }}
            alt=""
            animate={{ y: [-15, 15, -15] }}
            transition={{ duration: 8, repeat: Infinity, ease: "easeInOut", delay: 1 }}
          />
        </div>

        <div className="relative z-10 flex flex-col md:flex-row justify-between items-center gap-6">
          
          {/* Team 1 */}
          <div className="flex-1 flex flex-col items-center w-full text-center">
            <Link to={`/teams/${summary.team1_id}`} className="group flex flex-col items-center gap-1 w-full">
              <img src={getTeamLogo(summary.team1_name)} className="w-20 h-20 md:w-28 md:h-28 object-contain group-hover:scale-110 transition-transform drop-shadow-md" alt={summary.team1_name} />
              <h2 className="text-xl md:text-2xl lg:text-3xl font-black text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 transition-colors drop-shadow-sm leading-tight text-balance">
                {summary.team1_name}
              </h2>
            </Link>
          </div>

          {/* Center Details */}
          <div className="flex-none flex flex-col items-center justify-center text-center max-w-sm px-4">
            <div className="inline-block px-4 py-1.5 mb-4 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-xs font-black tracking-widest uppercase shadow-sm border border-emerald-200/50 dark:border-emerald-700/30">
               {summary.match_type}
            </div>
            
            <div className="text-slate-300 dark:text-slate-600 font-black text-3xl mb-4 italic">VS</div>
            
            <div className="flex flex-col items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-300 mb-6 font-medium">
              <span className="flex items-center gap-2"><Calendar className="w-4 h-4 text-emerald-500" /> {summary.date} ({summary.season})</span>
              <span className="text-center">{summary.venue_name}, {summary.city}</span>
            </div>
            
            <div className="bg-white/80 dark:bg-slate-900/60 p-5 rounded-2xl border border-white/50 dark:border-slate-700/50 shadow-md backdrop-blur-md w-full">
              <div className="flex items-center justify-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold mb-2 text-lg">
                <Trophy className="w-5 h-5" />
                <span>{summary.winner || 'No Result'}</span>
              </div>
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                {summary.win_by_runs ? `Won by ${summary.win_by_runs} runs` : ''}
                {summary.win_by_wickets ? `Won by ${summary.win_by_wickets} wickets` : ''}
              </p>
              <p className="text-xs text-slate-500 font-medium">
                Toss: {summary.toss_winner} elected to {summary.toss_decision}
              </p>
            </div>
          </div>

          {/* Team 2 */}
          <div className="flex-1 flex flex-col items-center w-full text-center">
            <Link to={`/teams/${summary.team2_id}`} className="group flex flex-col items-center gap-1 w-full">
              <img src={getTeamLogo(summary.team2_name)} className="w-20 h-20 md:w-28 md:h-28 object-contain group-hover:scale-110 transition-transform drop-shadow-md" alt={summary.team2_name} />
              <h2 className="text-xl md:text-2xl lg:text-3xl font-black text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 transition-colors drop-shadow-sm leading-tight text-balance">
                {summary.team2_name}
              </h2>
            </Link>
          </div>
          
        </div>
      </GlassCard>


      {/* Innings Summary Mini Cards */}
      {scorecard?.innings && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2].map((inning) => {
            const data = scorecard.innings[inning];
            if (!data) return null;
            return (
              <GlassCard key={inning} className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <Link to={`/teams/${data.team === summary.team1_name ? summary.team1_id : summary.team2_id}`} className="hover:scale-110 transition-transform">
                     <img src={getTeamLogo(data.team)} className="w-8 h-8 object-contain" alt={data.team} />
                   </Link>
                   <div>
                     <div className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Innings {inning}</div>
                     <Link to={`/teams/${data.team === summary.team1_name ? summary.team1_id : summary.team2_id}`} className="font-bold text-slate-800 dark:text-slate-100 hover:text-emerald-600 transition-colors">
                       {data.team}
                     </Link>
                   </div>
                </div>
                <div className="text-right">
                   <div className="text-2xl font-black text-slate-800 dark:text-white">
                     {data.runs}<span className="text-base font-medium text-slate-500 dark:text-slate-400">/{data.wickets}</span>
                   </div>
                   <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                     {data.overs} Overs &bull; {data.extras} Extras
                   </div>
                </div>
              </GlassCard>
            )
          })}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-emerald-200 dark:border-emerald-800/50">
        <button
          className={`px-6 py-3 font-medium text-sm focus:outline-none transition-colors border-b-2 ${
            activeTab === 'inning1' 
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' 
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
          onClick={() => setActiveTab('inning1')}
        >
          {scorecard?.innings?.[1] ? `1st Innings (${scorecard.innings[1].runs}/${scorecard.innings[1].wickets})` : '1st Innings'}
        </button>
        <button
          className={`px-6 py-3 font-medium text-sm focus:outline-none transition-colors border-b-2 ${
            activeTab === 'inning2' 
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' 
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
          onClick={() => setActiveTab('inning2')}
        >
          {scorecard?.innings?.[2] ? `2nd Innings (${scorecard.innings[2].runs}/${scorecard.innings[2].wickets})` : '2nd Innings'}
        </button>
        <button
          className={`px-6 py-3 font-medium text-sm focus:outline-none transition-colors border-b-2 ${
            activeTab === 'timeline' 
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' 
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
          onClick={() => setActiveTab('timeline')}
        >
          <span className="flex items-center gap-2"><Activity className="w-4 h-4"/> Timeline</span>
        </button>
        <button
          className={`px-6 py-3 font-medium text-sm focus:outline-none transition-colors border-b-2 ${
            activeTab === 'h2h' 
              ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400' 
              : 'border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
          }`}
          onClick={() => setActiveTab('h2h')}
        >
          <span className="flex items-center gap-2"><Swords className="w-4 h-4"/> Head-to-Head</span>
        </button>
      </div>

      {/* Tab Content */}
      <GlassCard className="p-0 overflow-hidden">
        {['inning1', 'inning2'].map((tabName, index) => {
          const inningNum = index + 1;
          if (activeTab !== tabName) return null;
          const fowList = scorecard?.fow?.[inningNum] || [];
          return (
            <div key={tabName} className="p-6">
              <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-4">
                {scorecard?.innings?.[inningNum]?.team || 'Batting'} Innings
              </h3>
              {scoreLoading ? <div className="animate-pulse h-64 bg-slate-100 dark:bg-slate-800 rounded-lg"></div> : (
                <>
                  {renderBatting(inningNum)}
                  
                  {fowList.length > 0 && (
                    <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-slate-200 dark:border-slate-700/50">
                      <h4 className="font-semibold text-xs text-slate-500 uppercase tracking-wider mb-2">Fall of Wickets</h4>
                      <div className="flex flex-wrap gap-2 text-sm text-slate-700 dark:text-slate-300">
                        {fowList.map((f: any, i: number) => (
                           <span key={i}>
                             <span className="font-bold">{f.score}-{f.wicket_num}</span> 
                             <span className="text-xs text-slate-500 ml-1">
                               (
                               {f.player_out_id ? (
                                 <Link to={`/players/${f.player_out_id}`} className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors">
                                   {f.player_out}
                                 </Link>
                               ) : (
                                 f.player_out
                               )}
                               , {f.over}.{f.ball}
                               )
                             </span>
                           </span>
                        )).reduce((prev: any, curr: any) => [prev, <span key={'sep'+Math.random()} className="mx-1 text-slate-300 dark:text-slate-600">|</span>, curr])}
                      </div>
                    </div>
                  )}

                  {renderBowling(inningNum)}
                </>
              )}
            </div>
          )
        })}

        {activeTab === 'timeline' && (
          <div className="p-6">
            <CricketTimelineWidget 
              title="Over-by-Over Score Progression"
              data={getTimelineData()}
              team1={scorecard?.innings?.[1]?.team || "Team 1"}
              team2={scorecard?.innings?.[2]?.team || "Team 2"}
              isLoading={timeLoading}
            />
          </div>
        )}

        {activeTab === 'h2h' && pastMatchups && (
          <div className="p-6">
            <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 mb-6 flex items-center gap-2">
              <History className="w-5 h-5 text-emerald-500" /> Past Encounters
            </h3>
            
            {(() => {
              const team1 = summary.team1_name;
              const team2 = summary.team2_name;
              const t1Color = getTeamColor(team1);
              const t2Color = getTeamColor(team2);
              
              let t1Wins = 0;
              let t2Wins = 0;
              let ties = 0;
              
              pastMatchups.forEach((m: any) => {
                if (m.winner === team1) t1Wins++;
                else if (m.winner === team2) t2Wins++;
                else ties++;
              });
              
              const total = pastMatchups.length;
              const t1Perc = total ? (t1Wins / total) * 100 : 0;
              const t2Perc = total ? (t2Wins / total) * 100 : 0;
              
              return (
                <div className="space-y-8">
                  {/* Visual Win Ratio Bar */}
                  <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200/50 dark:border-slate-700/50">
                    <div className="flex justify-between items-end mb-4">
                      <div className="flex flex-col gap-1">
                         <div className="flex items-center gap-2">
                            <img src={getTeamLogo(team1)} alt={team1} className="w-6 h-6 object-contain" />
                            <span className="font-bold text-slate-900 dark:text-white">{team1}</span>
                         </div>
                         <span className="text-2xl font-black text-slate-900 dark:text-white">{t1Wins} Wins</span>
                      </div>
                      
                      {ties > 0 && (
                        <div className="text-center flex flex-col items-center">
                          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Ties / No Result</span>
                          <span className="text-lg font-bold text-slate-500">{ties}</span>
                        </div>
                      )}
                      
                      <div className="flex flex-col gap-1 text-right items-end">
                         <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">{team2}</span>
                            <img src={getTeamLogo(team2)} alt={team2} className="w-6 h-6 object-contain" />
                         </div>
                         <span className="text-2xl font-black text-slate-900 dark:text-white">{t2Wins} Wins</span>
                      </div>
                    </div>
                    
                    {/* The Bar */}
                    <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-700 shadow-inner">
                      {t1Perc > 0 && <div className="h-full transition-all duration-1000" style={{ width: `${t1Perc}%`, backgroundColor: t1Color }} />}
                      {t2Perc > 0 && <div className="h-full transition-all duration-1000" style={{ width: `${t2Perc}%`, backgroundColor: t2Color }} />}
                    </div>
                    <div className="text-center mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                      Total Matches Played: {total}
                    </div>
                  </div>

                  {/* All Encounters */}
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-3 uppercase tracking-wider">Recent Matches</h4>
                    {pastMatchups.length > 0 ? (
                      <div className="flex flex-col gap-2">
                        {pastMatchups.map((m: any) => {
                          const winnerColor = m.winner ? getTeamColor(m.winner) : '#64748b'; // slate-500 for ties
                          return (
                          <div 
                            key={m.id} 
                            onClick={() => { navigate(`/matches/${m.id}`); window.scrollTo(0, 0); }}
                            className="flex items-center justify-between p-4 rounded-xl border border-slate-200/50 dark:border-slate-700/50 hover:opacity-80 cursor-pointer transition-all hover:scale-[1.01]"
                            style={{
                              background: `linear-gradient(to right, ${winnerColor}25, ${winnerColor}05)`
                            }}
                          >
                            <div className="flex flex-col">
                              <span className="text-xs font-medium text-slate-500 mb-1 flex items-center gap-1">
                                <Calendar className="w-3 h-3" /> {new Date(m.date).getFullYear()} &bull; {m.match_type}
                              </span>
                              <span className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                                {m.winner ? `${m.winner} won` : 'Match Tied / No Result'}
                              </span>
                            </div>
                            {m.winner && (
                              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 text-right">
                                {m.win_by_runs ? `by ${m.win_by_runs} runs` : `by ${m.win_by_wickets} wickets`}
                              </div>
                            )}
                          </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 text-center text-sm text-slate-500">
                        No previous encounters found in the database.
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
