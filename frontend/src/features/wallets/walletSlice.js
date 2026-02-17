import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchWallets = createAsyncThunk('wallets/fetchAll', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/wallets');
    return data.data.wallets;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch wallets');
  }
});

export const fetchWalletById = createAsyncThunk('wallets/fetchById', async (id, { rejectWithValue }) => {
  try {
    const { data } = await api.get(`/wallets/${id}`);
    return data.data.wallet;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch wallet');
  }
});

export const createWallet = createAsyncThunk('wallets/create', async (walletData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/wallets', walletData);
    return data.data.wallet;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to create wallet');
  }
});

export const updateWallet = createAsyncThunk('wallets/update', async ({ id, ...walletData }, { rejectWithValue }) => {
  try {
    const { data } = await api.put(`/wallets/${id}`, walletData);
    return data.data.wallet;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update wallet');
  }
});

export const deleteWallet = createAsyncThunk('wallets/delete', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/wallets/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to delete wallet');
  }
});

const walletSlice = createSlice({
  name: 'wallets',
  initialState: {
    wallets: [],
    selectedWallet: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearWalletError: (state) => { state.error = null; },
    clearSelectedWallet: (state) => { state.selectedWallet = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchWallets.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchWallets.fulfilled, (state, action) => { state.loading = false; state.wallets = action.payload; })
      .addCase(fetchWallets.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(fetchWalletById.pending, (state) => { state.loading = true; })
      .addCase(fetchWalletById.fulfilled, (state, action) => { state.loading = false; state.selectedWallet = action.payload; })
      .addCase(fetchWalletById.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(createWallet.fulfilled, (state, action) => { state.wallets.unshift({ ...action.payload, totalIncome: 0, totalExpense: 0, transactionCount: 0 }); })
      .addCase(updateWallet.fulfilled, (state, action) => {
        const idx = state.wallets.findIndex((w) => w._id === action.payload._id);
        if (idx !== -1) state.wallets[idx] = { ...state.wallets[idx], ...action.payload };
      })
      .addCase(deleteWallet.fulfilled, (state, action) => {
        state.wallets = state.wallets.filter((w) => w._id !== action.payload);
      });
  },
});

export const { clearWalletError, clearSelectedWallet } = walletSlice.actions;
export default walletSlice.reducer;
