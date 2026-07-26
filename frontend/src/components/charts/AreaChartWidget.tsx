import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LabelList } from 'recharts';
import { GlassCard } from '../ui/GlassCard';
import { useTheme } from '../../context/ThemeContext';

interface AreaChartWidgetProps {
  title: string;
  data: any[];
  xKey: string;
  yKey1: string;
  yKey2: string;
  isLoading?: boolean;
}

export function AreaChartWidget({ title, data, xKey, yKey1, yKey2, isLoading }: AreaChartWidgetProps) {
  const { theme } = useTheme();
  const textColor = theme === 'dark' ? '#94a3b8' : '#64748b';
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
            <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorY1" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="colorY2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0}/>
                </linearGradient>
              </defs>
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
                contentStyle={{ 
                  backgroundColor: tooltipBg, 
                  backdropFilter: 'blur(10px)',
                  borderRadius: '12px',
                  border: `1px solid ${gridColor}`,
                  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  color: theme === 'dark' ? '#fff' : '#000',
                  padding: '12px'
                }}
              />
              <Area type="monotone" dataKey={yKey1} stroke="#10b981" fillOpacity={1} fill="url(#colorY1)" animationDuration={1500} dot={{ r: 3, strokeWidth: 2, fill: tooltipBg, stroke: '#10b981' }}>
                <LabelList dataKey={yKey1} position="top" fill={textColor} fontSize={10} />
              </Area>
              <Area type="monotone" dataKey={yKey2} stroke="#0ea5e9" fillOpacity={1} fill="url(#colorY2)" animationDuration={1500} dot={{ r: 3, strokeWidth: 2, fill: tooltipBg, stroke: '#0ea5e9' }}>
                <LabelList dataKey={yKey2} position="bottom" fill={textColor} fontSize={10} />
              </Area>
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </GlassCard>
  );
}
