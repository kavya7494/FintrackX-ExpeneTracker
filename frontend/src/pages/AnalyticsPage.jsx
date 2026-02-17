import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  fetchIncomeVsExpense, fetchCategoryBreakdown,
  fetchSavingsGrowth, fetchSpendingTrend
} from '../features/analytics/analyticsSlice';
import { PageLoader } from '../components/LoadingSpinner';
import { formatCurrency } from '../utils/helpers';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area
} from 'recharts';
import { HiOutlineChartBar } from 'react-icons/hi2';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const PIE_COLORS = ['#10B981', '#06B6D4', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#3B82F6', '#6366F1'];

const tooltipStyle = { backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '12px', color: '#fff' };

const AnalyticsPage = () => {
  const dispatch = useDispatch();
  const { incomeVsExpense, categoryBreakdown, savingsGrowth, spendingTrend, loading } = useSelector(s => s.analytics);
  const [period, setPeriod] = useState(6);

  useEffect(() => {
    dispatch(fetchIncomeVsExpense({ months: period }));
    dispatch(fetchCategoryBreakdown());
    dispatch(fetchSavingsGrowth({ months: period }));
    dispatch(fetchSpendingTrend({ days: period * 30 }));
  }, [dispatch, period]);

  if (loading && !incomeVsExpense) return <PageLoader />;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Analytics</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Deep dive into your financial patterns</p>
        </div>
        <select value={period} onChange={e => setPeriod(Number(e.target.value))}
          className="input-field w-auto">
          <option value={3}>Last 3 Months</option>
          <option value={6}>Last 6 Months</option>
          <option value={12}>Last 12 Months</option>
        </select>
      </motion.div>

      {/* Income vs Expense + Category Pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <motion.div variants={item} className="lg:col-span-2 glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Income vs Expense</h3>
          {incomeVsExpense && incomeVsExpense.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={incomeVsExpense} barGap={8}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} stroke="#6B7280" />
                <YAxis tick={{ fontSize: 12 }} stroke="#6B7280" />
                <Tooltip contentStyle={tooltipStyle} formatter={v => formatCurrency(v)} />
                <Legend />
                <Bar dataKey="income" fill="#10B981" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" fill="#EF4444" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[320px] flex items-center justify-center text-gray-400">No data available</div>
          )}
        </motion.div>

        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Category Breakdown</h3>
          {categoryBreakdown?.breakdown && categoryBreakdown.breakdown.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={categoryBreakdown.breakdown} cx="50%" cy="50%" innerRadius={45} outerRadius={85}
                    dataKey="total" nameKey="category" paddingAngle={3}>
                    {categoryBreakdown.breakdown.map((_, i) => <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} formatter={v => formatCurrency(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-2 mt-2">
                {categoryBreakdown.breakdown.slice(0, 6).map((c, i) => {
                  return (
                    <div key={c.category} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                        <span className="text-gray-600 dark:text-gray-300 capitalize">{c.category}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-medium text-gray-900 dark:text-white">{c.percentage}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-gray-400">No data yet</div>
          )}
        </motion.div>
      </div>

      {/* Spending Trend + Savings Growth */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Spending Trend</h3>
          {spendingTrend && spendingTrend.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <AreaChart data={spendingTrend}>
                <defs>
                  <linearGradient id="spendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EF4444" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="#EF4444" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="#6B7280" />
                <YAxis tick={{ fontSize: 12 }} stroke="#6B7280" />
                <Tooltip contentStyle={tooltipStyle} formatter={v => formatCurrency(v)} />
                <Area type="monotone" dataKey="amount" stroke="#EF4444" strokeWidth={2} fill="url(#spendGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-gray-400">No data yet</div>
          )}
        </motion.div>

        <motion.div variants={item} className="glass-card p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Savings Growth</h3>
          {savingsGrowth && savingsGrowth.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <LineChart data={savingsGrowth}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" opacity={0.3} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#6B7280" />
                <YAxis tick={{ fontSize: 12 }} stroke="#6B7280" />
                <Tooltip contentStyle={tooltipStyle} formatter={v => formatCurrency(v)} />
                <Line type="monotone" dataKey="savings" stroke="#10B981" strokeWidth={2.5} dot={{ r: 4, fill: '#10B981' }} />
                <Line type="monotone" dataKey="cumulativeSavings" stroke="#06B6D4" strokeWidth={2} strokeDasharray="5 5" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[280px] flex items-center justify-center text-gray-400">No data yet</div>
          )}
        </motion.div>
      </div>
    </motion.div>
  );
};

export default AnalyticsPage;
