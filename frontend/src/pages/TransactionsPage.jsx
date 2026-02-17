import { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchTransactions, createTransaction, updateTransaction, deleteTransaction, fetchTransactionStats } from '../features/transactions/transactionSlice';
import { fetchWallets } from '../features/wallets/walletSlice';
import { PageLoader } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { formatCurrency, formatDate, CATEGORIES, getCategoryColor } from '../utils/helpers';
import toast from 'react-hot-toast';
import { useDebounce } from '../hooks/useAnimatedNumber';
import {
  HiOutlinePlus, HiOutlinePencilSquare, HiOutlineTrash,
  HiOutlineMagnifyingGlass, HiOutlineFunnel, HiOutlineArrowsUpDown,
  HiOutlineBanknotes, HiOutlineArrowTrendingUp, HiOutlineArrowTrendingDown,
  HiOutlineXMark
} from 'react-icons/hi2';

const txSchema = z.object({
  wallet: z.string().min(1, 'Select a wallet'),
  amount: z.coerce.number().positive('Must be positive'),
  type: z.enum(['income', 'expense']),
  category: z.string().min(1, 'Select a category'),
  description: z.string().max(200).optional(),
  date: z.string().min(1, 'Select a date'),
  isRecurring: z.boolean().optional(),
  recurringFrequency: z.enum(['daily', 'weekly', 'monthly', 'yearly']).optional(),
});

const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const TransactionsPage = () => {
  const dispatch = useDispatch();
  const { transactions, stats, loading, pagination } = useSelector(s => s.transactions);
  const { wallets } = useSelector(s => s.wallets);

  const [showModal, setShowModal] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [filters, setFilters] = useState({ type: '', category: '', wallet: '', search: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('date');
  const [sortOrder, setSortOrder] = useState('desc');
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(filters.search, 400);

  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(txSchema),
    defaultValues: { type: 'expense', category: '', wallet: '', amount: '', description: '', date: new Date().toISOString().split('T')[0], isRecurring: false }
  });
  const watchIsRecurring = watch('isRecurring');

  useEffect(() => { dispatch(fetchWallets()); dispatch(fetchTransactionStats()); }, [dispatch]);

  useEffect(() => {
    const params = { page, limit: 15, sortBy, sortOrder };
    if (filters.type) params.type = filters.type;
    if (filters.category) params.category = filters.category;
    if (filters.wallet) params.wallet = filters.wallet;
    if (debouncedSearch) params.search = debouncedSearch;
    dispatch(fetchTransactions(params));
  }, [dispatch, page, sortBy, sortOrder, filters.type, filters.category, filters.wallet, debouncedSearch]);

  const openCreate = () => { setEditingTx(null); reset({ type: 'expense', category: '', wallet: wallets[0]?._id || '', amount: '', description: '', date: new Date().toISOString().split('T')[0], isRecurring: false }); setShowModal(true); };

  const openEdit = (tx) => {
    setEditingTx(tx);
    reset({ type: tx.type, category: tx.category, wallet: tx.wallet?._id || tx.wallet, amount: tx.amount, description: tx.description || '', date: new Date(tx.date).toISOString().split('T')[0], isRecurring: tx.isRecurring || false, recurringFrequency: tx.recurringFrequency });
    setShowModal(true);
  };

  const onSubmit = async (data) => {
    let result;
    if (editingTx) {
      result = await dispatch(updateTransaction({ id: editingTx._id, ...data }));
      if (updateTransaction.fulfilled.match(result)) { toast.success('Transaction updated'); dispatch(fetchTransactionStats()); }
      else toast.error(result.payload || 'Update failed');
    } else {
      result = await dispatch(createTransaction(data));
      if (createTransaction.fulfilled.match(result)) { toast.success('Transaction added'); dispatch(fetchTransactionStats()); }
      else toast.error(result.payload || 'Create failed');
    }
    setShowModal(false);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this transaction?')) return;
    const result = await dispatch(deleteTransaction(id));
    if (deleteTransaction.fulfilled.match(result)) { toast.success('Deleted'); dispatch(fetchTransactionStats()); }
    else toast.error('Delete failed');
  };

  const clearFilters = () => { setFilters({ type: '', category: '', wallet: '', search: '' }); setPage(1); };
  const hasActiveFilters = filters.type || filters.category || filters.wallet || filters.search;

  if (loading && !transactions.length) return <PageLoader />;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Transactions</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Track every rupee in and out</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 self-start">
          <HiOutlinePlus className="w-5 h-5" /> Add Transaction
        </button>
      </motion.div>

      {/* Quick Stats */}
      {stats && (
        <motion.div variants={item} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-500/10 flex items-center justify-center">
              <HiOutlineBanknotes className="w-5 h-5 text-blue-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Transactions</p>
              <p className="text-lg font-bold text-gray-900 dark:text-white">{stats.totalCount || 0}</p>
            </div>
          </div>
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-500/10 flex items-center justify-center">
              <HiOutlineArrowTrendingUp className="w-5 h-5 text-emerald-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Income</p>
              <p className="text-lg font-bold text-emerald-500">{formatCurrency(stats.totalIncome || 0)}</p>
            </div>
          </div>
          <div className="glass-card p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-100 dark:bg-red-500/10 flex items-center justify-center">
              <HiOutlineArrowTrendingDown className="w-5 h-5 text-red-500" />
            </div>
            <div>
              <p className="text-xs text-gray-500">Total Expenses</p>
              <p className="text-lg font-bold text-red-500">{formatCurrency(stats.totalExpense || 0)}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Search & Filter Bar */}
      <motion.div variants={item} className="glass-card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <HiOutlineMagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input type="text" placeholder="Search transactions..." value={filters.search}
              onChange={e => { setFilters(p => ({ ...p, search: e.target.value })); setPage(1); }}
              className="input-field pl-10" />
          </div>
          <button onClick={() => setShowFilters(v => !v)}
            className={`btn-secondary flex items-center gap-2 ${hasActiveFilters ? 'ring-2 ring-primary-500' : ''}`}>
            <HiOutlineFunnel className="w-4 h-4" /> Filters {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-primary-500" />}
          </button>
          <button onClick={() => { setSortOrder(o => o === 'desc' ? 'asc' : 'desc'); }}
            className="btn-secondary flex items-center gap-2">
            <HiOutlineArrowsUpDown className="w-4 h-4" /> {sortOrder === 'desc' ? 'Newest' : 'Oldest'}
          </button>
        </div>

        <AnimatePresence>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                <select value={filters.type} onChange={e => { setFilters(p => ({ ...p, type: e.target.value })); setPage(1); }} className="input-field">
                  <option value="">All Types</option>
                  <option value="income">Income</option>
                  <option value="expense">Expense</option>
                </select>
                <select value={filters.category} onChange={e => { setFilters(p => ({ ...p, category: e.target.value })); setPage(1); }} className="input-field">
                  <option value="">All Categories</option>
                  {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
                </select>
                <select value={filters.wallet} onChange={e => { setFilters(p => ({ ...p, wallet: e.target.value })); setPage(1); }} className="input-field">
                  <option value="">All Wallets</option>
                  {wallets.map(w => <option key={w._id} value={w._id}>{w.name}</option>)}
                </select>
              </div>
              {hasActiveFilters && (
                <button onClick={clearFilters} className="mt-2 text-sm text-primary-500 hover:text-primary-600 flex items-center gap-1">
                  <HiOutlineXMark className="w-4 h-4" /> Clear Filters
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Transaction List */}
      {transactions.length > 0 ? (
        <motion.div variants={item} className="glass-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider p-4">Transaction</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider p-4 hidden sm:table-cell">Wallet</th>
                  <th className="text-left text-xs font-medium text-gray-500 uppercase tracking-wider p-4 hidden md:table-cell">Date</th>
                  <th className="text-right text-xs font-medium text-gray-500 uppercase tracking-wider p-4">Amount</th>
                  <th className="text-right text-xs font-medium text-gray-500 uppercase tracking-wider p-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {transactions.map((tx) => (
                  <tr key={tx._id} className="hover:bg-gray-50 dark:hover:bg-white/5 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                          style={{ backgroundColor: getCategoryColor(tx.category) + '20' }}>
                          <span className="text-lg">{tx.type === 'income' ? '💰' : '💸'}</span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 dark:text-white text-sm capitalize">{tx.category}</p>
                          <p className="text-xs text-gray-500 truncate max-w-[200px]">{tx.description || '—'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 hidden sm:table-cell">
                      <span className="text-sm text-gray-600 dark:text-gray-300">{tx.wallet?.name || '—'}</span>
                    </td>
                    <td className="p-4 hidden md:table-cell">
                      <span className="text-sm text-gray-500">{formatDate(tx.date)}</span>
                    </td>
                    <td className="p-4 text-right">
                      <span className={`font-semibold text-sm ${tx.type === 'income' ? 'text-emerald-500' : 'text-red-500'}`}>
                        {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(tx)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg">
                          <HiOutlinePencilSquare className="w-4 h-4 text-gray-500" />
                        </button>
                        <button onClick={() => handleDelete(tx._id)} className="p-2 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg">
                          <HiOutlineTrash className="w-4 h-4 text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-gray-200 dark:border-gray-700">
              <p className="text-sm text-gray-500">
                Page {pagination.currentPage} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  className="btn-secondary text-sm disabled:opacity-40">Previous</button>
                <button onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                  disabled={page === pagination.totalPages} className="btn-secondary text-sm disabled:opacity-40">Next</button>
              </div>
            </div>
          )}
        </motion.div>
      ) : (
        <EmptyState icon={<HiOutlineBanknotes className="w-12 h-12" />} title="No transactions found"
          description={hasActiveFilters ? 'Try changing your filters' : 'Add your first transaction to get started'}
          action={!hasActiveFilters && <button onClick={openCreate} className="btn-primary mt-4">Add Transaction</button>} />
      )}

      {/* Create/Edit Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingTx ? 'Edit Transaction' : 'New Transaction'} size="lg">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
              <select {...register('type')} className="input-field">
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Amount (₹)</label>
              <input type="number" step="0.01" {...register('amount')} className="input-field" placeholder="0.00" />
              {errors.amount && <p className="text-red-500 text-xs mt-1">{errors.amount.message}</p>}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
              <select {...register('category')} className="input-field">
                <option value="">Select</option>
                {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
              </select>
              {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Wallet</label>
              <select {...register('wallet')} className="input-field">
                <option value="">Select</option>
                {wallets.map(w => <option key={w._id} value={w._id}>{w.name}</option>)}
              </select>
              {errors.wallet && <p className="text-red-500 text-xs mt-1">{errors.wallet.message}</p>}
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Description</label>
            <input {...register('description')} className="input-field" placeholder="e.g. Monthly groceries" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Date</label>
              <input type="date" {...register('date')} className="input-field" />
              {errors.date && <p className="text-red-500 text-xs mt-1">{errors.date.message}</p>}
            </div>
            <div className="flex items-center gap-3 pt-6">
              <input type="checkbox" {...register('isRecurring')} id="recurring" className="w-4 h-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500" />
              <label htmlFor="recurring" className="text-sm text-gray-700 dark:text-gray-300">Recurring transaction</label>
            </div>
          </div>
          {watchIsRecurring && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Frequency</label>
              <select {...register('recurringFrequency')} className="input-field">
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="yearly">Yearly</option>
              </select>
            </div>
          )}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
              {isSubmitting ? 'Saving...' : editingTx ? 'Update' : 'Add Transaction'}
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
};

export default TransactionsPage;
