import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { updateProfile } from '../features/auth/authSlice';
import { toggleTheme } from '../features/theme/themeSlice';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import toast from 'react-hot-toast';
import {
  HiOutlineUser, HiOutlineSun, HiOutlineMoon,
  HiOutlineShieldCheck, HiOutlinePaintBrush
} from 'react-icons/hi2';

const profileSchema = z.object({
  name: z.string().min(2, 'Min 2 chars').max(50),
  email: z.string().email('Valid email required'),
  currency: z.string().min(1),
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Required'),
  newPassword: z.string().min(8, 'Min 8 characters'),
  confirmPassword: z.string(),
}).refine(d => d.newPassword === d.confirmPassword, { message: 'Passwords must match', path: ['confirmPassword'] });

const container = { hidden: {}, show: { transition: { staggerChildren: 0.08 } } };
const item = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } };

const SettingsPage = () => {
  const dispatch = useDispatch();
  const { user } = useSelector(s => s.auth);
  const { mode } = useSelector(s => s.theme);
  const [tab, setTab] = useState('profile');

  const profileForm = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name || '', email: user?.email || '', currency: user?.currency || 'INR' }
  });

  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' }
  });

  const handleProfile = async (data) => {
    const result = await dispatch(updateProfile(data));
    if (updateProfile.fulfilled.match(result)) toast.success('Profile updated');
    else toast.error(result.payload || 'Update failed');
  };

  const handlePassword = async (data) => {
    try {
      const { default: api } = await import('../utils/api');
      await api.put('/auth/profile', { password: data.newPassword, currentPassword: data.currentPassword });
      toast.success('Password changed');
      passwordForm.reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    }
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: HiOutlineUser },
    { id: 'security', label: 'Security', icon: HiOutlineShieldCheck },
    { id: 'appearance', label: 'Appearance', icon: HiOutlinePaintBrush },
  ];

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={item}>
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">Manage your account preferences</p>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={item} className="flex gap-2 border-b border-gray-200 dark:border-gray-700 pb-0">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id ? 'border-primary-500 text-primary-500' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </motion.div>

      {/* Profile Tab */}
      {tab === 'profile' && (
        <motion.div variants={item} className="glass-card p-6 max-w-lg">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Profile Information</h3>
          <form onSubmit={profileForm.handleSubmit(handleProfile)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Name</label>
              <input {...profileForm.register('name')} className="input-field" />
              {profileForm.formState.errors.name && <p className="text-red-500 text-xs mt-1">{profileForm.formState.errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
              <input type="email" {...profileForm.register('email')} className="input-field" />
              {profileForm.formState.errors.email && <p className="text-red-500 text-xs mt-1">{profileForm.formState.errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Currency</label>
              <select {...profileForm.register('currency')} className="input-field">
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </div>
            <button type="submit" disabled={profileForm.formState.isSubmitting} className="btn-primary">
              {profileForm.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </motion.div>
      )}

      {/* Security Tab */}
      {tab === 'security' && (
        <motion.div variants={item} className="glass-card p-6 max-w-lg">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Change Password</h3>
          <form onSubmit={passwordForm.handleSubmit(handlePassword)} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Current Password</label>
              <input type="password" {...passwordForm.register('currentPassword')} className="input-field" />
              {passwordForm.formState.errors.currentPassword && <p className="text-red-500 text-xs mt-1">{passwordForm.formState.errors.currentPassword.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">New Password</label>
              <input type="password" {...passwordForm.register('newPassword')} className="input-field" />
              {passwordForm.formState.errors.newPassword && <p className="text-red-500 text-xs mt-1">{passwordForm.formState.errors.newPassword.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Confirm New Password</label>
              <input type="password" {...passwordForm.register('confirmPassword')} className="input-field" />
              {passwordForm.formState.errors.confirmPassword && <p className="text-red-500 text-xs mt-1">{passwordForm.formState.errors.confirmPassword.message}</p>}
            </div>
            <button type="submit" disabled={passwordForm.formState.isSubmitting} className="btn-primary">
              {passwordForm.formState.isSubmitting ? 'Changing...' : 'Change Password'}
            </button>
          </form>
        </motion.div>
      )}

      {/* Appearance Tab */}
      {tab === 'appearance' && (
        <motion.div variants={item} className="glass-card p-6 max-w-lg">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Theme</h3>
          <div className="flex gap-4">
            <button onClick={() => { if (mode !== 'dark') dispatch(toggleTheme()); }}
              className={`flex-1 p-6 rounded-2xl border-2 transition-all ${
                mode === 'dark' ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-gray-200 dark:border-gray-700'
              }`}>
              <HiOutlineMoon className="w-8 h-8 mx-auto mb-2 text-indigo-500" />
              <p className="font-medium text-gray-900 dark:text-white">Dark</p>
              <p className="text-xs text-gray-500">Easy on the eyes</p>
            </button>
            <button onClick={() => { if (mode !== 'light') dispatch(toggleTheme()); }}
              className={`flex-1 p-6 rounded-2xl border-2 transition-all ${
                mode === 'light' ? 'border-primary-500 bg-primary-50 dark:bg-primary-500/10' : 'border-gray-200 dark:border-gray-700'
              }`}>
              <HiOutlineSun className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
              <p className="font-medium text-gray-900 dark:text-white">Light</p>
              <p className="text-xs text-gray-500">Classic bright</p>
            </button>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
};

export default SettingsPage;
