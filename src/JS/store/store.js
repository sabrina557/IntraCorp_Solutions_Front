import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../features/authSlice";
import userReducer from "../features/userSlice";
import profilesReducer from "../features/intranet/profilesSlice";
import newsReducer from "../features/intranet/newsSlice";
import ticketsReducer from "../features/intranet/ticketsSlice";

const store = configureStore({
  reducer: {
    auth: authReducer,
    user: userReducer,
    profiles: profilesReducer,
    news: newsReducer,
    tickets: ticketsReducer,
  },
});

export default store;
