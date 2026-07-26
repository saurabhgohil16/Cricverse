import React from 'react';
import { motion } from 'framer-motion';

interface GlassCardProps {
  children: React.ReactNode;
  className?: string;
  noPadding?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export function GlassCard({ children, className = '', noPadding = false, onClick, style }: GlassCardProps) {
  return (
    <motion.div
      onClick={onClick}
      style={style}
      whileHover={{ y: -2 }}
      transition={{ duration: 0.2 }}
      className={`bg-white/60 dark:bg-slate-900/60 backdrop-blur-xl border border-white/60 dark:border-slate-700/50 rounded-3xl shadow-sm hover:shadow-lg hover:shadow-emerald-900/5 dark:hover:shadow-black/20 overflow-hidden ${
        noPadding ? '' : 'p-6'
      } ${className}`}
    >
      {children}
    </motion.div>
  );
}
