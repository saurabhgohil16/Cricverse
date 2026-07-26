import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { motion, AnimatePresence } from 'framer-motion';
import { StarsBackground } from './animations/StarsBackground';

export function Layout() {
  const location = useLocation();
  const isLandingPage = location.pathname === '/';

  return (
    <div className="min-h-screen flex flex-col font-sans selection:bg-emerald-500/30">
      <StarsBackground />
      <Navbar />
      {/* pt-24 gives space for the floating navbar on non-landing pages */}
      <div className={`flex flex-1 overflow-hidden relative w-full ${isLandingPage ? 'max-w-[100vw]' : 'pt-24 max-w-7xl mx-auto'}`}>
        {!isLandingPage && <Sidebar />}
        <main className="flex-1 overflow-y-auto overflow-x-hidden flex flex-col relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className={`${isLandingPage ? '' : 'p-6 md:p-8'} flex-1 w-full z-10 flex flex-col`}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
          <Footer />
        </main>
      </div>
    </div>
  );
}
