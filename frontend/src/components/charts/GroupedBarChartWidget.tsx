import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { GlassCard } from '../ui/GlassCard';
import { useTheme } from '../../context/ThemeContext';

interface GroupedBarChartWidgetProps {
  title: string;
  data: any[];
  xKey: string;
  yKeys: { key: string; name: string; color: string }[];
  isLoading?: boolean;
}

export function GroupedBarChartWidget({ title, data, xKey, yKeys, isLoading }: GroupedBarChartWidgetProps) {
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
              <Legend wrapperStyle={{ paddingTop: '10px' }} />
              {yKeys.map((item) => (
                <Bar key={item.key} dataKey={item.key} name={item.name} fill={item.color} radius={[4, 4, 0, 0]} animationDuration={1500} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </GlassCard>
  );
}
