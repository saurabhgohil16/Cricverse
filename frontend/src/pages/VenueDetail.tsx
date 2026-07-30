import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, MapPin, Activity, Target, Filter, TrendingUp, TrendingDown } from 'lucide-react';
import api from '../utils/api';
import { StatCard } from '../components/ui/StatCard';

import { LineChartWidget } from '../components/charts/LineChartWidget';
import { DonutChartWidget } from '../components/charts/DonutChartWidget';
import { CustomSelect } from '../components/ui/CustomSelect';

export default function VenueDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [season, setSeason] = useState('All');

  // Fetch Venue Info
  const { data: venue } = useQuery({
    queryKey: ['venue', id],
    queryFn: async () => (await api.get(`/api/venues/${id}`)).data
  });

  // Fetch Analysis
  const { data: analysis, isLoading: analysisLoading } = useQuery({
    queryKey: ['venueAnalysis', id, season],
    queryFn: async () => (await api.get(`/api/venues/${id}/analysis?season=${season}`)).data,
    enabled: !!id
  });

  // Fetch Seasons for filter
  const { data: seasons } = useQuery({
    queryKey: ['seasons'],
    queryFn: async () => (await api.get('/api/seasons')).data
  });

  if (!venue) return null;

  // Prepare Donut Chart Data
  const tossData = analysis ? [
    { name: 'Batting First Won', value: analysis.bat_first_wins },
    { name: 'Chasing Won', value: analysis.chasing_wins }
  ] : [];

  return (
    <div className="space-y-6 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
            <ArrowLeft className="w-5 h-5 text-slate-500" />
          </button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100">{venue.name}</h1>
            <p className="text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
              <MapPin className="w-4 h-4" /> {venue.city || 'Unknown City'}
            </p>
          </div>
        </div>

        {/* Season Filter */}
        <CustomSelect 
          value={season}
          onChange={(val) => setSeason(val)}
          icon={<Filter className="w-4 h-4" />}
          className="z-50 bg-white/40 dark:bg-slate-900/40 backdrop-blur-md border border-white/50 dark:border-slate-700/50 p-2 rounded-2xl shadow-sm min-w-[150px]"
          options={[
            { value: 'All', label: 'All Seasons' },
            ...(seasons?.map((s: string) => ({ value: s, label: s })) || [])
          ]}
        />
      </div>

      {/* Core Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Matches Played" 
          value={analysisLoading ? '...' : analysis?.total_matches || 0} 
          icon={Activity} 
        />
        <StatCard 
          title="Average 1st Innings Score" 
          value={analysisLoading ? '...' : analysis?.average_score || 0} 
          icon={Target} 
        />
        <StatCard 
          title="Highest Score" 
          value={analysisLoading ? '...' : analysis?.highest_score || 0} 
          icon={TrendingUp} 
        />
        <StatCard 
          title="Lowest Score" 
          value={analysisLoading ? '...' : analysis?.lowest_score || 0} 
          icon={TrendingDown} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* Toss Advantage Donut Chart */}
        <div className="lg:col-span-1">
          <DonutChartWidget 
            title="Toss Advantage"
            data={tossData}
            nameKey="name"
            dataKey="value"
            isLoading={analysisLoading}
          />
        </div>

        {/* Average Score Trend */}
        <div className="lg:col-span-2">
          <LineChartWidget 
            title="Average 1st Innings Score Trend" 
            data={analysis?.trend || []} 
            xKey="season" 
            yKey="average_score" 
            isLoading={analysisLoading} 
          />
        </div>
      </div>
    </div>
  );
}
