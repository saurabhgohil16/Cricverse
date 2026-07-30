import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, Activity, Zap, TrendingUp, AlertCircle, ChevronUp, ChevronDown } from 'lucide-react';
import { CustomSelect } from '../components/ui/CustomSelect';
import { getTeamLogo, getTeamColor } from '../utils/teamLogos';
import api from '../utils/api';

interface Team {
  id: string;
  name: string;
}

interface Venue {
  id: string;
  name: string;
  city: string;
}

const ThemeNumberInput = ({ name, value, onChange, max, min, step = 1, placeholder }: any) => {
  const handleIncrement = () => {
    let current = Number(value) || 0;
    let nextValue = current + step;
    
    // Fix floating point math issues for 0.1 step
    if (step < 1) nextValue = Math.round(nextValue * 10) / 10;
    
    if (max !== undefined && nextValue > max) nextValue = max;
    onChange({ target: { name, value: nextValue, type: 'number' } });
  };
  
  const handleDecrement = () => {
    let current = Number(value) || 0;
    let nextValue = current - step;
    
    // Cricket overs logic: when decrementing from X.0, go to (X-1).5 instead of (X-1).9
    if (name === 'overs' && current % 1 === 0 && current > 0) {
      nextValue = current - 0.5;
    }
    
    // Fix floating point math issues for 0.1 step
    if (step < 1) nextValue = Math.round(nextValue * 10) / 10;
    
    if (min !== undefined && nextValue < min) nextValue = min;
    onChange({ target: { name, value: nextValue, type: 'number' } });
  };

  return (
    <div className="relative">
      <input
        type="number"
        name={name}
        value={value}
        onChange={onChange}
        max={max}
        min={min}
        step={step}
        placeholder={placeholder}
        className="w-full bg-white/50 dark:bg-slate-900/50 border border-emerald-200 dark:border-emerald-800/50 rounded-xl pl-4 pr-10 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/50 text-slate-800 dark:text-slate-200 hide-spinner"
      />
      <div className="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col gap-0.5">
        <button
          type="button"
          onClick={handleIncrement}
          className="text-slate-400 hover:text-emerald-500 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded px-0.5 py-[1px] transition-colors"
        >
          <ChevronUp className="w-3 h-3" strokeWidth={3} />
        </button>
        <button
          type="button"
          onClick={handleDecrement}
          className="text-slate-400 hover:text-emerald-500 bg-slate-100 dark:bg-slate-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 rounded px-0.5 py-[1px] transition-colors"
        >
          <ChevronDown className="w-3 h-3" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
};

export default function Prediction() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [venues, setVenues] = useState<Venue[]>([]);
  
  const [formData, setFormData] = useState({
    batting_team: '',
    bowling_team: '',
    venue: '',
    current_score: 0,
    overs: 0.0,
    target: 0,
    wickets: 0
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMetadata = async () => {
      try {
        const [teamsRes, venuesRes] = await Promise.all([
          api.get('/api/teams?size=100'),
          api.get('/api/venues?size=100')
        ]);
        setTeams(teamsRes.data.items || []);
        setVenues(venuesRes.data.items || []);
      } catch (err) {
        console.error("Error fetching metadata for prediction", err);
      }
    };
    fetchMetadata();
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement> | { target: { name: string, value: string | number, type: string } }) => {
    const { name, value, type } = e.target;
    
    // Limit to 3 digits for target and current_score
    let stringValue = String(value);
    if ((name === 'target' || name === 'current_score') && stringValue.length > 3) {
      stringValue = stringValue.slice(0, 3);
    }
    
    let finalValue: number | string = type === 'number' ? (stringValue === '' ? 0 : Number(stringValue)) : stringValue;

    if (typeof finalValue === 'number') {
      if (name === 'target' || name === 'current_score') {
        if (finalValue < 0) finalValue = 0;
      } else if (name === 'wickets') {
        if (finalValue > 10) finalValue = 10;
        if (finalValue < 0) finalValue = 0;
      } else if (name === 'overs') {
        if (finalValue > 20) finalValue = 20;
        if (finalValue < 0) finalValue = 0;
        const integerPart = Math.floor(finalValue);
        const decimalPart = Math.round((finalValue - integerPart) * 10);
        if (decimalPart >= 6) {
          finalValue = integerPart + 1;
        }
      }
    }

    setFormData(prev => ({
      ...prev,
      [name]: finalValue
    }));
  };

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.batting_team || !formData.bowling_team || !formData.venue) {
      setError("Please select all teams and venue.");
      return;
    }
    
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/api/predict', formData);
      setResult(res.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "An error occurred during prediction.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-3">
          <Target className="w-8 h-8 text-emerald-500" />
          Live Match Predictor
        </h1>
        <p className="text-slate-500 dark:text-slate-400">
          In-play win probability model for the 2nd innings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Form Section */}
        <div className="lg:col-span-5">
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="glass-card p-6"
          >
            <form onSubmit={handlePredict} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Batting Team (Chasing)</label>
                <CustomSelect
                  value={formData.batting_team}
                  onChange={(val) => setFormData(prev => ({ ...prev, batting_team: val }))}
                  className="w-full bg-white/50 dark:bg-slate-900/50 border border-emerald-200 dark:border-emerald-800/50 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/50 text-slate-800 dark:text-slate-200"
                  placeholder="Select Batting Team"
                  options={teams.map((t: any) => ({ value: t.name, label: t.name }))}
                  searchable={true}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Bowling Team (Defending)</label>
                <CustomSelect
                  value={formData.bowling_team}
                  onChange={(val) => setFormData(prev => ({ ...prev, bowling_team: val }))}
                  className="w-full bg-white/50 dark:bg-slate-900/50 border border-emerald-200 dark:border-emerald-800/50 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/50 text-slate-800 dark:text-slate-200"
                  placeholder="Select Bowling Team"
                  options={teams.map((t: any) => ({ value: t.name, label: t.name }))}
                  searchable={true}
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Venue</label>
                <CustomSelect
                  value={formData.venue}
                  onChange={(val) => setFormData(prev => ({ ...prev, venue: val }))}
                  className="w-full bg-white/50 dark:bg-slate-900/50 border border-emerald-200 dark:border-emerald-800/50 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-emerald-500/50 text-slate-800 dark:text-slate-200"
                  placeholder="Select Venue"
                  options={venues.map((v: any) => ({ value: v.name, label: `${v.name} - ${v.city}` }))}
                  searchable={true}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Target</label>
                  <ThemeNumberInput 
                    name="target"
                    max={600}
                    min={0}
                    value={formData.target === 0 ? '' : formData.target} 
                    placeholder="0"
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Current Score</label>
                  <ThemeNumberInput 
                    name="current_score" 
                    max={600}
                    min={0}
                    value={formData.current_score === 0 ? '' : formData.current_score} 
                    placeholder="0"
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Overs Completed</label>
                  <ThemeNumberInput 
                    name="overs" 
                    step={0.1}
                    max={19.5}
                    min={0}
                    value={formData.overs === 0 ? '' : formData.overs} 
                    placeholder="0"
                    onChange={handleChange}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Wickets Fallen</label>
                  <ThemeNumberInput 
                    name="wickets" 
                    max={10}
                    min={0}
                    value={formData.wickets === 0 ? '' : formData.wickets} 
                    placeholder="0"
                    onChange={handleChange}
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 text-sm rounded-xl flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                disabled={loading}
                className="w-full mt-4 bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-3 rounded-xl shadow-lg shadow-emerald-500/20 transition-colors flex justify-center items-center gap-2"
              >
                {loading ? (
                  <Activity className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Zap className="w-5 h-5" />
                    Predict Outcome
                  </>
                )}
              </motion.button>
            </form>
          </motion.div>
        </div>

        {/* Results Section */}
        <div className="lg:col-span-7 relative">
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                key="result"
                initial={{ x: 20, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -20, opacity: 0 }}
                className="glass-card p-8 h-full flex flex-col justify-center relative overflow-hidden"
              >
                {/* Top-down team color spread */}
                <div 
                  className="absolute inset-0 pointer-events-none transition-all duration-1000 opacity-80" 
                  style={{ background: `linear-gradient(to bottom, ${getTeamColor(result.winning_team)}60 0%, transparent 50%)` }}
                />
                
                {/* Background Team Logo */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0 overflow-hidden opacity-70 mix-blend-multiply dark:mix-blend-screen">
                  <img 
                    src={getTeamLogo(result.winning_team)} 
                    alt="Team Logo" 
                    className="w-96 h-96 object-contain blur-sm grayscale-[30%] opacity-50 dark:opacity-40" 
                  />
                </div>
                
                <div className="text-center space-y-2 mb-10 relative z-10">
                  <div className="text-sm font-semibold uppercase tracking-widest drop-shadow-sm" style={{ color: getTeamColor(result.winning_team) }}>
                    Predicted Winner
                  </div>
                  <div 
                    className="text-4xl sm:text-5xl font-extrabold text-white drop-shadow-lg"
                    style={{ textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}
                  >
                    {result.winning_team}
                  </div>
                </div>

                <div className="space-y-8 relative z-10">
                  {/* Gauge/Progress Bar */}
                  <div className="space-y-3 bg-white/40 dark:bg-slate-900/40 p-4 rounded-xl backdrop-blur-sm border border-white/20 dark:border-slate-700/50">
                    <div className="flex justify-between items-end">
                      <span className="text-lg font-bold text-slate-800 dark:text-slate-100 drop-shadow-sm">Win Probability</span>
                      <span className="text-3xl font-black drop-shadow-sm" style={{ color: getTeamColor(result.winning_team) }}>{result.confidence.toFixed(1)}%</span>
                    </div>
                    <div className="h-4 bg-slate-200/80 dark:bg-slate-800/80 rounded-full overflow-hidden shadow-inner backdrop-blur-md">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${result.confidence}%` }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: getTeamColor(result.winning_team), boxShadow: `0 0 10px ${getTeamColor(result.winning_team)}80` }}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200/50 dark:border-slate-700/50">
                    <div className="p-4 rounded-2xl bg-white/40 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-700/50">
                      <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Runs Required</div>
                      <div className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                        {result.runs_left} <span className="text-sm font-normal text-slate-500">off {result.balls_left}</span>
                      </div>
                    </div>
                    
                    <div className="p-4 rounded-2xl bg-white/40 dark:bg-slate-800/40 border border-slate-200/50 dark:border-slate-700/50">
                      <div className="text-sm text-slate-500 dark:text-slate-400 mb-1">Required Run Rate</div>
                      <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                        {result.rrr.toFixed(2)}
                        {result.rrr > result.crr ? (
                          <TrendingUp className="w-4 h-4 text-rose-500" />
                        ) : (
                          <TrendingUp className="w-4 h-4 text-emerald-500 scale-y-[-1]" />
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex justify-center pt-2">
                    <div className="text-sm text-slate-500 flex items-center gap-2">
                      <span>Current RR: <strong className="text-slate-700 dark:text-slate-300">{result.crr.toFixed(2)}</strong></span>
                      <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                      <span>Balls Left: <strong className="text-slate-700 dark:text-slate-300">{result.balls_left}</strong></span>
                    </div>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="glass-card h-full min-h-[400px] flex flex-col items-center justify-center text-slate-400 dark:text-slate-500"
              >
                <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4 border border-emerald-200 dark:border-emerald-800/50">
                  <Activity className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                </div>
                <p className="text-lg font-medium">Enter match situation to predict outcome</p>
                <p className="text-sm opacity-70 mt-2 max-w-sm text-center">
                  Our machine learning model analyzes the runs required, balls remaining, run rates, and historical venue advantages to generate a live win probability.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
