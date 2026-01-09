import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import "./adminSide.css";
const AdminSidebar = () => {
  const { user } = useSelector((state) => state.auth);
  const displayName = user?.userName || "Admin";
  const avatarSrc = user?.profilePic || "/uploads/avatar.png";
  return (
    <div className="side">
      <div className="user-badge sidebar-user-badge">
        <img
          src={avatarSrc}
          alt={displayName}
          className="user-avatar"
          loading="lazy"
        />
        <span>Bonjour {displayName} !</span>
      </div>
      <p className="side__title">Console administrateur</p>
      <ul>
         <li>
          <Link to="/admin/dashboard/news">
            <span>Actualités</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/dashboard/register">
            <span>Ajouter un utilisateur</span>
          </Link>
        </li>
        <li>
          <Link to="/admin/dashboard/manageusers">
            <span>Gérer les utilisateurs</span>
          </Link>
        </li>
       
        <li>
          <Link to="/admin/dashboard/settings">
            <span>Paramètres</span>
          </Link>
        </li>
      </ul>
    </div>
  );
};

export default AdminSidebar;
