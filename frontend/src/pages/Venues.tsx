import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { MapPin, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../utils/api';
import { GlassCard } from '../components/ui/GlassCard';

export default function Venues() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const size = 16;

  const { data, isLoading } = useQuery({
    queryKey: ['venuesList', search, page],
    queryFn: async () => {
      const res = await api.get(`/api/venues?page=${page}&size=${size}${search ? `&name=${search}` : ''}`);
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
          <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Venues</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">Explore stadium analytics and toss advantages.</p>
        </div>
        
        <div className="relative w-full sm:w-72">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none z-10">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-slate-300 dark:border-slate-700 rounded-xl leading-5 bg-white/50 dark:bg-slate-900/50 backdrop-blur-md placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 sm:text-sm transition-colors text-slate-900 dark:text-slate-100 shadow-sm"
            placeholder="Search stadiums..."
            value={search}
            onChange={handleSearch}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {data?.items?.map((venue: any) => (
              <Link key={venue.id} to={`/venues/${venue.id}`}>
                <GlassCard className="flex flex-col items-center justify-center text-center p-8 hover:-translate-y-1 transition-transform duration-300 group cursor-pointer h-full">
                  <div className="w-16 h-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:bg-emerald-100 dark:group-hover:bg-emerald-900/30 transition-all duration-300">
                    <MapPin className="w-8 h-8 text-slate-400 group-hover:text-emerald-500 transition-colors" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2">
                    {venue.name}
                  </h3>
                  {venue.city && (
                    <p className="text-sm text-slate-500 mt-1">{venue.city}</p>
                  )}
                </GlassCard>
              </Link>
            ))}
          </div>
          
          {data?.items?.length === 0 && (
            <div className="text-center py-12 text-slate-500">
              No venues found matching "{search}"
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
