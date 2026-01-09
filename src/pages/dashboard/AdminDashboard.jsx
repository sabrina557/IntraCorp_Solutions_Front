import { Outlet } from "react-router-dom";
import AdminSidebar from "../../components/AdminSidebar";
import "./adminDashboard.css";
const AdminDashboard = () => {
  return (
    <div className="admin-layout">
      <aside className="admin-layout__sidebar">
        <AdminSidebar />
      </aside>

      <section className="admin-layout__content">
        <Outlet />
      </section>
    </div>
  );
};

export default AdminDashboard;
