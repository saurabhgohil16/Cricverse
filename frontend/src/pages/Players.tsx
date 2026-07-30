import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { User, Search, ChevronLeft, ChevronRight, Shield } from 'lucide-react';
import api from '../utils/api';
import { GlassCard } from '../components/ui/GlassCard';
import { CustomSelect } from '../components/ui/CustomSelect';
import { TEAM_CAPTAINS } from '../utils/teamLogos';

export default function Players() {
  const [search, setSearch] = useState('');
  const [teamId, setTeamId] = useState('All');
  const [role, setRole] = useState('All Roles');
  const [sortBy, setSortBy] = useState('runs');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const size = 24;

  const { data: teamsData } = useQuery({
    queryKey: ['teamsListAll'],
    queryFn: async () => {
      const res = await api.get('/api/teams?size=100');
      return res.data.items;
    }
  });

  const { data, isLoading } = useQuery({
    queryKey: ['playersList', search, teamId, role, sortBy, sortOrder, page],
    queryFn: async () => {
      let url = `/api/players?page=${page}&size=${size}`;
      if (search) url += `&name=${encodeURIComponent(search)}`;
      if (teamId !== 'All') url += `&team_id=${encodeURIComponent(teamId)}`;
      if (role !== 'All Roles') url += `&role=${encodeURIComponent(role)}`;
      url += `&sort_by=${sortBy}&sort_order=${sortOrder}`;
      
      const res = await api.get(url);
      return res.data;
    }
  });

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
  };

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Players</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Search and analyze player statistics.</p>
        </div>

        <div className="flex flex-col lg:flex-row items-center gap-4 w-full lg:w-auto relative z-50 flex-wrap justify-end">
          <CustomSelect
            value={teamId}
            onChange={(val) => { setTeamId(val); setPage(1); }}
            className="w-full sm:w-48 relative z-40 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border border-slate-300 dark:border-slate-700 p-2 rounded-xl shadow-sm outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
            placeholder="All Teams"
            options={[
              { value: 'All', label: 'All Teams' },
              ...(teamsData?.map((t: any) => ({ value: t.id, label: t.name })) || [])
            ]}
          />

          <CustomSelect
            value={role}
            onChange={(val) => { setRole(val); setPage(1); }}
            className="w-full sm:w-40 relative z-30 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border border-slate-300 dark:border-slate-700 p-2 rounded-xl shadow-sm outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
            placeholder="All Roles"
            options={[
              { value: 'All Roles', label: 'All Roles' },
              { value: 'Batsman', label: 'Batsman' },
              { value: 'Bowler', label: 'Bowler' },
              { value: 'All-Rounder', label: 'All-Rounder' }
            ]}
          />
          
          <CustomSelect
            value={`${sortBy}-${sortOrder}`}
            onChange={(val) => { 
              const [sb, so] = val.split('-');
              setSortBy(sb);
              setSortOrder(so);
              setPage(1); 
            }}
            className="w-full sm:w-48 relative z-20 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md border border-slate-300 dark:border-slate-700 p-2 rounded-xl shadow-sm outline-none focus:ring-2 focus:ring-emerald-500 text-slate-800 dark:text-slate-200"
            placeholder="Sort By"
            options={[
              { value: 'name-asc', label: 'Name A-Z' },
              { value: 'runs-desc', label: 'Most Runs' },
              { value: 'wickets-desc', label: 'Most Wickets' }
            ]}
          />

          <div className="relative w-full sm:w-64 z-10">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
              <Search className="h-5 w-5 text-slate-400" />
            </div>
            <input
              type="text"
              className="block w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl leading-5 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm transition-colors text-slate-900 dark:text-slate-100 shadow-sm"
              placeholder="Search players..."
              value={search}
              onChange={handleSearch}
            />
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {data?.items?.map((player: any) => {
              const isCaptain = Object.values(TEAM_CAPTAINS).includes(player.name);
              
              return (
              <Link key={player.id} to={`/players/${player.id}`}>
                <GlassCard className="flex flex-col items-center justify-center text-center p-6 hover:-translate-y-1 transition-transform duration-300 group cursor-pointer h-full relative">
                  
                  {isCaptain && (
                    <div className="absolute top-3 right-3 flex items-center justify-center w-6 h-6 bg-amber-100 dark:bg-amber-900/50 rounded-full border border-amber-200 dark:border-amber-700/50 shadow-sm" title="Captain">
                      <span className="text-xs font-bold text-amber-600 dark:text-amber-400">C</span>
                    </div>
                  )}

                  <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-3 group-hover:scale-110 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/30 transition-all duration-300">
                    <User className="w-8 h-8 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                  </div>
                  <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-1">
                    {player.name}
                  </h3>
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400 font-medium bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                    {player.role || 'Player'}
                  </div>
                  
                  {(player.runs > 0 || player.wickets > 0) && (
                    <div className="mt-3 flex items-center gap-3 text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{player.runs}</span>
                        <span className="text-[10px] uppercase">Runs</span>
                      </div>
                      <div className="w-px h-6 bg-slate-200 dark:bg-slate-700"></div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-700 dark:text-slate-300">{player.wickets}</span>
                        <span className="text-[10px] uppercase">Wkts</span>
                      </div>
                    </div>
                  )}
                </GlassCard>
              </Link>
            )})}
          </div>

          {data?.items?.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              No players found matching "{search}"
            </div>
          )}

          {data?.pages > 1 && (
            <div className="flex justify-center items-center gap-4 mt-8">
              <button
                disabled={page === 1}
                onClick={() => setPage(p => Math.max(1, p - 1))}
                className="p-2 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/20 backdrop-blur-md border border-emerald-200 dark:border-emerald-800/50 disabled:opacity-50 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-slate-700 dark:text-slate-300 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Page {page} of {data.pages}
              </span>
              <button
                disabled={page === data.pages}
                onClick={() => setPage(p => Math.min(data.pages, p + 1))}
                className="p-2 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/20 backdrop-blur-md border border-emerald-200 dark:border-emerald-800/50 disabled:opacity-50 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-slate-700 dark:text-slate-300 transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
