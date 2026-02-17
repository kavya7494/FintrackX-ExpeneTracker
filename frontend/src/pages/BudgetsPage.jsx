import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchBudgets, createBudget, updateBudget, deleteBudget } from '../features/budgets/budgetSlice';
import { PageLoader } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { formatCurrency, CATEGORIES } from '../utils/helpers';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus, HiOutlinePencilSquare, HiOutlineTrash,
  HiOutlineShieldCheck, HiOutlineExclamationTriangle
} from 'react-icons/hi2';

const budgetSchema = z.object({
  category: z.string().min(1, 'Select category'),
  monthlyLimit: z.coerce.number().positive('Must be > 0'),
  month: z.coerce.number().min(1).max(12),
  year: z.coerce.number().min(2020).max(2030),
});

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const now = new Date();
const currentMonth = now.getMonth() + 1;
const currentYear = now.getFullYear();

const BudgetsPage = () => {
  const dispatch = useDispatch();
  const { budgets, loading } = useSelector(s => s.budgets);
  const [showModal, setShowModal] = useState(false);
  const [editingBudget, setEditingBudget] = useState(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(budgetSchema),
    defaultValues: { category: '', monthlyLimit: '', month: currentMonth, year: currentYear }
  });

  useEffect(() => { dispatch(fetchBudgets()); }, [dispatch]);

  const openCreate = () => {
    setEditingBudget(null);
    reset({ category: '', monthlyLimit: '', month: currentMonth, year: currentYear });
    setShowModal(true);
  };

  const openEdit = (b) => {
    setEditingBudget(b);
    reset({ category: b.category, monthlyLimit: b.monthlyLimit, month: b.month, year: b.year });
    setShowModal(true);
  };

  const onSubmit = async (data) => {
    let result;
    if (editingBudget) {
      result = await dispatch(updateBudget({ id: editingBudget._id, ...data }));
      if (updateBudget.fulfilled.match(result)) toast.success('Budget updated');
      else toast.error(result.payload || 'Update failed');
    } else {
      result = await dispatch(createBudget(data));
      if (createBudget.fulfilled.match(result)) toast.success('Budget created');
      else toast.error(result.payload || 'Create failed');
    }
    setShowModal(false);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this budget?')) return;
    const result = await dispatch(deleteBudget(id));
    if (deleteBudget.fulfilled.match(result)) toast.success('Deleted');
    else toast.error('Delete failed');
  };

  if (loading && !budgets.length) return <PageLoader />;

  const getStatusColor = (pct) => {
    if (pct >= 100) return { bar: 'bg-red-500', text: 'text-red-500', bg: 'bg-red-50 dark:bg-red-500/10' };
    if (pct >= 80) return { bar: 'bg-yellow-500', text: 'text-yellow-500', bg: 'bg-yellow-50 dark:bg-yellow-500/10' };
    return { bar: 'bg-emerald-500', text: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-500/10' };
  };

  const totalBudget = budgets.reduce((s, b) => s + (b.monthlyLimit || 0), 0);
  const totalSpent = budgets.reduce((s, b) => s + (b.spent || 0), 0);
  const overallPct = totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Budgets</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Set limits and track spending by category</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 self-start">
          <HiOutlinePlus className="w-5 h-5" /> Set Budget
        </button>
      </motion.div>

      {/* Overview Card */}
      <motion.div variants={item} className="glass-card p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-4">
          <div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Overall Budget Usage</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(totalSpent)} <span className="text-base font-normal text-gray-400">/ {formatCurrency(totalBudget)}</span>
            </p>
          </div>
          <span className={`text-2xl font-bold ${getStatusColor(overallPct).text}`}>{overallPct}%</span>
        </div>
        <div className="w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(overallPct, 100)}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
            className={`h-full rounded-full ${getStatusColor(overallPct).bar}`} />
        </div>
      </motion.div>

      {/* Budget Cards */}
      {budgets.length > 0 ? (
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence>
            {budgets.map((b) => {
              const pct = b.monthlyLimit > 0 ? Math.round(((b.spent || 0) / b.monthlyLimit) * 100) : 0;
              const status = getStatusColor(pct);
              const remaining = Math.max(0, b.monthlyLimit - (b.spent || 0));
              return (
                <motion.div key={b._id} layout initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                  className="glass-card p-5 group">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${status.bg}`}>
                        {pct >= 100 ? <HiOutlineExclamationTriangle className={`w-5 h-5 ${status.text}`} /> :
                          <HiOutlineShieldCheck className={`w-5 h-5 ${status.text}`} />}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900 dark:text-white capitalize">{b.category}</h3>
                        <p className="text-xs text-gray-500">{b.month}/{b.year}</p>
                      </div>
                    </div>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEdit(b)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg">
                        <HiOutlinePencilSquare className="w-4 h-4 text-gray-500" />
                      </button>
                      <button onClick={() => handleDelete(b._id)} className="p-2 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg">
                        <HiOutlineTrash className="w-4 h-4 text-red-500" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-end justify-between mb-2">
                    <div>
                      <p className="text-sm text-gray-500">Spent</p>
                      <p className="text-lg font-bold text-gray-900 dark:text-white">{formatCurrency(b.spent || 0)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-500">Limit</p>
                      <p className="text-sm font-medium text-gray-600 dark:text-gray-300">{formatCurrency(b.monthlyLimit)}</p>
                    </div>
                  </div>

                  <div className="w-full h-2.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden mb-2">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(pct, 100)}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className={`h-full rounded-full ${status.bar}`} />
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-semibold ${status.text}`}>{pct}% used</span>
                    <span className="text-gray-500">{formatCurrency(remaining)} remaining</span>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </motion.div>
      ) : (
        <EmptyState icon={<HiOutlineShieldCheck className="w-12 h-12" />} title="No budgets set"
          description="Create budgets to monitor your spending limits"
          action={<button onClick={openCreate} className="btn-primary mt-4">Set Budget</button>} />
      )}

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingBudget ? 'Edit Budget' : 'New Budget'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Category</label>
            <select {...register('category')} className="input-field">
              <option value="">Select category</option>
              {CATEGORIES.map(c => <option key={c} value={c} className="capitalize">{c}</option>)}
            </select>
            {errors.category && <p className="text-red-500 text-xs mt-1">{errors.category.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Monthly Limit (₹)</label>
            <input type="number" step="100" {...register('monthlyLimit')} className="input-field" placeholder="10000" />
            {errors.monthlyLimit && <p className="text-red-500 text-xs mt-1">{errors.monthlyLimit.message}</p>}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Month</label>
              <select {...register('month')} className="input-field">
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{new Date(2024, i).toLocaleString('default', { month: 'long' })}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Year</label>
              <select {...register('year')} className="input-field">
                {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
              {isSubmitting ? 'Saving...' : editingBudget ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
};

export default BudgetsPage;
