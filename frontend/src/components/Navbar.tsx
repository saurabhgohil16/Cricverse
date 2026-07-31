import { Search, Menu, Shield, User, MapPin, Loader2, X, ArrowLeft, Home, Users, BarChart2, Target, History } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import api from '../utils/api';
import { getTeamShortId } from '../utils/teamLogos';
import { useAuth } from '../context/AuthContext';
import { LogOut, Settings as SettingsIcon } from 'lucide-react';
import toast from 'react-hot-toast';


const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: Home },
  { path: '/matches', label: 'Match History', icon: History },
  { path: '/predict', label: 'Predictor', icon: Target },
  { path: '/teams', label: 'Teams', icon: Users },
  { path: '/players', label: 'Players', icon: User },
  { path: '/venues', label: 'Venues', icon: MapPin },
  { path: '/stats', label: 'Statistics', icon: BarChart2 },
];

export function Navbar() {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const [results, setResults] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showMobileMenu, setShowMobileMenu] = useState(false);
  const [editName, setEditName] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, updateProfile } = useAuth();
  const isLandingPage = location.pathname === '/';
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Generate consistent color based on string
  const stringToColor = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    // Emerald/Teal/Green spectrum
    const h = (Math.abs(hash) % 40) + 140; // 140 to 180 is green/teal
    const s = 70 + (Math.abs(hash) % 30); // 70 to 100 saturation
    const l = 30 + (Math.abs(hash) % 20); // 30 to 50 lightness
    return `hsl(${h}, ${s}%, ${l}%)`;
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setIsUpdating(true);
    try {
      await updateProfile(editName);
      toast.success('Profile updated successfully');
      setShowSettingsModal(false);
    } catch (err) {
      toast.error('Failed to update profile');
    } finally {
      setIsUpdating(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch results
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }
    
    let isMounted = true;
    setIsLoading(true);
    setShowDropdown(true);

    api.get(`/api/search?q=${encodeURIComponent(debouncedQuery)}`)
      .then(res => {
        if (isMounted) {
          setResults(res.data.results);
          setIsLoading(false);
        }
      })
      .catch(err => {
        console.error(err);
        if (isMounted) setIsLoading(false);
      });

    return () => { isMounted = false; };
  }, [debouncedQuery]);

  // Click outside to close
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (item: any) => {
    setShowDropdown(false);
    setSearchQuery('');
    setDebouncedQuery('');
    navigate(`/${item.type}s/${item.id}`);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case 'team': return <Shield className="w-4 h-4 text-emerald-500" />;
      case 'player': return <User className="w-4 h-4 text-blue-500" />;
      case 'venue': return <MapPin className="w-4 h-4 text-rose-500" />;
      default: return null;
    }
  };

  return (
    <>
    <motion.header 
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      className={`fixed left-1/2 -translate-x-1/2 z-50 transition-all duration-300 ${
        scrolled ? 'top-2' : 'top-4'
      } ${isLandingPage ? 'w-[85%] max-w-4xl' : 'w-[95%] max-w-6xl'}`}
    >
      <div className="h-14 px-4 sm:px-6 rounded-full bg-white/40 dark:bg-slate-900/40 backdrop-blur-xl border border-white/40 dark:border-slate-700/50 shadow-lg shadow-emerald-900/5 dark:shadow-black/20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          {!isLandingPage && (
            <button 
              onClick={() => {
                if (location.pathname === '/dashboard') {
                  navigate('/');
                } else {
                  navigate('/dashboard');
                }
              }}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 rounded-full transition-colors flex items-center justify-center"
              title={location.pathname === '/dashboard' ? "Back to Landing Page" : "Back to Dashboard"}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <button onClick={() => setShowMobileMenu(true)} className="md:hidden p-2 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/50 dark:hover:bg-emerald-900/30 rounded-full transition-colors">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <img src="/assets/Web logo.png" alt="Cricverse Logo" className="w-8 h-8 object-cover rounded-full shadow-sm" />
            <span className="font-bold text-lg tracking-tight hidden sm:block text-slate-800 dark:text-slate-100">
              Cricverse
            </span>
          </div>
        </div>

          <div className="flex-1 max-w-lg mx-6 hidden md:block" ref={searchRef}>
          <div className="relative group">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
            <input
              type="text"
              placeholder="Search teams, players, venues..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => { if (searchQuery.length >= 2) setShowDropdown(true); }}
              className="w-full bg-white/50 dark:bg-slate-800/50 border border-white/50 dark:border-slate-700/50 rounded-full pl-9 pr-8 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500/50 transition-all dark:text-slate-200 placeholder:text-slate-400"
            />
            {searchQuery && (
              <button 
                onClick={() => { setSearchQuery(''); setShowDropdown(false); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}

            {/* Search Dropdown */}
            <AnimatePresence>
              {showDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-xl overflow-hidden z-50 max-h-96 flex flex-col"
                >
                  <div className="overflow-y-auto p-2 custom-scrollbar">
                    {isLoading ? (
                      <div className="flex items-center justify-center py-8 text-slate-500">
                        <Loader2 className="w-5 h-5 animate-spin" />
                      </div>
                    ) : results.length > 0 ? (
                      <div className="flex flex-col gap-1">
                        {results.map((item, idx) => (
                          <button
                            key={idx}
                            onMouseDown={() => handleSelect(item)}
                            className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-left w-full group"
                          >
                            <div className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 group-hover:scale-110 transition-transform">
                              {getIcon(item.type)}
                            </div>
                            <div>
                              <div className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                                {item.name}
                              </div>
                              {item.detail && (
                                <div className="text-xs text-slate-500 dark:text-slate-400 font-medium tracking-wide">
                                  {item.type === 'player' && item.detail === 'Unknown Team' ? '' : item.detail}
                                </div>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="py-8 text-center text-slate-500 dark:text-slate-400 text-sm">
                        No results found for "{debouncedQuery}"
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 relative" ref={profileMenuRef}>
          {user ? (
            <button 
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              style={{ backgroundColor: stringToColor(user.full_name) }}
              className="w-9 h-9 rounded-full border-2 border-white/50 dark:border-slate-700 flex items-center justify-center shadow-sm cursor-pointer overflow-hidden relative"
            >
              <div className="w-full h-full flex items-center justify-center text-white font-bold text-sm tracking-widest">
                {user.full_name.charAt(0).toUpperCase()}
              </div>
            </button>
          ) : (
            <Link to="/login" className="text-sm font-medium text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 dark:hover:text-emerald-300 transition-colors">
              Login
            </Link>
          )}

          <AnimatePresence>
            {showProfileMenu && user && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                transition={{ duration: 0.15 }}
                className="absolute top-12 right-0 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-50"
              >
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                  <p className="text-sm font-medium text-slate-900 dark:text-white truncate">{user.full_name}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                </div>
                <div className="py-1">
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setShowProfileMenu(false)}
                      className="flex items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <Shield className="w-4 h-4 mr-2 text-emerald-500" />
                      Admin Dashboard
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      setEditName(user.full_name);
                      setShowSettingsModal(true);
                    }}
                    className="flex w-full items-center px-4 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <SettingsIcon className="w-4 h-4 mr-2 text-slate-400" />
                    Settings
                  </button>
                  <button
                    onClick={() => {
                      setShowProfileMenu(false);
                      logout();
                    }}
                    className="flex w-full items-center px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/10 transition-colors border-t border-slate-200 dark:border-slate-700"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Sign out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

    </motion.header>

    {/* Mobile Menu - Portaled to document.body to avoid transform/fixed positioning conflicts */}
    {typeof document !== 'undefined' && createPortal(
      <AnimatePresence>
        {showMobileMenu && (
          <div className="fixed inset-0 z-[100] md:hidden">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileMenu(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            {/* Menu Panel */}
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="absolute top-0 left-0 bottom-0 w-[80%] max-w-[300px] bg-white dark:bg-slate-900 shadow-2xl flex flex-col"
            >
              <div className="p-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <img src="/assets/Web logo.png" alt="Cricverse Logo" className="w-8 h-8 object-cover rounded-full shadow-sm" />
                  <span className="font-bold text-lg text-slate-800 dark:text-slate-100">Cricverse</span>
                </div>
                <button onClick={() => setShowMobileMenu(false)} className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200">
                  <X className="w-6 h-6" />
                </button>
              </div>
              
              <div className="p-4 border-b border-slate-200 dark:border-slate-800 relative z-50">
                <div className="relative group">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onFocus={() => { if (searchQuery.length >= 2) setShowDropdown(true); }}
                    className="w-full bg-slate-100 dark:bg-slate-800 border-none rounded-full pl-9 pr-8 py-2 text-sm focus:ring-2 focus:ring-emerald-500 dark:text-white"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => { setSearchQuery(''); setShowDropdown(false); }}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {showDropdown && (
                  <div className="absolute top-full left-4 right-4 mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden max-h-60 flex flex-col z-[110]">
                    <div className="overflow-y-auto p-2 custom-scrollbar">
                      {isLoading ? (
                        <div className="flex justify-center p-4"><Loader2 className="w-5 h-5 animate-spin" /></div>
                      ) : results.length > 0 ? (
                        <div className="flex flex-col gap-1">
                          {results.map((item, idx) => (
                            <button key={idx} onMouseDown={() => { handleSelect(item); setShowMobileMenu(false); }} className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 text-left w-full">
                              <div className="p-1.5 rounded-md bg-slate-100 dark:bg-slate-600">{getIcon(item.type)}</div>
                              <div>
                                <div className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{item.name}</div>
                                {item.detail && <div className="text-xs text-slate-500">{item.type === 'player' && item.detail === 'Unknown Team' ? '' : item.detail}</div>}
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 text-center text-sm text-slate-500">No results found</div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <nav className="p-4 space-y-2 overflow-y-auto custom-scrollbar flex-1 relative z-10">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={() => setShowMobileMenu(false)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors font-medium text-sm ${
                      location.pathname.startsWith(item.path)
                        ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <item.icon className="w-5 h-5" />
                    {item.label}
                  </Link>
                ))}
              </nav>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}
    {/* Settings Modal - Portaled to document.body to avoid transform/fixed positioning conflicts */}
    {typeof document !== 'undefined' && createPortal(
      <AnimatePresence>
        {showSettingsModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-6"
            >
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">Profile Settings</h2>
                <button onClick={() => setShowSettingsModal(false)} className="text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email (Read Only)</label>
                  <input
                    type="email"
                    value={user?.email || ''}
                    disabled
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 text-sm text-slate-500 cursor-not-allowed"
                  />
                  <p className="text-xs text-slate-500 mt-1">Email is used for passwordless login and cannot be changed here.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">First Name</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-emerald-500 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isUpdating}
                    className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors disabled:opacity-50 flex items-center"
                  >
                    {isUpdating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>,
      document.body
    )}
    </>
  );
}
