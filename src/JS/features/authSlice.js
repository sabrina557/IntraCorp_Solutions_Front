import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../api/axios";
import { normalizeRole } from "../utils/roles";

const SESSION_FLAG_KEY = "authSession";

const persistSessionFlag = (active) => {
  if (typeof window === "undefined") return;
  if (active) {
    window.localStorage.setItem(SESSION_FLAG_KEY, "active");
  } else {
    window.localStorage.removeItem(SESSION_FLAG_KEY);
  }
};

const resolveNextRoute = (user) => {
  if (!user) return "/login";
  const role = user?.role?.titre || user?.roleTitre;
  if (role === "ADMIN") return "/admin/dashboard/news";
  return "/workspace/news";
};

const initialState = {
  user: null,
  loading: false,
  initializing: true,
  errors: null,
  success: null,
  nextRoute: "/login",
};

const buildErrorPayload = (error, fallbackMessage) => {
  if (error?.response?.data?.errors) {
    return error.response.data.errors;
  }
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallbackMessage;
};

export const register = createAsyncThunk(
  "auth/register",
  async (newUser, thunkAPI) => {
    try {
      const { data } = await api.post("/auth/register", newUser);
      return { message: data.message };
    } catch (error) {
      return thunkAPI.rejectWithValue(
        buildErrorPayload(error, "Inscription échouée")
      );
    }
  }
);

export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password }, thunkAPI) => {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      const normalizedUser = {
        ...data.user,
        role: normalizeRole(data.user?.role),
      };
      persistSessionFlag(true);
      return {
        user: normalizedUser,
        message: data.message,
      };
    } catch (error) {
      persistSessionFlag(false);
      return thunkAPI.rejectWithValue(
        buildErrorPayload(error, "Échec de la connexion")
      );
    }
  }
);

export const logout = createAsyncThunk(
  "auth/logout",
  async (navigate, thunkAPI) => {
    try {
      await api.post("/auth/logout");
      persistSessionFlag(false);
      if (typeof navigate === "function") {
        navigate("/login");
      }
    } catch (error) {
      return thunkAPI.rejectWithValue(
        buildErrorPayload(error, "Échec de la déconnexion")
      );
    }
  }
);

export const current = createAsyncThunk(
  "auth/current",
  async (_, thunkAPI) => {
    try {
      const { data } = await api.get("/auth/current");
      if (!data?.user) {
        persistSessionFlag(false);
        return null;
      }
      persistSessionFlag(true);
      return {
        ...data.user,
        role: normalizeRole(data.user?.role),
      };
    } catch (error) {
      if (error?.response?.status === 401) {
        persistSessionFlag(false);
        return thunkAPI.fulfillWithValue(null);
      }
      persistSessionFlag(false);
      return thunkAPI.rejectWithValue(
        buildErrorPayload(error, "Impossible de récupérer l'utilisateur courant")
      );
    }
  }
);

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearErrors: (state) => {
      state.errors = null;
    },
    clearSuccess: (state) => {
      state.success = null;
    },
    markInitialized: (state) => {
      state.initializing = false;
      if (!state.user) {
        state.nextRoute = "/login";
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.errors = null;
        state.success = null;
      })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false;
        state.success = action.payload.message;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.errors = action.payload;
      })
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.errors = null;
        state.success = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.success = action.payload.message;
        state.initializing = false;
        state.errors = null;
        state.nextRoute = resolveNextRoute(action.payload.user);
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.errors = action.payload;
        state.user = null;
        state.initializing = false;
        state.nextRoute = "/login";
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.success = null;
        state.errors = null;
        state.nextRoute = "/login";
      })
      .addCase(logout.rejected, (state, action) => {
        state.errors = action.payload;
      })
      .addCase(current.pending, (state) => {
        state.initializing = true;
        state.errors = null;
      })
      .addCase(current.fulfilled, (state, action) => {
        state.initializing = false;
        state.user = action.payload;
        state.nextRoute = resolveNextRoute(action.payload);
      })
      .addCase(current.rejected, (state, action) => {
        state.initializing = false;
        state.user = null;
        state.errors = action.payload;
        state.nextRoute = "/login";
      });
  },
});

export const { clearErrors, clearSuccess, markInitialized } = authSlice.actions;
export default authSlice.reducer;
