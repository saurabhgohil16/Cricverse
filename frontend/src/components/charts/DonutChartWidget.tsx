import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { GlassCard } from '../ui/GlassCard';
import { useTheme } from '../../context/ThemeContext';

interface DonutChartWidgetProps {
  title: string;
  data: any[];
  nameKey: string;
  dataKey: string;
  isLoading?: boolean;
}

export function DonutChartWidget({ title, data, nameKey, dataKey, isLoading }: DonutChartWidgetProps) {
  const { theme } = useTheme();
  const COLORS = ['#10b981', '#3b82f6', '#34d399', '#60a5fa', '#059669', '#2563eb'];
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
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="45%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={5}
                dataKey={dataKey}
                nameKey={nameKey}
                stroke="none"
                animationDuration={1500}
              >
                {data?.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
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
              <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '12px', color: theme === 'dark' ? '#cbd5e1' : '#475569' }} />
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>
    </GlassCard>
  );
}
