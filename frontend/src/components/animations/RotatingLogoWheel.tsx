import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { motion } from 'framer-motion';
import { getTeamLogo } from '../../utils/teamLogos';

const TEAMS = [
  { id: 'csk', name: 'CSK', color: '#F9CD05' },
  { id: 'mi', name: 'MI', color: '#004BA0' },
  { id: 'rcb', name: 'RCB', color: '#EC1C24' },
  { id: 'kkr', name: 'KKR', color: '#2E0854' },
  { id: 'srh', name: 'SRH', color: '#FF822A' },
  { id: 'dc', name: 'DC', color: '#00008B' },
  { id: 'pbks', name: 'PBKS', color: '#ED1B24' },
  { id: 'rr', name: 'RR', color: '#EA1A85' },
  { id: 'lsg', name: 'LSG', color: '#005087' },
  { id: 'gt', name: 'GT', color: '#1B2133' },
  { id: 'rps', name: 'RPS', color: '#D11D9B' },
  { id: 'gl', name: 'GL', color: '#E04F16' },
  { id: 'pw', name: 'PWI', color: '#2F9BE3' },
  { id: 'ktk', name: 'KTK', color: '#F5A827' },
  { id: 'dec', name: 'DEC', color: '#D11D9B' },
];

export function RotatingLogoWheel() {
  const ringRef = useRef<HTMLDivElement>(null);
  const logosRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    // 1. Rotate the entire ring continuously
    const ringCtx = gsap.context(() => {
      gsap.to(ringRef.current, {
        rotation: 360,
        duration: 30,
        repeat: -1,
        ease: "none"
      });

      // 2. Counter-rotate the individual logos to keep them upright
      gsap.to(logosRef.current, {
        rotation: -360,
        duration: 30,
        repeat: -1,
        ease: "none"
      });
    });

    return () => ringCtx.revert(); // Cleanup GSAP context
  }, []);

  // Calculate positions for 15 items on a circle
  // We'll use a radius of 300px (diameter 600px)
  const RADIUS = 300;

  return (
    <div className="relative w-[600px] h-[600px] flex items-center justify-center">
      
      {/* Subtle background glow for the wheel */}
      <div className="absolute inset-0 rounded-full border border-slate-700/30 bg-slate-800/10 backdrop-blur-3xl" />

      {/* The Central Element */}
      <div className="absolute z-10 w-40 h-40 rounded-full bg-slate-900 border border-slate-700/50 flex items-center justify-center shadow-[0_0_60px_rgba(234,179,8,0.2)] overflow-hidden">
        <motion.div
          animate={{ scale: [1, 1.05, 1], y: [0, -5, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="relative w-32 h-32 flex items-center justify-center"
        >
          {/* Custom Trophy Image */}
          <img 
            src="/assets/trophy/trophy.png" 
            alt="IPL Trophy" 
            className="w-full h-full object-contain drop-shadow-[0_0_15px_rgba(234,179,8,0.5)]"
          />
        </motion.div>
      </div>

      {/* The Rotating Ring */}
      <div ref={ringRef} className="absolute inset-0 rounded-full">
        {TEAMS.map((team, index) => {
          const angle = (index / TEAMS.length) * (2 * Math.PI);
          const x = RADIUS * Math.cos(angle);
          const y = RADIUS * Math.sin(angle);

          return (
            <div
              key={team.id}
              className="absolute w-20 h-20 -ml-10 -mt-10 flex items-center justify-center will-change-transform"
              style={{
                left: `calc(50% + ${x}px)`,
                top: `calc(50% + ${y}px)`,
              }}
            >
              {/* Counter-rotating container */}
              <div
                ref={(el) => { logosRef.current[index] = el; }}
                className="w-full h-full flex items-center justify-center will-change-transform"
              >
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ 
                    duration: 3, 
                    repeat: Infinity, 
                    ease: "easeInOut",
                    delay: index * 0.2 // Stagger the float
                  }}
                  className="w-14 h-14 rounded-full flex items-center justify-center font-bold text-white text-sm shadow-lg backdrop-blur-md border border-white/20 overflow-hidden"
                  style={{ 
                    transform: `rotate(${-index * (360 / TEAMS.length)}deg)`,
                    background: `linear-gradient(135deg, ${team.color}88, rgba(15,23,42,0.8))` 
                  }}
                >
                  <img 
                    src={getTeamLogo(team.id)} 
                    alt={team.name} 
                    className="w-full h-full object-contain p-[3px] drop-shadow-md"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${team.id}&background=random&color=fff&rounded=true&bold=true`;
                    }}
                  />
                </motion.div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
