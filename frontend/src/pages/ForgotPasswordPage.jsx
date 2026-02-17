import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { motion } from 'framer-motion';
import { forgotPassword } from '../features/auth/authSlice';
import toast from 'react-hot-toast';
import { HiOutlineEnvelope, HiOutlineArrowLeft } from 'react-icons/hi2';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
});

const ForgotPasswordPage = () => {
  const dispatch = useDispatch();
  const [sent, setSent] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data) => {
    const result = await dispatch(forgotPassword(data.email));
    if (forgotPassword.fulfilled.match(result)) {
      setSent(true);
      toast.success('Reset link sent if account exists');
    } else {
      toast.error(result.payload || 'Failed to send reset email');
    }
  };

  if (sent) {
    return (
      <div className="text-center">
        <div className="w-16 h-16 rounded-2xl bg-primary-50 dark:bg-primary-500/10 flex items-center justify-center mx-auto mb-6 text-3xl">
          ✉️
        </div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-3">Check your email</h2>
        <p className="text-gray-500 dark:text-gray-400 mb-8">If an account exists, we've sent a password reset link.</p>
        <Link to="/login" className="btn-primary inline-flex items-center gap-2">
          <HiOutlineArrowLeft className="w-4 h-4" /> Back to Login
        </Link>
      </div>
    );
  }

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Forgot password?</h2>
      <p className="text-gray-500 dark:text-gray-400 mb-8">Enter your email and we'll send you a reset link</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email</label>
          <div className="relative">
            <HiOutlineEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input type="email" {...register('email')} className="input-field pl-11" placeholder="you@example.com" />
          </div>
          {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>}
        </div>

        <motion.button type="submit" disabled={isSubmitting} whileTap={{ scale: 0.98 }} className="btn-primary w-full">
          {isSubmitting ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mx-auto" /> : 'Send Reset Link'}
        </motion.button>
      </form>

      <p className="text-center mt-6">
        <Link to="/login" className="text-sm text-primary-500 hover:text-primary-600 font-medium inline-flex items-center gap-1">
          <HiOutlineArrowLeft className="w-4 h-4" /> Back to Login
        </Link>
      </p>
    </div>
  );
};

export default ForgotPasswordPage;
