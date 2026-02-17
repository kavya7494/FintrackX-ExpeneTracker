import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { fetchDashboardAnalytics, fetchInsights } from '../features/analytics/analyticsSlice';
import { fetchTransactions } from '../features/transactions/transactionSlice';
import StatCard from '../components/StatCard';
import { PageLoader } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { formatCurrency, formatDate, getCategoryColor } from '../utils/helpers';
import {
  HiOutlineBanknotes, HiOutlineArrowTrendingUp, HiOutlineArrowTrendingDown,
  HiOutlineWallet, HiOutlineLightBulb, HiOutlineChartBar, HiOutlineArrowRight
} from 'react-icons/hi2';
import { Link } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.07 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const DashboardPage = () => {
  const dispatch = useDispatch();
  const { dashboard, insights, loading } = useSelector(s => s.analytics);
  const { transactions } = useSelector(s => s.transactions);
  const { user } = useSelector(s => s.auth);

  useEffect(() => {
    dispatch(fetchDashboardAnalytics());
    dispatch(fetchInsights());
    dispatch(fetchTransactions({ limit: 5, sortBy: 'date', sortOrder: 'desc' }));
  }, [dispatch]);

  if (loading && !dashboard) return <PageLoader />;

  const stats = dashboard || {};
  const monthlyData = stats.monthlyTrend || [];
  const categoryData = (stats.topCategories || []).map(c => ({ ...c, amount: c.total, _id: c._id }));
  const PIE_COLORS = ['#10B981', '#06B6D4', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316'];

  const insightList = insights?.insights || [];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Greeting */}
      <motion.div variants={item}>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
          Welcome back, {user?.name?.split(' ')[0] || 'User'} 👋
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Here's your financial overview</p>
      </motion.div>

      {/* Stat Cards */}
      <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Balance"
          value={stats.totalBalance || 0}
          prefix="₹"
          icon={<HiOutlineWallet className="w-6 h-6" />}
          color="primary"
        />
        <StatCard
          title="This Month Income"
          value={stats.currentIncome || 0}
          prefix="₹"
          icon={<HiOutlineArrowTrendingUp className="w-6 h-6" />}
          color="emerald"
          trend={stats.incomeChange >= 0 ? 'up' : 'down'}
          trendValue={stats.incomeChange}
        />
        <StatCard
          title="This Month Expense"
          value={stats.currentExpense || 0}
          prefix="₹"
          icon={<HiOutlineArrowTrendingDown className="w-6 h-6" />}
          color="red"
          trend={stats.expenseChange >= 0 ? 'up' : 'down'}
          trendValue={stats.expenseChange}
        />
        <StatCard
          title="Active Wallets"
          value={stats.walletCount || 0}
          icon={<HiOutlineBanknotes className="w-6 h-6" />}
          color="cyan"
          isCurrency={false}
        />
      </motion.div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Spending Trend */}
        <motion.div variants={item} className="lg:col-span-2 glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <HiOutlineChartBar className="w-5 h-5 text-primary-500" /> Spending Trend
          </h3>
          {monthlyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="incGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10B981" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EF4444" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#6B7280" />
                <YAxis tick={{ fontSize: 12 }} stroke="#6B7280" />
                <Tooltip
                  contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' }}
                  formatter={(v) => formatCurrency(v)}
                />
                <Area type="monotone" dataKey="income" stroke="#10B981" strokeWidth={2} fill="url(#incGrad)" />
                <Area type="monotone" dataKey="expense" stroke="#EF4444" strokeWidth={2} fill="url(#expGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-gray-400">No trend data yet</div>
          )}
        </motion.div>

        {/* Category Breakdown */}
        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Category Breakdown</h3>
          {categoryData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={categoryData} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="amount" nameKey="_id" paddingAngle={3}>
                    {categoryData.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' }}
                    formatter={(v) => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2 max-h-40 overflow-y-auto">
                {categoryData.slice(0, 5).map((c, i) => (
                  <div key={c._id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                      <span className="text-gray-600 dark:text-gray-300 capitalize">{c._id}</span>
                    </div>
                    <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(c.amount)}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-gray-400">No data yet</div>
          )}
        </motion.div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Insights */}
        <motion.div variants={item} className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <HiOutlineLightBulb className="w-5 h-5 text-yellow-500" /> AI Insights
            </h3>
          </div>
          {insightList.length > 0 ? (
            <div className="space-y-3">
              {insightList.slice(0, 4).map((insight, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-white/5">
                  <span className="text-lg mt-0.5">💡</span>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{typeof insight === 'string' ? insight : insight.text}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-400 text-sm">Add more transactions to get personalized insights.</p>
          )}
        </motion.div>

        {/* Recent Transactions */}
        <motion.div variants={item} className="glass-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Recent Transactions</h3>
            <Link to="/transactions" className="text-primary-500 hover:text-primary-600 text-sm font-medium flex items-center gap-1">
              View All <HiOutlineArrowRight className="w-4 h-4" />
            </Link>
          </div>
          {transactions && transactions.length > 0 ? (
            <div className="space-y-3">
              {transactions.slice(0, 5).map((tx) => (
                <div key={tx._id} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg ${
                      tx.type === 'income' ? 'bg-emerald-100 dark:bg-emerald-500/10' : 'bg-red-100 dark:bg-red-500/10'
                    }`}>
                      {tx.type === 'income' ? '💰' : '💸'}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm capitalize">{tx.category}</p>
                      <p className="text-xs text-gray-500">{tx.description || formatDate(tx.date)}</p>
                    </div>
                  </div>
                  <span className={`font-semibold text-sm ${tx.type === 'income' ? 'text-emerald-500' : 'text-red-500'}`}>
                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState title="No transactions yet" description="Start by adding your first transaction" />
          )}
        </motion.div>
      </div>
    </motion.div>
  );
};

export default DashboardPage;
