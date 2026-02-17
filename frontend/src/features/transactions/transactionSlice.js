import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchTransactions = createAsyncThunk('transactions/fetchAll', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/transactions', { params });
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch transactions');
  }
});

export const fetchTransactionStats = createAsyncThunk('transactions/fetchStats', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/transactions/stats');
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch stats');
  }
});

export const createTransaction = createAsyncThunk('transactions/create', async (txData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/transactions', txData);
    return data.data.transaction;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to create transaction');
  }
});

export const updateTransaction = createAsyncThunk('transactions/update', async ({ id, ...txData }, { rejectWithValue }) => {
  try {
    const { data } = await api.put(`/transactions/${id}`, txData);
    return data.data.transaction;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update transaction');
  }
});

export const deleteTransaction = createAsyncThunk('transactions/delete', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/transactions/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to delete transaction');
  }
});

const transactionSlice = createSlice({
  name: 'transactions',
  initialState: {
    transactions: [],
    pagination: null,
    stats: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearTransactionError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTransactions.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchTransactions.fulfilled, (state, action) => { state.loading = false; state.transactions = action.payload.transactions; state.pagination = action.payload.pagination; })
      .addCase(fetchTransactions.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(fetchTransactionStats.pending, (state) => { state.loading = true; })
      .addCase(fetchTransactionStats.fulfilled, (state, action) => { state.loading = false; state.stats = action.payload; })
      .addCase(fetchTransactionStats.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(createTransaction.fulfilled, (state, action) => { state.transactions.unshift(action.payload); })
      .addCase(updateTransaction.fulfilled, (state, action) => {
        const idx = state.transactions.findIndex((t) => t._id === action.payload._id);
        if (idx !== -1) state.transactions[idx] = action.payload;
      })
      .addCase(deleteTransaction.fulfilled, (state, action) => {
        state.transactions = state.transactions.filter((t) => t._id !== action.payload);
      });
  },
});

export const { clearTransactionError } = transactionSlice.actions;
export default transactionSlice.reducer;
