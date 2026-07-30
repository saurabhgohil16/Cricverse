import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Trophy } from 'lucide-react';
import api from '../utils/api';
import { GlassCard } from '../components/ui/GlassCard';
import { getTeamLogo, getTeamColor } from '../utils/teamLogos';

export default function Teams() {
  const { data, isLoading } = useQuery({
    queryKey: ['teamsList'],
    queryFn: async () => {
      // Fetch teams without pagination for simple grid (or a large size)
      const res = await api.get('/api/teams?size=50');
      return res.data.items;
    }
  });

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Franchises</h1>
        <p className="text-slate-500 dark:text-slate-400 mt-1">Select a team for deep dive analytics.</p>
      </div>

      {isLoading ? (
        <div className="flex justify-center items-center h-64">
          <div className="w-10 h-10 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {data?.map((team: any) => {
            const teamColor = getTeamColor(team.name);
            return (
              <Link key={team.id} to={`/teams/${team.id}`}>
                <GlassCard 
                  className="flex flex-col items-center justify-center text-center p-8 hover:-translate-y-1 transition-all duration-300 group cursor-pointer h-full relative"
                  style={{ 
                    borderColor: `${teamColor}30`,
                    boxShadow: `0 4px 20px ${teamColor}10`
                  }}
                >
                  {/* Top-down team color spread */}
                  <div 
                    className="absolute inset-0 pointer-events-none transition-all duration-1000 opacity-80" 
                    style={{ background: `linear-gradient(to bottom, ${teamColor}60 0%, transparent 70%)` }}
                  />
                  
                  {/* Trophy Badge */}
                  {team.titles > 0 && (
                    <div className="absolute top-0 right-0 z-20 flex items-center gap-1 bg-yellow-500/20 text-yellow-300 px-2.5 py-1.5 rounded-bl-xl border-b border-l border-yellow-500/30 backdrop-blur-md shadow-sm">
                      <Trophy className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" />
                      <span className="text-xs font-bold leading-none">x {team.titles}</span>
                    </div>
                  )}
                  
                  <div className="relative z-10 flex flex-col items-center w-full">
                    <div 
                      className="w-24 h-24 rounded-full bg-white dark:bg-slate-900 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300 shadow-inner overflow-hidden border"
                      style={{ borderColor: `${teamColor}50` }}
                    >
                      <img 
                        src={getTeamLogo(team.name)} 
                        alt={team.name} 
                        className="w-full h-full object-contain p-[8px] drop-shadow-md" 
                        onError={(e) => {
                          (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${team.name}&background=random&color=fff&rounded=true&bold=true`;
                        }}
                      />
                    </div>
                    <h3 
                      className="text-lg font-bold transition-colors text-white drop-shadow-lg"
                      style={{ textShadow: '0 2px 8px rgba(0,0,0,0.4)' }}
                    >
                      {team.name}
                    </h3>
                  </div>
                </GlassCard>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
