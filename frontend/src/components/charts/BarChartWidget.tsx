import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { GlassCard } from '../ui/GlassCard';
import { useTheme } from '../../context/ThemeContext';
import { getTeamColor } from '../../utils/teamLogos';

interface BarChartWidgetProps {
  title: string;
  data: any[];
  xKey: string;
  yKey: string;
  isLoading?: boolean;
  colorByTeam?: boolean;
  colorByResult?: boolean;
  tooltipFormatter?: (value: any, name: any, props: any) => [React.ReactNode, string];
  onChartClick?: (data: any) => void;
}

export function BarChartWidget({ title, data, xKey, yKey, isLoading, colorByTeam = false, colorByResult = false, tooltipFormatter, onChartClick }: BarChartWidgetProps) {
  const { theme } = useTheme();
  const textColor = theme === 'dark' ? '#94a3b8' : '#64748b'; // slate-400 : slate-500
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
  const tooltipBg = theme === 'dark' ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)';
  
  return (
    <GlassCard className="h-96 flex flex-col">
      <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-200 mb-4">{title}</h3>
      <div className="flex-1 w-full relative min-h-[250px]">
        {isLoading ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-emerald-500/30 border-t-emerald-500 rounded-full animate-spin" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
              <XAxis 
                dataKey={xKey} 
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
              <Tooltip 
                formatter={tooltipFormatter}
                cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)' }}
                contentStyle={{ 
                  backgroundColor: tooltipBg, 
                  backdropFilter: 'blur(10px)',
                  borderRadius: '12px',
                  border: `1px solid ${gridColor}`,
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  color: theme === 'dark' ? '#fff' : '#000',
                  padding: '12px'
                }}
                itemStyle={{ color: theme === 'dark' ? '#e2e8f0' : '#334155' }}
                labelStyle={{ color: theme === 'dark' ? '#f8fafc' : '#0f172a', fontWeight: 'bold', marginBottom: '8px' }}
              />
              <Bar 
                dataKey={yKey} 
                radius={[6, 6, 0, 0]} 
                animationDuration={1500}
                onClick={(data) => onChartClick?.(data)}
                cursor={onChartClick ? 'pointer' : 'default'}
              >
                {data?.map((entry, index) => (
                  <Cell 
                    key={`cell-${index}`} 
                    fill={
                      colorByResult 
                        ? (entry.won === 1 ? '#10b981' : '#ef4444')
                        : (colorByTeam ? getTeamColor(entry.team || entry[xKey]) : `hsl(${150 + (index * 10)}, 60%, 50%)`)
                    } 
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </GlassCard>
  );
}
