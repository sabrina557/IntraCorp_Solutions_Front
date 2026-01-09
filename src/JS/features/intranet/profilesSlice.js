import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../../api/axios";
import { login, logout } from "../authSlice";

const mapError = (error, fallback) =>
  error.response?.data?.errors?.[0]?.message ||
  error.response?.data?.message ||
  error.message ||
  fallback;

export const fetchMyProfile = createAsyncThunk(
  "profiles/fetchMyProfile",
  async (_, thunkAPI) => {
    try {
      const response = await api.get("/intranet/profiles/me");
      return response.data.profile;
    } catch (error) {
      return thunkAPI.rejectWithValue(mapError(error, "Impossible de charger le profil"));
    }
  }
);

export const upsertMyProfile = createAsyncThunk(
  "profiles/upsertMyProfile",
  async (payload, thunkAPI) => {
    try {
      const response = await api.put("/intranet/profiles/me", payload);
      return response.data.profile;
    } catch (error) {
      return thunkAPI.rejectWithValue(mapError(error, "Impossible de mettre à jour le profil"));
    }
  }
);

export const updateMyProfile = createAsyncThunk(
  "profiles/updateMyProfile",
  async (payload, thunkAPI) => {
    try {
      const response = await api.put("/intranet/profiles/me", payload);
      return response.data.profile;
    } catch (error) {
      return thunkAPI.rejectWithValue(mapError(error, "Impossible de mettre à jour le profil"));
    }
  }
);

export const fetchProfiles = createAsyncThunk(
  "profiles/fetchAll",
  async (params = {}, thunkAPI) => {
    try {
      const response = await api.get("/intranet/profiles", { params });
      return response.data.profiles || [];
    } catch (error) {
      return thunkAPI.rejectWithValue(mapError(error, "Impossible de charger l'annuaire"));
    }
  }
);

export const fetchMyTeam = createAsyncThunk(
  "profiles/fetchMyTeam",
  async (_, thunkAPI) => {
    try {
      const response = await api.get("/intranet/profiles/team");
      return response.data;
    } catch (error) {
      return thunkAPI.rejectWithValue(mapError(error, "Impossible de charger les membres de l'équipe"));
    }
  }
);

const profilesSlice = createSlice({
  name: "profiles",
  initialState: {
    mine: null,
    list: [],
    teamMembers: [],
    teamDepartments: [],
    loading: false,
    saving: false,
    teamLoading: false,
    error: null,
    loaded: false,
    teamLoaded: false,
  },
  reducers: {
    clearProfilesError: (state) => {
      state.error = null;
    },
    resetMyProfile: (state) => {
      state.mine = null;
      state.loaded = false;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.fulfilled, (state) => {
        state.mine = null;
        state.loaded = false;
        state.error = null;
        state.teamMembers = [];
        state.teamDepartments = [];
        state.teamLoaded = false;
        state.teamLoading = false;
      })
      .addCase(logout.fulfilled, (state) => {
        state.mine = null;
        state.list = [];
        state.loading = false;
        state.saving = false;
        state.error = null;
        state.loaded = false;
        state.teamMembers = [];
        state.teamDepartments = [];
        state.teamLoading = false;
        state.teamLoaded = false;
      })
      .addCase(fetchMyProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.mine = action.payload;
        state.loaded = true;
      })
      .addCase(fetchMyProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.loaded = true;
      })
      .addCase(upsertMyProfile.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(upsertMyProfile.fulfilled, (state, action) => {
        state.saving = false;
        state.mine = action.payload;
        state.loaded = true;
      })
      .addCase(upsertMyProfile.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateMyProfile.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateMyProfile.fulfilled, (state, action) => {
        state.saving = false;
        state.mine = action.payload;
        state.loaded = true;
      })
      .addCase(updateMyProfile.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(fetchProfiles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProfiles.fulfilled, (state, action) => {
        state.loading = false;
        state.list = action.payload;
      })
      .addCase(fetchProfiles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchMyTeam.pending, (state) => {
        state.teamLoading = true;
        state.teamLoaded = false;
        state.error = null;
      })
      .addCase(fetchMyTeam.fulfilled, (state, action) => {
        state.teamLoading = false;
        state.teamLoaded = true;
        state.teamMembers = action.payload?.members || [];
        state.teamDepartments = action.payload?.departments || [];
      })
      .addCase(fetchMyTeam.rejected, (state, action) => {
        state.teamLoading = false;
        state.teamLoaded = true;
        state.error = action.payload;
      });
  },
});

export const { clearProfilesError, resetMyProfile } = profilesSlice.actions;
export default profilesSlice.reducer;
