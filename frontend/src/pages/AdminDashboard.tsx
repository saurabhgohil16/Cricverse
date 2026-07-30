import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Users, UserCheck, Shield, Trash2, Ban, LogIn, ChevronLeft, ChevronRight, ArrowUpDown } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('last_login');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const { user: currentUser } = useAuth();
  const limit = 10;

  const stringToColor = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const h = (Math.abs(hash) % 40) + 140; 
    const s = 70 + (Math.abs(hash) % 30); 
    const l = 30 + (Math.abs(hash) % 20); 
    return `hsl(${h}, ${s}%, ${l}%)`;
  };

  const fetchData = async () => {
    try {
      const [statsRes, usersRes] = await Promise.all([
        api.get('/api/admin/stats'),
        api.get(`/api/admin/users?search=${search}&sort_by=${sortBy}&page=${page}&limit=${limit}`)
      ]);
      setStats(statsRes.data);
      setUsers(usersRes.data.users);
      setTotalPages(Math.ceil(usersRes.data.total / limit));
    } catch (err: any) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [search, sortBy, page]);

  const toggleBlock = async (userId: string) => {
    try {
      await api.post(`/api/admin/users/${userId}/block`);
      toast.success('User status updated');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to update user');
    }
  };

  const deleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await api.delete(`/api/admin/users/${userId}`);
      toast.success('User deleted successfully');
      fetchData();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to delete user');
    }
  };

  if (loading && !stats) {
    return <div className="flex h-64 items-center justify-center text-emerald-500">Loading admin dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white tracking-tight">Host Dashboard</h1>
        <div className="bg-emerald-500/10 text-emerald-400 px-4 py-2 rounded-lg border border-emerald-500/20 flex items-center">
          <Shield className="w-5 h-5 mr-2" />
          Admin Access
        </div>
      </div>

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard title="Total Users" value={stats.total_users} icon={<Users className="w-6 h-6" />} color="text-blue-400" bg="bg-blue-500/10" />
          <StatCard title="Logged In Today" value={stats.users_logged_in_today} icon={<UserCheck className="w-6 h-6" />} color="text-emerald-400" bg="bg-emerald-500/10" />
          <StatCard title="Total Logins" value={stats.total_logins} icon={<LogIn className="w-6 h-6" />} color="text-purple-400" bg="bg-purple-500/10" />
        </div>
      )}

      <div className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl overflow-hidden mt-8">
        <div className="p-6 border-b border-slate-700/50 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-white flex items-center">
            <Users className="w-5 h-5 mr-2 text-emerald-400" />
            User Management
          </h2>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-3 py-1">
              <span className="text-sm text-slate-400 mr-2">Sort:</span>
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-transparent text-slate-300 text-sm focus:outline-none border-none"
              >
                <option value="last_login">Last Login</option>
                <option value="created_at">Registration Date</option>
                <option value="login_count">Login Count</option>
              </select>
            </div>
            <div className="relative">
              <input
                type="text"
                placeholder="Search users..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="bg-slate-900 border border-slate-700 text-slate-300 rounded-lg pl-4 pr-10 py-2 text-sm focus:outline-none focus:border-emerald-500 transition-colors w-full sm:w-64"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-400">
            <thead className="text-xs text-slate-300 uppercase bg-slate-900/50 border-b border-slate-700/50">
              <tr>
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Registered</th>
                <th className="px-6 py-4">Last Login</th>
                <th className="px-6 py-4">Logins</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <motion.tr 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  key={u.id} 
                  className="border-b border-slate-700/50 hover:bg-slate-800/80 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0 mr-3">
                        <div 
                          style={{ backgroundColor: stringToColor(u.full_name) }}
                          className="h-10 w-10 rounded-full flex items-center justify-center text-white font-bold"
                        >
                          {u.full_name.charAt(0).toUpperCase()}
                        </div>
                      </div>
                      <div>
                        <div className="font-medium text-white flex items-center">
                          {u.full_name}
                          {u.role === 'admin' && <Shield className="w-3 h-3 text-emerald-500 ml-2" />}
                        </div>
                        <div className="text-xs text-slate-500">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {u.last_login ? new Date(u.last_login).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-white font-medium">
                    {u.login_count}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {currentUser?.id !== u.id && (
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => toggleBlock(u.id)}
                          className={`p-2 rounded-lg transition-colors ${u.is_blocked ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'}`}
                          title={u.is_blocked ? 'Unblock' : 'Block'}
                        >
                          {u.is_blocked ? <UserCheck className="w-4 h-4" /> : <Ban className="w-4 h-4" />}
                        </button>
                        <button
                          onClick={() => deleteUser(u.id)}
                          className="p-2 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </motion.tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-500">
                    No users found matching "{search}"
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-700/50 flex items-center justify-between">
            <span className="text-sm text-slate-400">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button 
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 disabled:opacity-50 hover:bg-slate-800 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button 
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 disabled:opacity-50 hover:bg-slate-800 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color, bg }: { title: string, value: string | number, icon: React.ReactNode, color: string, bg: string }) {
  return (
    <motion.div 
      whileHover={{ y: -4 }}
      className="bg-slate-800/50 backdrop-blur-sm border border-slate-700/50 rounded-xl p-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-400 mb-1">{title}</p>
          <p className="text-3xl font-bold text-white">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${bg} ${color}`}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
}
