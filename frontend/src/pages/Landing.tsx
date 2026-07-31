import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Activity, Trophy, ChevronRight } from 'lucide-react';
import { RotatingLogoWheel } from '../components/animations/RotatingLogoWheel';

export default function Landing() {
  return (
    <div className="relative min-h-screen w-full overflow-hidden flex items-center justify-between pt-16 pb-8">
      
      {/* Left Content Area */}
      <div className="relative z-10 max-w-2xl pl-12 lg:pl-24 py-10 flex flex-col items-start justify-center w-full">
        <motion.div
          initial={{ opacity: 0, x: -50 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 font-medium text-sm mb-6">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
            </span>
            IPL 2008-2026 Dataset Live
          </div>
          
          <h1 className="text-6xl lg:text-7xl font-black text-white tracking-tight mb-6 leading-[1.1]">
            Master The Game With <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
              Advanced Analytics
            </span>
          </h1>
          
          <p className="text-sm text-slate-400 mb-10 max-w-3xl leading-relaxed">
            From legendary rivalries to AI-powered predictions, dive into 16 years of IPL data, <br className="hidden sm:block" />
            explore player insights, team tactics, and match-winning patterns like never before.
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <Link to="/dashboard">
              <button className="group px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 text-white font-bold rounded-xl shadow-[0_0_20px_rgba(37,99,235,0.3)] transition-all duration-300 flex items-center gap-2 hover:scale-105 active:scale-95 cursor-pointer">
                <Activity size={20} />
                Explore Dashboard
              </button>
            </Link>
            <Link to="/predict">
              <button className="px-8 py-4 bg-slate-800/50 hover:bg-slate-700/50 backdrop-blur-md border border-slate-700/50 text-slate-200 font-bold rounded-xl transition-all duration-300 flex items-center gap-2 hover:scale-105 active:scale-95 group cursor-pointer">
                <Trophy size={20} className="text-emerald-400 group-hover:scale-110 transition-transform" />
                Predict Winners
                <ChevronRight size={18} className="text-slate-400 group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
          </div>
        </motion.div>
      </div>

      {/* Right Animation Wrapper - Positioned partially off-screen */}
      <motion.div 
        className="absolute top-1/2 -translate-y-1/2 right-0 translate-x-[50%] md:translate-x-[30%] pointer-events-none opacity-15 sm:opacity-30 md:opacity-40 lg:opacity-100 scale-[0.6] sm:scale-75 md:scale-100 -z-10"
      >
        <RotatingLogoWheel />
      </motion.div>
    </div>
  );
}
