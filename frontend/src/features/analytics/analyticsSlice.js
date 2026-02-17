import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchDashboardAnalytics = createAsyncThunk('analytics/dashboard', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/analytics/dashboard', { params });
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch analytics');
  }
});

export const fetchInsights = createAsyncThunk('analytics/insights', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/analytics/insights', { params });
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch insights');
  }
});

export const fetchIncomeVsExpense = createAsyncThunk('analytics/incomeVsExpense', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/analytics/income-vs-expense', { params });
    return data.data.chart;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch chart data');
  }
});

export const fetchCategoryBreakdown = createAsyncThunk('analytics/categoryBreakdown', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/analytics/category-breakdown', { params });
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch category data');
  }
});

export const fetchSavingsGrowth = createAsyncThunk('analytics/savingsGrowth', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/analytics/savings-growth', { params });
    return data.data.chart;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch savings data');
  }
});

export const fetchSpendingTrend = createAsyncThunk('analytics/spendingTrend', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/analytics/spending-trend', { params });
    return data.data.chart;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch spending trend');
  }
});

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState: {
    dashboard: null,
    insights: null,
    incomeVsExpense: [],
    categoryBreakdown: null,
    savingsGrowth: [],
    spendingTrend: [],
    loading: false,
    error: null,
  },
  reducers: {
    clearAnalyticsError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardAnalytics.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchDashboardAnalytics.fulfilled, (state, action) => { state.loading = false; state.dashboard = action.payload; })
      .addCase(fetchDashboardAnalytics.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(fetchInsights.fulfilled, (state, action) => { state.insights = action.payload; })
      .addCase(fetchIncomeVsExpense.fulfilled, (state, action) => { state.incomeVsExpense = action.payload; })
      .addCase(fetchCategoryBreakdown.fulfilled, (state, action) => { state.categoryBreakdown = action.payload; })
      .addCase(fetchSavingsGrowth.fulfilled, (state, action) => { state.savingsGrowth = action.payload; })
      .addCase(fetchSpendingTrend.fulfilled, (state, action) => { state.spendingTrend = action.payload; });
  },
});

export const { clearAnalyticsError } = analyticsSlice.actions;
export default analyticsSlice.reducer;
