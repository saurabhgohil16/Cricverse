import { ComposedChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { GlassCard } from '../ui/GlassCard';
import { useTheme } from '../../context/ThemeContext';
import { getTeamColor } from '../../utils/teamLogos';

interface CricketTimelineWidgetProps {
  title: string;
  data: any[];
  team1: string;
  team2: string;
  isLoading?: boolean;
}

export function CricketTimelineWidget({ title, data, team1, team2, isLoading }: CricketTimelineWidgetProps) {
  const { theme } = useTheme();
  const textColor = theme === 'dark' ? '#94a3b8' : '#64748b';
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
  const tooltipBg = theme === 'dark' ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)';
  
  const t1Color = getTeamColor(team1) || '#10b981';
  const t2Color = getTeamColor(team2) || '#0ea5e9';

  // Custom Dot to highlight wickets
  const renderWicketDot1 = (props: any) => {
    const { cx, cy, payload } = props;
    if (payload.inning1_wickets > 0) {
      return (
        <circle cx={cx} cy={cy} r={6} fill="#ef4444" stroke={theme === 'dark' ? '#0f172a' : '#fff'} strokeWidth={2} style={{ zIndex: 10 }} />
      );
    }
    return <circle cx={cx} cy={cy} r={3} fill={t1Color} stroke="none" />;
  };

  const renderWicketDot2 = (props: any) => {
    const { cx, cy, payload } = props;
    if (payload.inning2_wickets > 0) {
      return (
        <circle cx={cx} cy={cy} r={6} fill="#ef4444" stroke={theme === 'dark' ? '#0f172a' : '#fff'} strokeWidth={2} style={{ zIndex: 10 }} />
      );
    }
    return <circle cx={cx} cy={cy} r={3} fill={t2Color} stroke="none" />;
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          backgroundColor: tooltipBg,
          padding: '12px',
          border: `1px solid ${gridColor}`,
          borderRadius: '8px',
          color: theme === 'dark' ? '#fff' : '#000',
          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
        }}>
          <p className="font-bold mb-2 border-b border-slate-500/30 pb-1">{label}</p>
          {payload.map((entry: any, index: number) => {
            // We only want to show the line values in the tooltip
            if (entry.dataKey !== 'inning1_score' && entry.dataKey !== 'inning2_score') return null;
            
            const isT1 = entry.dataKey === 'inning1_score';
            const teamName = isT1 ? team1 : team2;
            const w = isT1 ? entry.payload.inning1_total_wickets : entry.payload.inning2_total_wickets;
            const runInOver = isT1 ? entry.payload.inning1_runs_in_over : entry.payload.inning2_runs_in_over;
            const wInOver = isT1 ? entry.payload.inning1_wickets : entry.payload.inning2_wickets;
            
            if (entry.value === null || entry.value === undefined) return null;

            return (
              <div key={index} className="mb-3 last:mb-0">
                <div className="flex items-center gap-2 mb-1">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                  <span className="font-semibold text-sm">{teamName}</span>
                </div>
                <div className="pl-5 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-bold text-slate-800 dark:text-slate-200">{entry.value}/{w}</span> total
                </div>
                <div className="pl-5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">{runInOver}</span> runs, <span className={`${wInOver > 0 ? 'text-rose-500 font-bold' : ''}`}>{wInOver}</span> wkts
                </div>
              </div>
            );
          })}
        </div>
      );
    }
    return null;
  };

  return (
    <GlassCard className="h-[450px] flex flex-col">
      <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-6">{title}</h3>
      <div className="flex-1 w-full relative min-h-[300px]">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis 
                dataKey="over" 
                tick={{ fill: textColor, fontSize: 12 }} 
                axisLine={false} 
                tickLine={false} 
                dy={10}
              />
              <YAxis 
                tick={{ fill: textColor, fontSize: 12 }} 
                axisLine={false} 
                tickLine={false} 
                dx={-10}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: theme === 'dark' ? '#334155' : '#e2e8f0', strokeWidth: 2, strokeDasharray: '4 4' }} />
              <Line 
                type="monotone" 
                dataKey="inning1_score" 
                name={team1}
                stroke={t1Color} 
                strokeWidth={3} 
                dot={renderWicketDot1} 
                activeDot={{ r: 8, fill: t1Color, stroke: theme === 'dark' ? '#fff' : '#000', strokeWidth: 2 }}
                animationDuration={1500}
              />
              <Line 
                type="monotone" 
                dataKey="inning2_score" 
                name={team2}
                stroke={t2Color} 
                strokeWidth={3} 
                dot={renderWicketDot2} 
                activeDot={{ r: 8, fill: t2Color, stroke: theme === 'dark' ? '#fff' : '#000', strokeWidth: 2 }}
                animationDuration={1500}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>
      {/* Legend */}
      <div className="flex items-center justify-center gap-6 mt-6">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t1Color }} />
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">{team1}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: t2Color }} />
          <span className="text-sm font-medium text-slate-600 dark:text-slate-300">{team2}</span>
        </div>
        <div className="flex items-center gap-2 ml-4 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20">
          <div className="w-2.5 h-2.5 rounded-full bg-rose-500" />
          <span className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">Wicket</span>
        </div>
      </div>
    </GlassCard>
  );
}
