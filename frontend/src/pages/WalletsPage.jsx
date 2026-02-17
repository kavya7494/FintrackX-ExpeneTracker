import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { fetchWallets, createWallet, updateWallet, deleteWallet } from '../features/wallets/walletSlice';
import { PageLoader } from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import Modal from '../components/Modal';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { formatCurrency, getWalletIcon, getWalletLabel, WALLET_TYPES } from '../utils/helpers';
import toast from 'react-hot-toast';
import {
  HiOutlinePlus, HiOutlinePencilSquare, HiOutlineTrash,
  HiOutlineWallet, HiOutlineArrowTrendingUp, HiOutlineArrowTrendingDown
} from 'react-icons/hi2';

const walletSchema = z.object({
  name: z.string().min(1, 'Name is required').max(50),
  type: z.enum(['bank', 'upi', 'credit_card', 'cash']),
  balance: z.coerce.number().min(0, 'Balance must be >= 0'),
  color: z.string().optional(),
});

const COLORS = ['#10B981', '#06B6D4', '#F59E0B', '#8B5CF6', '#EC4899', '#EF4444', '#14B8A6', '#3B82F6'];

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const WalletsPage = () => {
  const dispatch = useDispatch();
  const { wallets, loading } = useSelector(s => s.wallets);
  const [showModal, setShowModal] = useState(false);
  const [editingWallet, setEditingWallet] = useState(null);

  const { register, handleSubmit, reset, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(walletSchema),
    defaultValues: { name: '', type: 'bank', balance: 0, color: COLORS[0] }
  });

  useEffect(() => { dispatch(fetchWallets()); }, [dispatch]);

  const openCreate = () => { setEditingWallet(null); reset({ name: '', type: 'bank', balance: 0, color: COLORS[0] }); setShowModal(true); };

  const openEdit = (w) => {
    setEditingWallet(w);
    reset({ name: w.name, type: w.type, balance: w.balance, color: w.color || COLORS[0] });
    setShowModal(true);
  };

  const onSubmit = async (data) => {
    let result;
    if (editingWallet) {
      result = await dispatch(updateWallet({ id: editingWallet._id, ...data }));
      if (updateWallet.fulfilled.match(result)) toast.success('Wallet updated');
      else toast.error(result.payload || 'Update failed');
    } else {
      result = await dispatch(createWallet(data));
      if (createWallet.fulfilled.match(result)) toast.success('Wallet created');
      else toast.error(result.payload || 'Create failed');
    }
    setShowModal(false);
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this wallet? Transactions linked to it won\'t be deleted.')) return;
    const result = await dispatch(deleteWallet(id));
    if (deleteWallet.fulfilled.match(result)) toast.success('Wallet deleted');
    else toast.error(result.payload || 'Delete failed');
  };

  if (loading && !wallets.length) return <PageLoader />;

  const totalBalance = wallets.reduce((s, w) => s + (w.balance || 0), 0);

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Wallets</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your accounts and balances</p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 self-start">
          <HiOutlinePlus className="w-5 h-5" /> Add Wallet
        </button>
      </motion.div>

      {/* Total Balance Card */}
      <motion.div variants={item} className="glass-card p-6 bg-gradient-to-r from-primary-500/10 to-cyan-500/10">
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">Total Balance Across Wallets</p>
        <p className="text-3xl font-bold text-gray-900 dark:text-white">{formatCurrency(totalBalance)}</p>
      </motion.div>

      {/* Wallet Grid */}
      {wallets.length > 0 ? (
        <motion.div variants={item} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence>
            {wallets.map((w) => (
              <motion.div key={w._id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }} className="glass-card p-5 group relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-10 pointer-events-none"
                  style={{ background: `radial-gradient(circle, ${w.color || COLORS[0]}, transparent)` }} />
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
                      style={{ backgroundColor: `${w.color || COLORS[0]}20` }}>
                      {getWalletIcon(w.type)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900 dark:text-white">{w.name}</h3>
                      <span className="text-xs text-gray-500 dark:text-gray-400 capitalize">{getWalletLabel(w.type)}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(w)} className="p-2 hover:bg-gray-100 dark:hover:bg-white/10 rounded-lg">
                      <HiOutlinePencilSquare className="w-4 h-4 text-gray-500" />
                    </button>
                    <button onClick={() => handleDelete(w._id)} className="p-2 hover:bg-red-50 dark:hover:bg-red-500/10 rounded-lg">
                      <HiOutlineTrash className="w-4 h-4 text-red-500" />
                    </button>
                  </div>
                </div>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mb-3">{formatCurrency(w.balance)}</p>
                {w.stats && (
                  <div className="flex gap-4 text-xs">
                    <span className="flex items-center gap-1 text-emerald-500">
                      <HiOutlineArrowTrendingUp className="w-3.5 h-3.5" /> {formatCurrency(w.stats?.totalIncome || 0)}
                    </span>
                    <span className="flex items-center gap-1 text-red-500">
                      <HiOutlineArrowTrendingDown className="w-3.5 h-3.5" /> {formatCurrency(w.stats?.totalExpense || 0)}
                    </span>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <EmptyState icon={<HiOutlineWallet className="w-12 h-12" />} title="No wallets yet" description="Add your first wallet to start tracking" />
      )}

      {/* Modal */}
      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingWallet ? 'Edit Wallet' : 'New Wallet'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
            <input {...register('name')} className="input-field" placeholder="e.g. HDFC Savings" />
            {errors.name && <p className="text-red-500 text-xs mt-1">{errors.name.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Type</label>
            <select {...register('type')} className="input-field">
              {WALLET_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Balance</label>
            <input type="number" step="0.01" {...register('balance')} className="input-field" />
            {errors.balance && <p className="text-red-500 text-xs mt-1">{errors.balance.message}</p>}
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Color</label>
            <div className="flex gap-2 flex-wrap">
              {COLORS.map(c => (
                <button key={c} type="button" onClick={() => setValue('color', c)}
                  className="w-8 h-8 rounded-full border-2 border-transparent hover:scale-110 transition-transform"
                  style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" disabled={isSubmitting} className="btn-primary flex-1">
              {isSubmitting ? 'Saving...' : editingWallet ? 'Update' : 'Create'}
            </button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
};

export default WalletsPage;
