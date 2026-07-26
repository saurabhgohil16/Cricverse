import { useState, useEffect, useCallback } from 'react';

export function CricketScrollbar() {
  const [scrollData, setScrollData] = useState({
    percentage: 0,
    rotation: 0,
    isDragging: false,
    hasScroll: true
  });

  const checkScroll = useCallback(() => {
    const scrollHeight = document.documentElement.scrollHeight;
    const clientHeight = document.documentElement.clientHeight;
    return scrollHeight > clientHeight;
  }, []);

  const handleScroll = useCallback(() => {
    if (scrollData.isDragging) return;

    const scrollTop = window.scrollY;
    const scrollHeight = document.documentElement.scrollHeight;
    const clientHeight = document.documentElement.clientHeight;
    
    const maxScroll = scrollHeight - clientHeight;
    const percentage = maxScroll > 0 ? scrollTop / maxScroll : 0;
    
    // Rotate 1 degree per 2 pixels scrolled
    const rotation = scrollTop * 0.5;

    setScrollData(prev => ({
      ...prev,
      percentage,
      rotation,
      hasScroll: maxScroll > 0
    }));
  }, [scrollData.isDragging]);

  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    
    // Use MutationObserver to detect DOM changes that might affect scroll height
    const observer = new MutationObserver(handleScroll);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
    
    handleScroll();
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      observer.disconnect();
    };
  }, [handleScroll]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setScrollData(prev => ({ ...prev, isDragging: true }));
  };

  useEffect(() => {
    if (!scrollData.isDragging) return;

    const handleMouseMove = (e: MouseEvent) => {
      e.preventDefault();
      const clientHeight = document.documentElement.clientHeight;
      const scrollHeight = document.documentElement.scrollHeight;
      
      const ballHeight = 28;
      // y bounds for the center of the ball
      const y = Math.max(ballHeight / 2, Math.min(e.clientY, clientHeight - ballHeight / 2));
      
      // Calculate percentage
      const percentage = (y - ballHeight / 2) / (clientHeight - ballHeight);
      
      const maxScroll = scrollHeight - clientHeight;
      const newScrollTop = percentage * maxScroll;
      
      window.scrollTo({ top: newScrollTop });
      
      setScrollData(prev => ({
        ...prev,
        percentage,
        rotation: newScrollTop * 0.5
      }));
    };

    const handleMouseUp = () => {
      setScrollData(prev => ({ ...prev, isDragging: false }));
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    
    // Add class to body to prevent text selection while dragging
    document.body.style.userSelect = 'none';
    
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
    };
  }, [scrollData.isDragging]);

  if (!scrollData.hasScroll) return null;

  return (
    <div className="fixed right-0 top-0 bottom-0 w-8 z-[9999] pointer-events-none flex justify-center">
      {/* Track */}
      <div className="absolute right-0 top-2 bottom-2 w-[2px] bg-emerald-500/20 dark:bg-emerald-400/10 rounded-full" />
      
      {/* Thumb / Ball */}
      <div 
        className="absolute -right-[14px] w-7 h-7 rounded-full cursor-grab active:cursor-grabbing pointer-events-auto shadow-md shadow-black/20"
        style={{ 
          top: `calc(4px + ${scrollData.percentage * 100}% - ${scrollData.percentage * 36}px)`,
        }}
        onMouseDown={handleMouseDown}
      >
        <div 
          className="w-full h-full rounded-full bg-slate-50 relative overflow-hidden flex items-center justify-center border border-slate-300"
          style={{ 
            background: 'radial-gradient(circle at 35% 35%, #ffffff, #d1d5db)',
            boxShadow: 'inset -2px -2px 6px rgba(0,0,0,0.15), inset 1px 1px 3px rgba(255,255,255,0.9)',
            transform: `rotate(${scrollData.rotation}deg)`,
            transition: scrollData.isDragging ? 'none' : 'transform 0.1s ease-out'
          }}
        >
          {/* Main seam (Emerald green for white leather ball) */}
          <div className="absolute w-[3px] h-[32px] bg-emerald-700/90" />
          
          {/* Stitches */}
          {[...Array(6)].map((_, i) => (
            <div 
              key={`stitch1-${i}`} 
              className="absolute w-[8px] h-[1px] bg-emerald-800 rotate-45"
              style={{ top: `${(i * 5) + 2}px` }}
            />
          ))}
          {[...Array(6)].map((_, i) => (
            <div 
              key={`stitch2-${i}`} 
              className="absolute w-[8px] h-[1px] bg-emerald-800 -rotate-45"
              style={{ top: `${(i * 5) + 2}px` }}
            />
          ))}
          
          {/* Subtle scuff marks for realism */}
          <div className="absolute w-2 h-2 rounded-full bg-slate-300/40 blur-[1px] top-1 left-1" />
          <div className="absolute w-3 h-1.5 rounded-full bg-slate-300/40 blur-[1px] bottom-1 right-1 -rotate-12" />
        </div>
      </div>
    </div>
  );
}
