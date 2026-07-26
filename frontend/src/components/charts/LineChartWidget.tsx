import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { GlassCard } from '../ui/GlassCard';
import { useTheme } from '../../context/ThemeContext';
import { getTeamColor } from '../../utils/teamLogos';

interface LineChartWidgetProps {
  title: string;
  data: any[];
  xKey: string;
  yKey?: string;
  yKey1?: string;
  yKey2?: string;
  name1?: string;
  name2?: string;
  isLoading?: boolean;
  colorByTeam?: boolean;
  tooltipFormatter?: (value: any, name: any, props: any) => [React.ReactNode, string];
  onChartClick?: (data: any) => void;
}

export function LineChartWidget({ title, data, xKey, yKey, yKey1, yKey2, name1, name2, isLoading, colorByTeam = false, tooltipFormatter, onChartClick }: LineChartWidgetProps) {
  const { theme } = useTheme();
  const textColor = theme === 'dark' ? '#94a3b8' : '#64748b';
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
  const tooltipBg = theme === 'dark' ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)';
  
  const CustomDot = (props: any) => {
    const { cx, cy, payload } = props;
    const fillColor = colorByTeam ? getTeamColor(payload[xKey]) : "#10b981";
    return (
      <circle 
        cx={cx} 
        cy={cy} 
        r={5} 
        fill={fillColor} 
        stroke={theme === 'dark' ? '#0f172a' : '#fff'} 
        strokeWidth={2} 
        onClick={() => onChartClick?.(payload)}
        style={{ cursor: onChartClick ? 'pointer' : 'default' }}
      />
    );
  };

  const CustomActiveDot = (props: any) => {
    const { cx, cy, payload } = props;
    const fillColor = colorByTeam ? getTeamColor(payload[xKey]) : "#10b981";
    return (
      <circle 
        cx={cx} 
        cy={cy} 
        r={7} 
        fill={fillColor} 
        stroke={theme === 'dark' ? '#fff' : '#000'} 
        strokeWidth={2} 
        onClick={() => onChartClick?.(payload)}
        style={{ cursor: onChartClick ? 'pointer' : 'default' }}
      />
    );
  };
  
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
            <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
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
              {(yKey || yKey1) && (
                <Line 
                  name={name1 || yKey || yKey1 || ''}
                  type="monotone" 
                  dataKey={yKey || yKey1 || ''} 
                  stroke="#10b981" 
                  strokeWidth={3} 
                  dot={colorByTeam ? <CustomDot /> : { r: 5, fill: "#10b981", strokeWidth: 2, stroke: theme === 'dark' ? '#0f172a' : '#fff' }} 
                  activeDot={colorByTeam ? <CustomActiveDot /> : { r: 7, fill: "#10b981", strokeWidth: 2, stroke: theme === 'dark' ? '#fff' : '#000' }}
                  animationDuration={1500}
                />
              )}
              {yKey2 && (
                <Line 
                  name={name2 || yKey2}
                  type="monotone" 
                  dataKey={yKey2} 
                  stroke="#0ea5e9" 
                  strokeWidth={3} 
                  dot={{ r: 5, fill: "#0ea5e9", strokeWidth: 2, stroke: theme === 'dark' ? '#0f172a' : '#fff' }} 
                  activeDot={{ r: 7, fill: "#0ea5e9", strokeWidth: 2, stroke: theme === 'dark' ? '#fff' : '#000' }}
                  animationDuration={1500}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </GlassCard>
  );
}
