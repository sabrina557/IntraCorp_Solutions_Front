import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

import Spiner from "../components/Spiner";
import { isAdmin } from "../JS/utils/roles";

const AdminRoute = ({ children }) => {
  const { user, loading, initializing } = useSelector((state) => state.auth);

  if (initializing || loading) {
    return (
      <section className="route-guard">
        <Spiner />
      </section>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!isAdmin(user)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};

export default AdminRoute;
