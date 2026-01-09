import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../../api/axios";

const errorMessage = (error, fallback) =>
  error.response?.data?.errors?.[0]?.message ||
  error.response?.data?.message ||
  error.message ||
  fallback;

export const fetchDocuments = createAsyncThunk(
  "documents/fetchAll",
  async (params = {}, thunkAPI) => {
    try {
      const response = await api.get("/intranet/documents", { params });
      return response.data.documents || [];
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error, "Failed to load documents"));
    }
  }
);

export const fetchDocumentById = createAsyncThunk(
  "documents/fetchById",
  async (id, thunkAPI) => {
    try {
      const response = await api.get(`/intranet/documents/${id}`);
      return response.data.document;
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error, "Failed to load document"));
    }
  }
);

export const createDocument = createAsyncThunk(
  "documents/create",
  async (payload, thunkAPI) => {
    try {
      const response = await api.post("/intranet/documents", payload);
      return response.data.document;
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error, "Failed to publish document"));
    }
  }
);

export const updateDocument = createAsyncThunk(
  "documents/update",
  async ({ id, changes }, thunkAPI) => {
    try {
      const response = await api.patch(`/intranet/documents/${id}`, changes);
      return response.data.document;
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error, "Failed to update document"));
    }
  }
);

export const toggleArchiveDocument = createAsyncThunk(
  "documents/toggleArchive",
  async (id, thunkAPI) => {
    try {
      const response = await api.patch(`/intranet/documents/${id}/archive`);
      return response.data.document;
    } catch (error) {
      return thunkAPI.rejectWithValue(errorMessage(error, "Failed to update archive state"));
    }
  }
);

const documentsSlice = createSlice({
  name: "documents",
  initialState: {
    items: [],
    current: null,
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearDocumentError: (state) => {
      state.error = null;
    },
    clearCurrentDocument: (state) => {
      state.current = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDocuments.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDocuments.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchDocuments.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchDocumentById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDocumentById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchDocumentById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createDocument.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createDocument.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
        state.current = action.payload;
      })
      .addCase(createDocument.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateDocument.fulfilled, (state, action) => {
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item._id === updated._id ? updated : item
        );
        if (state.current?._id === updated._id) {
          state.current = updated;
        }
      })
      .addCase(toggleArchiveDocument.fulfilled, (state, action) => {
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item._id === updated._id ? updated : item
        );
        if (state.current?._id === updated._id) {
          state.current = updated;
        }
      })
      .addMatcher(
        (action) =>
          [updateDocument.rejected.type, toggleArchiveDocument.rejected.type].includes(
            action.type
          ),
        (state, action) => {
          state.error = action.payload;
        }
      );
  },
});

export const { clearDocumentError, clearCurrentDocument } = documentsSlice.actions;
export default documentsSlice.reducer;
