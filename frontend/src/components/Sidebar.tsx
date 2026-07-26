import { NavLink } from 'react-router-dom';
import { Home, Users, User, MapPin, BarChart2, Target, History } from 'lucide-react';
import { motion } from 'framer-motion';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: Home },
  { path: '/matches', label: 'Match History', icon: History },
  { path: '/predict', label: 'Predictor', icon: Target },
  { path: '/teams', label: 'Teams', icon: Users },
  { path: '/players', label: 'Players', icon: User },
  { path: '/venues', label: 'Venues', icon: MapPin },
  { path: '/stats', label: 'Statistics', icon: BarChart2 },
];

export function Sidebar() {
  return (
    <motion.aside 
      initial={{ x: -50, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="w-64 my-6 ml-6 rounded-3xl bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/40 dark:border-slate-700/50 shadow-lg shadow-emerald-900/5 dark:shadow-black/20 hidden md:flex flex-col flex-shrink-0 relative overflow-hidden"
    >
      <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent dark:from-white/5 pointer-events-none" />
      <nav className="p-4 pt-6 space-y-1.5 flex-1 relative z-10">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-2.5 rounded-2xl transition-all duration-300 font-medium text-sm ${
                isActive
                  ? 'bg-white/80 dark:bg-slate-800/80 text-emerald-700 dark:text-emerald-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-white/50 dark:hover:bg-slate-800/50 hover:text-emerald-700 dark:hover:text-emerald-300'
              }`
            }
          >
            <item.icon className="w-4 h-4 stroke-[2.5]" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
      
      <div className="p-6 relative z-10">
        <div className="p-4 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/5 border border-emerald-500/20">
          <div className="text-xs text-emerald-800/70 dark:text-emerald-400/70 font-semibold uppercase tracking-wider mb-1">
            Engine
          </div>
          <div className="text-sm font-bold text-emerald-800 dark:text-emerald-300">
            v1.0.0 Pro
          </div>
        </div>
      </div>
    </motion.aside>
  );
}
