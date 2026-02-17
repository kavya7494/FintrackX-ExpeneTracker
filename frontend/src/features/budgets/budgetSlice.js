import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchBudgets = createAsyncThunk('budgets/fetchAll', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/budgets', { params });
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch budgets');
  }
});

export const createBudget = createAsyncThunk('budgets/create', async (budgetData, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/budgets', budgetData);
    return data.data.budget;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to create budget');
  }
});

export const updateBudget = createAsyncThunk('budgets/update', async ({ id, ...budgetData }, { rejectWithValue }) => {
  try {
    const { data } = await api.put(`/budgets/${id}`, budgetData);
    return data.data.budget;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update budget');
  }
});

export const deleteBudget = createAsyncThunk('budgets/delete', async (id, { rejectWithValue }) => {
  try {
    await api.delete(`/budgets/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to delete budget');
  }
});

const budgetSlice = createSlice({
  name: 'budgets',
  initialState: {
    budgets: [],
    month: null,
    year: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearBudgetError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBudgets.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchBudgets.fulfilled, (state, action) => {
        state.loading = false;
        state.budgets = action.payload.budgets;
        state.month = action.payload.month;
        state.year = action.payload.year;
      })
      .addCase(fetchBudgets.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(createBudget.fulfilled, (state, action) => {
        const idx = state.budgets.findIndex((b) => b.category === action.payload.category);
        if (idx !== -1) {
          state.budgets[idx] = { ...state.budgets[idx], ...action.payload };
        } else {
          state.budgets.push({ ...action.payload, spent: 0, percentage: 0, status: 'safe' });
        }
      })
      .addCase(updateBudget.fulfilled, (state, action) => {
        const idx = state.budgets.findIndex((b) => b._id === action.payload._id);
        if (idx !== -1) state.budgets[idx] = { ...state.budgets[idx], ...action.payload };
      })
      .addCase(deleteBudget.fulfilled, (state, action) => {
        state.budgets = state.budgets.filter((b) => b._id !== action.payload);
      });
  },
});

export const { clearBudgetError } = budgetSlice.actions;
export default budgetSlice.reducer;
