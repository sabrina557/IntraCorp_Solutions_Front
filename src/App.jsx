import "./App.css";
import { Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useMemo, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import AdminDashboard from "./pages/dashboard/AdminDashboard";
import Unauthorized from "./pages/Unauthorized";
import NavBare from "./components/NavBare";
import Footer from "./components/Footer";
import MangeUsers from "./pages/dashboard/MangeUsers";
import Settings from "./pages/dashboard/Settings";
import Profile from "./pages/dashboard/Profile";
import News from "./pages/dashboard/News";
import MemberDashboard from "./pages/dashboard/MemberDashboard";
import MemberNews from "./pages/dashboard/MemberNews";
import MemberRequests from "./pages/dashboard/MemberRequests";
import Team from "./pages/dashboard/Team";
import Spiner from "./components/Spiner";
import AdminRoute from "./routes/AdminRoute";
import { current, clearSuccess, markInitialized } from "./JS/features/authSlice";
import { isAdmin } from "./JS/utils/roles";

function App() {
  const dispatch = useDispatch();
  const { user, success, initializing } = useSelector((state) => state.auth);
  const bootstrappedRef = useRef(false);

  useEffect(() => {
    if (bootstrappedRef.current) return;
    bootstrappedRef.current = true;
    const hasSession = typeof window !== "undefined" &&
      window.localStorage.getItem("authSession");
    if (hasSession) {
      dispatch(current());
    } else {
      dispatch(markInitialized());
    }
  }, [dispatch]);

  useEffect(() => {
    if (!success) return;

    const message = Array.isArray(success)
      ? success.join(" ")
      : String(success || "");

    const isLoginMessage = message.toLowerCase().includes("login");
    if (isLoginMessage) {
      toast.dismiss("auth/login-success");
      toast.success(message, { toastId: "auth/login-success" });
    }

    dispatch(clearSuccess());
  }, [success, dispatch]);

  const defaultRedirect = useMemo(() => {
    if (!user) return "/login";
    return isAdmin(user) ? "/admin/dashboard/news" : "/workspace/news";
  }, [user]);

  return (
    <div className="app-shell">
      {user && !initializing && <NavBare />}
      <main className="content-surface">
        {initializing ? (
          <div className="app-loader">
            <Spiner />
          </div>
        ) : (
          <Routes>
            <Route
              path="/"
              element={
                user ? (
                  <Navigate to={defaultRedirect} replace />
                ) : (
                  <Login />
                )
              }
            />
            <Route
              path="/login"
              element={
                user ? (
                  <Navigate to={defaultRedirect} replace />
                ) : (
                  <Login />
                )
              }
            />

            <Route
              path="/admin/dashboard/*"
              element={
                <AdminRoute>
                  <AdminDashboard />
                </AdminRoute>
              }
            >
              <Route index element={<News />} />
              <Route path="settings" element={<Settings />} />
              <Route path="register" element={<Register />} />
              <Route path="manageusers" element={<MangeUsers />} />
              <Route path="news" element={<News />} />
            </Route>

            <Route
              path="/workspace/*"
              element={
                user ? (
                  isAdmin(user) ? (
                    <Navigate to="/admin/dashboard/news" replace />
                  ) : (
                    <MemberDashboard />
                  )
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            >
              <Route index element={<MemberNews />} />
              <Route path="news" element={<MemberNews />} />
              <Route path="team" element={<Team />} />
              <Route path="profile" element={<Profile />} />
              <Route path="requests" element={<MemberRequests />} />
            </Route>

            <Route
              path="/profile"
              element={
                user ? (
                  isAdmin(user) ? (
                    <Profile />
                  ) : (
                    <Navigate to="/workspace/profile" replace />
                  )
                ) : (
                  <Navigate to="/login" replace />
                )
              }
            />

            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        )}
      </main>

      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme="colored"
      />

      {user && !initializing && <Footer />}
    </div>
  );
}

export default App;
