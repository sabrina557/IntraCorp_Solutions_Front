import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../../api/axios";

const normalizeError = (error, fallback) =>
  error.response?.data?.errors?.[0]?.message ||
  error.response?.data?.message ||
  error.message ||
  fallback;

export const fetchNews = createAsyncThunk(
  "news/fetchAll",
  async (params = {}, thunkAPI) => {
    try {
      const response = await api.get("/intranet/news", { params });
      return response.data.posts || [];
    } catch (error) {
      return thunkAPI.rejectWithValue(normalizeError(error, "Impossible de charger les actualités"));
    }
  }
);

export const fetchNewsById = createAsyncThunk(
  "news/fetchById",
  async (id, thunkAPI) => {
    try {
      const response = await api.get(`/intranet/news/${id}`);
      return response.data.post;
    } catch (error) {
      return thunkAPI.rejectWithValue(normalizeError(error, "Impossible de charger l'actualité"));
    }
  }
);

export const createNews = createAsyncThunk(
  "news/create",
  async (payload, thunkAPI) => {
    try {
      const isFormData = typeof FormData !== "undefined" && payload instanceof FormData;
      const response = await api.post("/intranet/news", payload, {
        headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
      });
      return response.data.post;
    } catch (error) {
      return thunkAPI.rejectWithValue(normalizeError(error, "Impossible de publier l'actualité"));
    }
  }
);

export const updateNews = createAsyncThunk(
  "news/update",
  async ({ id, changes }, thunkAPI) => {
    try {
      const isFormData =
        typeof FormData !== "undefined" && changes instanceof FormData;
      const response = await api.patch(`/intranet/news/${id}`, changes, {
        headers: isFormData ? { "Content-Type": "multipart/form-data" } : undefined,
      });
      return response.data.post;
    } catch (error) {
      return thunkAPI.rejectWithValue(normalizeError(error, "Impossible de mettre à jour l'actualité"));
    }
  }
);

export const togglePinNews = createAsyncThunk(
  "news/togglePin",
  async (id, thunkAPI) => {
    try {
      const response = await api.patch(`/intranet/news/${id}/pin`);
      return response.data.post;
    } catch (error) {
      return thunkAPI.rejectWithValue(normalizeError(error, "Impossible de mettre à jour l'épingle"));
    }
  }
);

export const deleteNews = createAsyncThunk(
  "news/delete",
  async (id, thunkAPI) => {
    try {
      const response = await api.delete(`/intranet/news/${id}`);
      return response.data.deletedId || id;
    } catch (error) {
      return thunkAPI.rejectWithValue(normalizeError(error, "Impossible de supprimer l'actualité"));
    }
  }
);

const newsSlice = createSlice({
  name: "news",
  initialState: {
    items: [],
    current: null,
    loading: false,
    saving: false,
    deletingIds: [],
    error: null,
  },
  reducers: {
    clearCurrentNews: (state) => {
      state.current = null;
    },
    clearNewsError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchNews.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNews.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchNews.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchNewsById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchNewsById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchNewsById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createNews.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createNews.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
      })
      .addCase(createNews.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateNews.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(updateNews.fulfilled, (state, action) => {
        state.saving = false;
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item._id === updated._id ? updated : item
        );
        if (state.current?._id === updated._id) {
          state.current = updated;
        }
      })
      .addCase(updateNews.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(togglePinNews.fulfilled, (state, action) => {
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item._id === updated._id ? updated : item
        );
        if (state.current?._id === updated._id) {
          state.current = updated;
        }
      })
      .addCase(togglePinNews.rejected, (state, action) => {
        state.error = action.payload;
      })
      .addCase(deleteNews.pending, (state, action) => {
        state.error = null;
        const id = action.meta.arg;
        if (!state.deletingIds.includes(id)) {
          state.deletingIds.push(id);
        }
      })
      .addCase(deleteNews.fulfilled, (state, action) => {
        const deletedId = action.payload;
        state.items = state.items.filter((item) => item._id !== deletedId);
        if (state.current?._id === deletedId) {
          state.current = null;
        }
        state.deletingIds = state.deletingIds.filter((id) => id !== deletedId);
      })
      .addCase(deleteNews.rejected, (state, action) => {
        state.error = action.payload;
        const id = action.meta.arg;
        state.deletingIds = state.deletingIds.filter((entry) => entry !== id);
      });
  },
});

export const { clearCurrentNews, clearNewsError } = newsSlice.actions;
export default newsSlice.reducer;
