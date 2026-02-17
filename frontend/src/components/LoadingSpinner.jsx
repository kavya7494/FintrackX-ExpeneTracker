import { motion } from 'framer-motion';

const LoadingSpinner = ({ size = 'md', className = '' }) => {
  const sizeClasses = {
    sm: 'w-5 h-5',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  return (
    <div className={`flex items-center justify-center ${className}`}>
      <motion.div
        className={`${sizeClasses[size]} border-2 border-surface-200 dark:border-surface-700 border-t-primary-500 rounded-full`}
        animate={{ rotate: 360 }}
        transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
      />
    </div>
  );
};

export const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[60vh]">
    <div className="text-center">
      <LoadingSpinner size="lg" className="mb-4" />
      <p className="text-gray-500 dark:text-gray-400 text-sm">Loading...</p>
    </div>
  </div>
);

export const SkeletonCard = ({ className = '' }) => (
  <div className={`glass-card p-6 ${className}`}>
    <div className="skeleton h-4 w-24 mb-3"></div>
    <div className="skeleton h-8 w-32 mb-2"></div>
    <div className="skeleton h-3 w-20"></div>
  </div>
);

export const SkeletonTable = ({ rows = 5 }) => (
  <div className="glass-card overflow-hidden">
    <div className="p-4 border-b border-surface-200 dark:border-white/10">
      <div className="skeleton h-5 w-40"></div>
    </div>
    {Array.from({ length: rows }).map((_, i) => (
      <div key={i} className="flex items-center gap-4 p-4 border-b border-surface-100 dark:border-white/5">
        <div className="skeleton h-10 w-10 rounded-full"></div>
        <div className="flex-1">
          <div className="skeleton h-4 w-32 mb-2"></div>
          <div className="skeleton h-3 w-24"></div>
        </div>
        <div className="skeleton h-5 w-20"></div>
      </div>
    ))}
  </div>
);

export default LoadingSpinner;
