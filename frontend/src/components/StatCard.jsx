import { motion } from 'framer-motion';
import { formatCurrency } from '../utils/helpers';
import { useAnimatedNumber } from '../hooks/useAnimatedNumber';
import { HiArrowTrendingUp, HiArrowTrendingDown } from 'react-icons/hi2';

const StatCard = ({ title, value, icon, trend, trendValue, prefix = '₹', isCurrency = true, color = 'primary', delay = 0 }) => {
  const animatedValue = useAnimatedNumber(value || 0, 1200);

  const colorClasses = {
    primary: 'from-primary-500 to-primary-600',
    cyan: 'from-cyan-500 to-cyan-600',
    gold: 'from-gold-500 to-gold-600',
    red: 'from-red-500 to-red-600',
    purple: 'from-purple-500 to-purple-600',
    emerald: 'from-emerald-500 to-emerald-600',
  };

  const isPositive = trend === 'up';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      className="glass-card p-6 relative overflow-hidden group"
    >
      <div className="absolute -top-10 -right-10 w-32 h-32 bg-gradient-to-br opacity-5 group-hover:opacity-10 transition-opacity rounded-full blur-2xl"
        style={{ backgroundImage: `linear-gradient(135deg, var(--tw-gradient-from), var(--tw-gradient-to))` }}
      />

      <div className="flex items-start justify-between mb-4">
        <div className={`p-3 rounded-xl bg-gradient-to-br ${colorClasses[color]} shadow-lg text-white`}>
          {icon}
        </div>
        {trendValue !== undefined && (
          <div className={`flex items-center gap-1 text-sm font-medium ${isPositive ? 'text-primary-500' : 'text-red-500'}`}>
            {isPositive ? <HiArrowTrendingUp className="w-4 h-4" /> : <HiArrowTrendingDown className="w-4 h-4" />}
            <span>{Math.abs(trendValue).toFixed(1)}%</span>
          </div>
        )}
      </div>

      <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{title}</p>
      <p className="text-2xl font-bold text-gray-900 dark:text-white font-display">
        {isCurrency ? formatCurrency(animatedValue) : animatedValue.toLocaleString()}
      </p>
    </motion.div>
  );
};

export default StatCard;
