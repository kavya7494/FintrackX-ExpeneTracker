import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { fetchAdminDashboard, fetchAdminUsers, toggleBlockUser, fetchPlatformAnalytics } from '../features/admin/adminSlice';
import { PageLoader } from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import { formatCurrency, formatDate } from '../utils/helpers';
import toast from 'react-hot-toast';
import { useDebounce } from '../hooks/useAnimatedNumber';
import {
  HiOutlineUsers, HiOutlineBanknotes, HiOutlineChartBar,
  HiOutlineShieldExclamation, HiOutlineMagnifyingGlass,
  HiOutlineLockClosed, HiOutlineLockOpen
} from 'react-icons/hi2';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };
const tooltipStyle = { backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' };

const AdminPage = () => {
  const dispatch = useDispatch();
  const { dashboard, users, platformAnalytics, loading } = useSelector(s => s.admin);
  const [search, setSearch] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [tab, setTab] = useState('overview');
  const debouncedSearch = useDebounce(search, 400);

  useEffect(() => { dispatch(fetchAdminDashboard()); }, [dispatch]);

  useEffect(() => {
    if (tab === 'users') dispatch(fetchAdminUsers({ page: userPage, search: debouncedSearch }));
  }, [dispatch, tab, userPage, debouncedSearch]);

  useEffect(() => {
    if (tab === 'analytics') dispatch(fetchPlatformAnalytics());
  }, [dispatch, tab]);

  const handleToggleBlock = async (userId) => {
    const result = await dispatch(toggleBlockUser(userId));
    if (toggleBlockUser.fulfilled.match(result)) toast.success(result.payload.isBlocked ? 'User blocked' : 'User unblocked');
    else toast.error('Action failed');
  };

  if (loading && !dashboard) return <PageLoader />;

  const stats = dashboard || {};

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Admin Panel</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Platform management dashboard</p>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={item} className="flex gap-2 border-b border-gray-200 dark:border-gray-700">
        {[{ id: 'overview', label: 'Overview' }, { id: 'users', label: 'Users' }, { id: 'analytics', label: 'Analytics' }].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id ? 'border-primary-500 text-primary-500' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}>
            {t.label}
          </button>
        ))}
      </motion.div>

      {/* Overview */}
      {tab === 'overview' && (
        <>
          <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Users" value={stats.totalUsers || 0} icon={<HiOutlineUsers className="w-6 h-6" />} color="primary" isCurrency={false} />
            <StatCard title="Total Transactions" value={stats.totalTransactions || 0} icon={<HiOutlineBanknotes className="w-6 h-6" />} color="cyan" isCurrency={false} />
            <StatCard title="Platform Volume" value={stats.totalVolume || 0} prefix="₹" icon={<HiOutlineChartBar className="w-6 h-6" />} color="emerald" />
            <StatCard title="Active Wallets" value={stats.totalWallets || 0} icon={<HiOutlineShieldExclamation className="w-6 h-6" />} color="gold" isCurrency={false} />
          </motion.div>

          {/* Growth Chart */}
          {stats.userGrowth && stats.userGrowth.length > 0 && (
            <motion.div variants={item} className="glass-card p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">User Growth</h3>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={stats.userGrowth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#6B7280" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#6B7280" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" fill="#10B981" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          {/* Recent Users */}
          {stats.recentUsers && stats.recentUsers.length > 0 && (
            <motion.div variants={item} className="glass-card p-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Recent Users</h3>
              <div className="space-y-3">
                {stats.recentUsers.map(u => (
                  <div key={u._id} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-100 dark:bg-primary-500/10 flex items-center justify-center text-primary-500 font-bold text-sm">
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">{u.name}</p>
                        <p className="text-xs text-gray-500">{u.email}</p>
                      </div>
                    </div>
                    <span className="text-xs text-gray-400">{formatDate(u.createdAt)}</span>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <>
          <motion.div variants={item} className="relative max-w-md">
            <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input type="text" placeholder="Search users..." value={search}
              onChange={e => { setSearch(e.target.value); setUserPage(1); }} className="input-field pl-10" />
          </motion.div>

          <motion.div variants={item} className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 dark:border-gray-700">
                    <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider p-4">User</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider p-4 hidden sm:table-cell">Role</th>
                    <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider p-4 hidden md:table-cell">Joined</th>
                    <th className="text-center text-xs font-medium text-gray-500 uppercase tracking-wider p-4">Status</th>
                    <th className="text-center text-xs font-medium text-gray-500 uppercase tracking-wider p-4">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {users?.data?.map(u => (
                    <tr key={u._id} className="hover:bg-gray-50 dark:hover:bg-white/5">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary-100 dark:bg-primary-500/10 flex items-center justify-center text-primary-500 font-bold text-xs">
                            {u.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-gray-900 dark:text-white text-sm">{u.name}</p>
                            <p className="text-xs text-gray-500">{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 hidden sm:table-cell">
                        <span className={`px-2 py-1 text-xs rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400' : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300'}`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="p-4 hidden md:table-cell text-sm text-gray-500">{formatDate(u.createdAt)}</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-1 text-xs rounded-full ${u.isBlocked ? 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400' : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'}`}>
                          {u.isBlocked ? 'Blocked' : 'Active'}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button onClick={() => handleToggleBlock(u._id)}
                          className={`p-2 rounded-lg transition-colors ${u.isBlocked ? 'hover:bg-emerald-50 dark:hover:bg-emerald-500/10' : 'hover:bg-red-50 dark:hover:bg-red-500/10'}`}>
                          {u.isBlocked ? <HiOutlineLockOpen className="w-4 h-4 text-emerald-500" /> : <HiOutlineLockClosed className="w-4 h-4 text-red-500" />}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {users?.pagination && users.pagination.totalPages > 1 && (
              <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-gray-700">
                <p className="text-sm text-gray-500">Page {users.pagination.currentPage} of {users.pagination.totalPages}</p>
                <div className="flex gap-2">
                  <button onClick={() => setUserPage(p => Math.max(1, p - 1))} disabled={userPage === 1} className="btn-secondary text-sm disabled:opacity-40">Prev</button>
                  <button onClick={() => setUserPage(p => p + 1)} disabled={userPage >= users.pagination.totalPages} className="btn-secondary text-sm disabled:opacity-40">Next</button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}

      {/* Platform Analytics */}
      {tab === 'analytics' && platformAnalytics && (
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Top Categories</h3>
            {platformAnalytics.topCategories?.length > 0 ? (
              <div className="space-y-3">
                {platformAnalytics.topCategories.map((c, i) => (
                  <div key={c._id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-gray-500 w-6">{i + 1}.</span>
                      <span className="text-sm text-gray-900 dark:text-white capitalize">{c._id}</span>
                    </div>
                    <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{formatCurrency(c.total)}</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-gray-400 text-sm">No data</p>}
          </div>
          <div className="glass-card p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Platform Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-gray-500">Avg Transaction</span>
                <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(platformAnalytics.avgTransaction || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Wallets</span>
                <span className="font-medium text-gray-900 dark:text-white">{platformAnalytics.totalWallets || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Total Budgets</span>
                <span className="font-medium text-gray-900 dark:text-white">{platformAnalytics.totalBudgets || 0}</span>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default AdminPage;
