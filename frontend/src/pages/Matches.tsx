import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, MapPin, Calendar, Trophy, ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { CricketLoader } from '../components/ui/CricketLoader';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { getTeamLogo } from '../utils/teamLogos';
import { teamColors } from '../utils/teamColors';
import { CustomSelect } from '../components/ui/CustomSelect';

export default function Matches() {
  const navigate = useNavigate();
  const [matches, setMatches] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [season, setSeason] = useState('All');
  const [team, setTeam] = useState('All');
  const [matchType, setMatchType] = useState('All');
  const [sortBy, setSortBy] = useState('Newest');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setPage(1);
  }, [season, team, matchType, sortBy]);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setErrorMsg(null);
    
    const params = new URLSearchParams({
      page: page.toString(),
      size: '20',
      sort_by: sortBy
    });
    
    if (debouncedSearch) params.append('search', debouncedSearch);
    if (season !== 'All') params.append('season', season);
    if (team !== 'All') params.append('team', team);
    if (matchType !== 'All') params.append('match_type', matchType);

    api.get(`/api/matches?${params.toString()}`)
      .then(res => {
        if (isMounted) {
          setMatches(res.data.items);
          setTotal(res.data.total);
          setPages(res.data.pages);
          setLoading(false);
        }
      })
      .catch(err => {
        console.error(err);
        if (isMounted) {
          setLoading(false);
          setErrorMsg(err.message || String(err));
        }
      });

    return () => { isMounted = false; };
  }, [page, debouncedSearch, season, team, matchType, sortBy]);

  const seasons = ['All', '2026', '2025', '2024', '2023', '2022', '2021', '2020', '2019', '2018', '2017', '2016', '2015', '2014', '2013', '2012', '2011', '2010', '2009', '2008'];
  const sortOptions = ['Newest', 'Oldest', 'Highest Score', 'Lowest Score'];
  const matchTypeOptions = ['All', 'League Matches', 'Playoffs'];

  return (
    <>
      {/* IPL Background */}
      <div className="fixed top-0 right-0 h-screen w-full md:w-1/2 pointer-events-none z-0 flex justify-end opacity-50 dark:opacity-30">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1 }}
        >
        <motion.img 
          src="/assets/ipl.png" 
          alt="IPL Background" 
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

      <div className="space-y-6 relative z-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-6 rounded-3xl bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/40 dark:border-slate-700/50 shadow-lg shadow-emerald-900/5 relative z-50"
      >
        <div className="flex flex-col gap-6">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3">
                <Trophy className="w-6 h-6 text-emerald-500" />
                Match History
              </h1>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Explore {total > 0 ? total.toLocaleString() : '...'} matches in the IPL archives.
              </p>
            </div>
            
            <div className="w-full md:w-48 z-20">
              <CustomSelect
                value={season}
                onChange={setSeason}
                options={[
                  { value: 'All', label: 'All Seasons' },
                  ...seasons.filter(s => s !== 'All').map(s => ({ value: s, label: s }))
                ]}
                className="w-full bg-emerald-50/80 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/30 text-emerald-800 dark:text-emerald-200 font-semibold rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search teams, players..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl pl-11 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/50 transition-all dark:text-slate-200"
              />
            </div>
            
            <div>
              <CustomSelect
                value={team}
                onChange={setTeam}
                options={[
                  { value: 'All', label: 'All Teams' },
                  ...Object.keys(teamColors)
                    .filter(t => !['Delhi Daredevils', 'Kings XI Punjab', 'Royal Challengers Bangalore', 'Rising Pune Supergiants'].includes(t))
                    .map(t => ({ value: t, label: t }))
                ]}
                className="w-full bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all dark:text-slate-200"
              />
            </div>

            <div>
              <CustomSelect
                value={matchType}
                onChange={setMatchType}
                options={[
                  { value: 'All', label: 'All Match Types' },
                  { value: 'League Matches', label: 'League Matches' },
                  { value: 'Playoffs', label: 'Playoffs & Finals' }
                ]}
                className="w-full bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all dark:text-slate-200"
              />
            </div>

            <div>
              <CustomSelect
                value={sortBy}
                onChange={setSortBy}
                options={sortOptions.map(opt => ({ value: opt, label: `Sort by: ${opt}` }))}
                className="w-full bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 transition-all dark:text-slate-200"
              />
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[400px]">
        {loading ? (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-emerald-500">
            <CricketLoader size="lg" className="mb-4" />
            <p className="text-slate-500 dark:text-slate-400 font-medium">Fetching Matches...</p>
          </div>
        ) : errorMsg ? (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-rose-500">
            <div className="bg-rose-100 dark:bg-rose-900/30 p-4 rounded-xl max-w-lg text-center">
              <p className="font-bold mb-2">Error Loading Matches</p>
              <p className="text-sm">{errorMsg}</p>
            </div>
          </div>
        ) : matches.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center py-20 text-slate-500 dark:text-slate-400">
            <Trophy className="w-12 h-12 mb-4 opacity-20" />
            <p className="font-medium">No matches found for your criteria.</p>
            <button 
              onClick={() => { setSearch(''); setSeason('All'); setTeam('All'); setMatchType('All'); setSortBy('Newest'); }}
              className="mt-4 px-6 py-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full text-sm font-semibold hover:bg-emerald-500/20 transition-colors"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <AnimatePresence>
            {matches.map((match, idx) => (
              <motion.div
                key={match.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: (idx % 10) * 0.05 }}
                onClick={() => navigate(`/matches/${match.id}`)}
                className="group p-6 rounded-3xl bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/40 dark:border-slate-700/50 shadow-lg shadow-emerald-900/5 hover:shadow-xl hover:shadow-emerald-900/10 dark:hover:shadow-black/30 transition-all cursor-pointer relative overflow-hidden flex flex-col"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl group-hover:bg-emerald-500/10 transition-colors" />
                
                <div className="flex justify-between items-start mb-6">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(match.date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600 mx-1" />
                    Season {match.season}
                  </div>
                  <div className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
                    {match.match_type}
                  </div>
                </div>

                <div className="flex-1 flex flex-col justify-center gap-6 relative z-10">
                  <div className="flex items-center justify-between">
                    <div 
                      className="flex items-center gap-4 hover:opacity-80 transition-opacity cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); navigate(`/teams/${match.team1_id}`); }}
                    >
                      <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 p-2 shadow-sm">
                        <img src={getTeamLogo(match.team1_name)} alt={match.team1_name} className="w-full h-full object-contain" />
                      </div>
                      <span className={`font-bold text-lg ${match.winner === match.team1_name ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                        {match.team1_name}
                      </span>
                    </div>
                    {match.team1_runs !== null && match.team1_runs !== undefined && (
                      <div className="text-right">
                        <span className={`font-black text-xl ${match.winner === match.team1_name ? 'text-slate-800 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
                          {match.team1_runs}<span className="text-sm font-semibold opacity-70">/{match.team1_wickets}</span>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-4 px-6">
                    <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1" />
                    <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">VS</span>
                    <div className="h-px bg-slate-200 dark:bg-slate-700 flex-1" />
                  </div>

                  <div className="flex items-center justify-between">
                    <div 
                      className="flex items-center gap-4 hover:opacity-80 transition-opacity cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); navigate(`/teams/${match.team2_id}`); }}
                    >
                      <div className="w-12 h-12 rounded-xl bg-white dark:bg-slate-800 p-2 shadow-sm">
                        <img src={getTeamLogo(match.team2_name)} alt={match.team2_name} className="w-full h-full object-contain" />
                      </div>
                      <span className={`font-bold text-lg ${match.winner === match.team2_name ? 'text-slate-800 dark:text-white' : 'text-slate-500 dark:text-slate-400'}`}>
                        {match.team2_name}
                      </span>
                    </div>
                    {match.team2_runs !== null && match.team2_runs !== undefined && (
                      <div className="text-right">
                        <span className={`font-black text-xl ${match.winner === match.team2_name ? 'text-slate-800 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
                          {match.team2_runs}<span className="text-sm font-semibold opacity-70">/{match.team2_wickets}</span>
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-8 pt-4 border-t border-slate-200/50 dark:border-slate-700/50 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-sm">
                    <MapPin className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                    <span className="text-slate-600 dark:text-slate-300 truncate">{match.venue_name}, {match.city}</span>
                  </div>
                  
                  {match.highest_score ? (
                    <div className="flex items-center justify-between">
                       <span className="text-sm font-semibold text-emerald-600 dark:text-emerald-400">Highest Score: {match.highest_score}</span>
                       <div className="flex items-center gap-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform">
                          Details <ArrowRight className="w-4 h-4" />
                       </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                       <span className="text-sm font-medium text-slate-700 dark:text-slate-200 line-clamp-1">
                          {match.winner ? `${match.winner} won by ${match.win_by_runs ? match.win_by_runs + ' runs' : match.win_by_wickets + ' wickets'}` : 'Match Tied / No Result'}
                       </span>
                       <div className="flex items-center gap-1 text-sm font-semibold text-emerald-600 dark:text-emerald-400 group-hover:translate-x-1 transition-transform">
                          Scorecard <ArrowRight className="w-4 h-4" />
                       </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      {!loading && pages > 1 && (
        <div className="flex items-center justify-center gap-4 py-4">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="p-2 rounded-xl bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
            Page {page} of {pages}
          </span>
          
          <button
            onClick={() => setPage(p => Math.min(pages, p + 1))}
            disabled={page === pages}
            className="p-2 rounded-xl bg-white/50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-slate-600 dark:text-slate-300 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
    </>
  );
}
