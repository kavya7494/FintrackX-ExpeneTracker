import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../utils/api';

export const fetchAdminDashboard = createAsyncThunk('admin/dashboard', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/admin/dashboard');
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch admin dashboard');
  }
});

export const fetchAdminUsers = createAsyncThunk('admin/users', async (params = {}, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/admin/users', { params });
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch users');
  }
});

export const toggleBlockUser = createAsyncThunk('admin/toggleBlock', async (userId, { rejectWithValue }) => {
  try {
    const { data } = await api.patch(`/admin/users/${userId}/toggle-block`);
    return data.data.user;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to toggle user block');
  }
});

export const fetchPlatformAnalytics = createAsyncThunk('admin/analytics', async (_, { rejectWithValue }) => {
  try {
    const { data } = await api.get('/admin/analytics');
    return data.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch analytics');
  }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState: {
    dashboard: null,
    users: [],
    userPagination: null,
    platformAnalytics: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearAdminError: (state) => { state.error = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminDashboard.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(fetchAdminDashboard.fulfilled, (state, action) => { state.loading = false; state.dashboard = action.payload; })
      .addCase(fetchAdminDashboard.rejected, (state, action) => { state.loading = false; state.error = action.payload; })
      .addCase(fetchAdminUsers.fulfilled, (state, action) => { state.users = action.payload.users; state.userPagination = action.payload.pagination; })
      .addCase(toggleBlockUser.fulfilled, (state, action) => {
        const idx = state.users.findIndex((u) => u._id === action.payload._id);
        if (idx !== -1) state.users[idx] = action.payload;
      })
      .addCase(fetchPlatformAnalytics.fulfilled, (state, action) => { state.platformAnalytics = action.payload; });
  },
});

export const { clearAdminError } = adminSlice.actions;
export default adminSlice.reducer;
