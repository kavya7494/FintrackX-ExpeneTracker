import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import walletReducer from '../features/wallets/walletSlice';
import transactionReducer from '../features/transactions/transactionSlice';
import analyticsReducer from '../features/analytics/analyticsSlice';
import budgetReducer from '../features/budgets/budgetSlice';
import adminReducer from '../features/admin/adminSlice';
import themeReducer from '../features/theme/themeSlice';

const store = configureStore({
  reducer: {
    auth: authReducer,
    wallets: walletReducer,
    transactions: transactionReducer,
    analytics: analyticsReducer,
    budgets: budgetReducer,
    admin: adminReducer,
    theme: themeReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export default store;
