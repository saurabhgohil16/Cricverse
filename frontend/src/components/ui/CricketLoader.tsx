import { motion } from 'framer-motion';

interface CricketLoaderProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const CricketLoader = ({ size = 'md', className = '' }: CricketLoaderProps) => {
  // Size mappings
  const sizeMap = {
    sm: { container: 'w-6 h-6', ball: 'w-4 h-4', pitch: 'w-6 h-1.5', border: 'border-[1px]' },
    md: { container: 'w-12 h-12', ball: 'w-8 h-8', pitch: 'w-12 h-2.5', border: 'border-[2px]' },
    lg: { container: 'w-20 h-20', ball: 'w-12 h-12', pitch: 'w-16 h-4', border: 'border-[3px]' },
  };

  const current = sizeMap[size];

  return (
    <div className={`relative flex flex-col items-center justify-center ${current.container} ${className}`}>
      {/* Bouncing/Spinning Ball */}
      <motion.div
        className={`relative ${current.ball} rounded-full z-10 overflow-hidden shadow-lg`}
        style={{
          background: 'radial-gradient(circle at 30% 30%, #ef4444, #991b1b)',
          boxShadow: 'inset -2px -2px 6px rgba(0,0,0,0.5), 0 4px 8px rgba(0,0,0,0.3)'
        }}
        animate={{
          y: ['-30%', '20%'],
          rotate: [0, 360]
        }}
        transition={{
          y: {
            duration: 0.5,
            repeat: Infinity,
            repeatType: 'reverse',
            ease: 'easeOut',
          },
          rotate: {
            duration: 1.5,
            repeat: Infinity,
            ease: 'linear',
          }
        }}
      >
        {/* Seam of the cricket ball */}
        <div className={`absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-[30%] ${current.border} border-white/80 rounded-[100%]`} />
      </motion.div>

      {/* Shadow/Pitch effect (glassmorphism oval) */}
      <motion.div
        className={`absolute bottom-0 ${current.pitch} bg-black/20 dark:bg-black/40 rounded-[50%] blur-[2px]`}
        animate={{
          scale: [0.6, 1.1],
          opacity: [0.3, 0.7]
        }}
        transition={{
          duration: 0.5,
          repeat: Infinity,
          repeatType: 'reverse',
          ease: 'easeOut',
        }}
      />
    </div>
  );
};
