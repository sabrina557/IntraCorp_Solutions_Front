import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import api from "../../../api/axios";

const getErrorMessage = (error, fallback) =>
  error.response?.data?.errors?.[0]?.message ||
  error.response?.data?.message ||
  error.message ||
  fallback;

export const fetchTickets = createAsyncThunk(
  "tickets/fetchAll",
  async (params = {}, thunkAPI) => {
    try {
      const response = await api.get("/intranet/tickets", { params });
      return response.data.tickets || [];
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load tickets"));
    }
  }
);

export const fetchTicketById = createAsyncThunk(
  "tickets/fetchById",
  async (id, thunkAPI) => {
    try {
      const response = await api.get(`/intranet/tickets/${id}`);
      return response.data.ticket;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to load ticket"));
    }
  }
);

export const createTicket = createAsyncThunk(
  "tickets/create",
  async (payload, thunkAPI) => {
    try {
      const response = await api.post("/intranet/tickets", payload);
      return response.data.ticket;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to create ticket"));
    }
  }
);

export const updateTicket = createAsyncThunk(
  "tickets/update",
  async ({ id, changes }, thunkAPI) => {
    try {
      const response = await api.patch(`/intranet/tickets/${id}`, changes);
      return response.data.ticket;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to update ticket"));
    }
  }
);

export const addTicketComment = createAsyncThunk(
  "tickets/comment",
  async ({ id, message, attachments }, thunkAPI) => {
    try {
      const response = await api.post(`/intranet/tickets/${id}/comments`, {
        message,
        attachments,
      });
      return response.data.ticket;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to add comment"));
    }
  }
);

export const assignTicket = createAsyncThunk(
  "tickets/assign",
  async ({ id, assignee }, thunkAPI) => {
    try {
      const response = await api.post(`/intranet/tickets/${id}/assign`, {
        assignee,
      });
      return response.data.ticket;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to assign ticket"));
    }
  }
);

export const watchTicket = createAsyncThunk(
  "tickets/watch",
  async (id, thunkAPI) => {
    try {
      const response = await api.post(`/intranet/tickets/${id}/watch`);
      return response.data.ticket;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to watch ticket"));
    }
  }
);

export const unwatchTicket = createAsyncThunk(
  "tickets/unwatch",
  async (id, thunkAPI) => {
    try {
      const response = await api.delete(`/intranet/tickets/${id}/watch`);
      return response.data.ticket;
    } catch (error) {
      return thunkAPI.rejectWithValue(getErrorMessage(error, "Failed to unwatch ticket"));
    }
  }
);

const ticketsSlice = createSlice({
  name: "tickets",
  initialState: {
    items: [],
    current: null,
    loading: false,
    saving: false,
    error: null,
  },
  reducers: {
    clearTicketError: (state) => {
      state.error = null;
    },
    clearCurrentTicket: (state) => {
      state.current = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTickets.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTickets.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload;
      })
      .addCase(fetchTickets.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchTicketById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTicketById.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchTicketById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createTicket.pending, (state) => {
        state.saving = true;
        state.error = null;
      })
      .addCase(createTicket.fulfilled, (state, action) => {
        state.saving = false;
        state.items.unshift(action.payload);
        state.current = action.payload;
      })
      .addCase(createTicket.rejected, (state, action) => {
        state.saving = false;
        state.error = action.payload;
      })
      .addCase(updateTicket.fulfilled, (state, action) => {
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item._id === updated._id ? updated : item
        );
        if (state.current?._id === updated._id) {
          state.current = updated;
        }
      })
      .addCase(addTicketComment.fulfilled, (state, action) => {
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item._id === updated._id ? updated : item
        );
        if (state.current?._id === updated._id) {
          state.current = updated;
        }
      })
      .addCase(assignTicket.fulfilled, (state, action) => {
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item._id === updated._id ? updated : item
        );
        if (state.current?._id === updated._id) {
          state.current = updated;
        }
      })
      .addCase(watchTicket.fulfilled, (state, action) => {
        const updated = action.payload;
        state.items = state.items.map((item) =>
          item._id === updated._id ? updated : item
        );
        if (state.current?._id === updated._id) {
          state.current = updated;
        }
      })
      .addCase(unwatchTicket.fulfilled, (state, action) => {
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
          [
            updateTicket.rejected.type,
            addTicketComment.rejected.type,
            assignTicket.rejected.type,
            watchTicket.rejected.type,
            unwatchTicket.rejected.type,
          ].includes(action.type),
        (state, action) => {
          state.error = action.payload;
        }
      );
  },
});

export const { clearTicketError, clearCurrentTicket } = ticketsSlice.actions;
export default ticketsSlice.reducer;
