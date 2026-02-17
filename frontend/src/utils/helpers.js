export const formatCurrency = (amount, currency = 'INR') => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount || 0);
};

export const formatDate = (date, options = {}) => {
  const defaultOpts = { year: 'numeric', month: 'short', day: 'numeric', ...options };
  return new Date(date).toLocaleDateString('en-IN', defaultOpts);
};

export const formatDateShort = (date) => {
  return new Date(date).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
};

export const getMonthName = (month) => {
  return new Date(2000, month - 1).toLocaleString('default', { month: 'long' });
};

export const cn = (...classes) => {
  return classes.filter(Boolean).join(' ');
};

export const getWalletIcon = (type) => {
  const icons = { bank: '🏦', upi: '📱', credit_card: '💳', cash: '💵' };
  return icons[type] || '💰';
};

export const getWalletLabel = (type) => {
  const labels = { bank: 'Bank Account', upi: 'UPI Wallet', credit_card: 'Credit Card', cash: 'Cash' };
  return labels[type] || type;
};

export const getCategoryColor = (category) => {
  const colors = {
    'Food & Dining': '#EF4444',
    Transportation: '#F59E0B',
    Shopping: '#8B5CF6',
    Entertainment: '#EC4899',
    Utilities: '#06B6D4',
    Healthcare: '#10B981',
    Education: '#3B82F6',
    Rent: '#F97316',
    Salary: '#10B981',
    Freelance: '#06B6D4',
    Investments: '#8B5CF6',
    Groceries: '#84CC16',
    Travel: '#14B8A6',
    Insurance: '#6366F1',
    Subscriptions: '#F43F5E',
    Gifts: '#D946EF',
    'Personal Care': '#FB923C',
    Other: '#64748B',
  };
  return colors[category] || '#64748B';
};

export const CATEGORIES = [
  'Food & Dining', 'Transportation', 'Shopping', 'Entertainment', 'Utilities',
  'Healthcare', 'Education', 'Rent', 'Salary', 'Freelance', 'Investments',
  'Groceries', 'Travel', 'Insurance', 'Subscriptions', 'Gifts', 'Personal Care', 'Other',
];

export const WALLET_TYPES = [
  { value: 'bank', label: 'Bank Account', icon: '🏦' },
  { value: 'upi', label: 'UPI Wallet', icon: '📱' },
  { value: 'credit_card', label: 'Credit Card', icon: '💳' },
  { value: 'cash', label: 'Cash', icon: '💵' },
];
