import { useMemo } from "react";
import { useSelector } from "react-redux";
import { NavLink, Outlet } from "react-router-dom";
import Card from "react-bootstrap/Card";
import Badge from "react-bootstrap/Badge";
import Spiner from "../../components/Spiner";
import { getUserRole, isAdmin } from "../../JS/utils/roles";
import { ROLE_LABELS, ROLES } from "../../JS/constants/roles";
import "./memberDashboard.css";

const menuIcons = {
  profile: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12.75a4.5 4.5 0 1 0-4.5-4.5 4.51 4.51 0 0 0 4.5 4.5zm0-7.5a3 3 0 1 1-3 3 3 3 0 0 1 3-3zm0 9.5c-4.63 0-8.25 2.54-8.25 5.75a.75.75 0 0 0 1.5 0c0-2.36 3-4.25 6.75-4.25s6.75 1.89 6.75 4.25a.75.75 0 0 0 1.5 0c0-3.21-3.62-5.75-8.25-5.75z"
      />
    </svg>
  ),
  news: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M19.5 3h-15A1.5 1.5 0 0 0 3 4.5v15A1.5 1.5 0 0 0 4.5 21h15a1.5 1.5 0 0 0 1.5-1.5v-15A1.5 1.5 0 0 0 19.5 3Zm0 16.5h-15v-15h15ZM7.5 7.5h5a.75.75 0 0 0 0-1.5h-5a.75.75 0 0 0 0 1.5Zm0 3h9a.75.75 0 0 0 0-1.5h-9a.75.75 0 0 0 0 1.5Zm0 3h9a.75.75 0 0 0 0-1.5h-9a.75.75 0 0 0 0 1.5Zm0 3h9a.75.75 0 0 0 0-1.5h-9a.75.75 0 0 0 0 1.5Z"
      />
    </svg>
  ),
  requests: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.25 2h-12.5A2.76 2.76 0 0 0 3 4.75v10.5A2.76 2.76 0 0 0 5.75 18h3.58l1.83 3.18a.75.75 0 0 0 1.32 0L14.31 18h3.94A2.76 2.76 0 0 0 21 15.25v-10.5A2.76 2.76 0 0 0 18.25 2ZM19.5 15.25a1.26 1.26 0 0 1-1.25 1.25h-4.34a.75.75 0 0 0-.64.37L12 19.67l-1.27-2.8a.75.75 0 0 0-.68-.42H5.75a1.26 1.26 0 0 1-1.25-1.25v-10.5A1.26 1.26 0 0 1 5.75 3h12.5a1.26 1.26 0 0 1 1.25 1.25Z"
      />
    </svg>
  ),
  team: (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12 12a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm0-4.5a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 12 7.5Zm7 7.5a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm0-4.5a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 19 10.5Zm-14 4.5a3 3 0 1 0-3-3 3 3 0 0 0 3 3Zm0-4.5a1.5 1.5 0 1 1-1.5 1.5A1.5 1.5 0 0 1 5 10.5Zm7 1.5c-2.53 0-4.5 1.49-4.5 3.5V18h9v-2.5c0-2.01-1.97-3.5-4.5-3.5Zm0 1.5c1.64 0 3 .87 3 2v1h-6v-1c0-1.13 1.36-2 3-2Zm7 0c-1.32 0-2.44.43-3.21 1.16A4 4 0 0 1 17.5 17v1.5H22V16c0-1.61-1.86-3-4-3Zm0 1.5c1.36 0 2.5.72 2.5 1.5v1h-5v-1c0-.78 1.14-1.5 2.5-1.5Zm-14-1.5c-2.14 0-4 1.39-4 3v2.5h4.5V17a4 4 0 0 1-.29-1.69C4.94 15.43 6.06 15 7.5 15Zm0 1.5c1.36 0 2.5.72 2.5 1.5v1H3.5v-1c0-.78 1.14-1.5 2.5-1.5Z"
      />
    </svg>
  ),
};

const MemberDashboard = () => {
  const { user, initializing, loading } = useSelector((state) => state.auth);

  const basePath = "/workspace";
  const role = getUserRole(user);
  const isManager = role === ROLES.MANAGER;

  const menuItems = useMemo(
    () => [
      { key: "news", label: "Actualités", path: `${basePath}/news` },
      ...(isManager
        ? [{ key: "team", label: "Mon équipe", path: `${basePath}/team` }]
        : []),
      { key: "requests", label: "Demandes", path: `${basePath}/requests` },
      { key: "profile", label: "Mon profil", path: `${basePath}/profile` },
    ],
    [basePath, isManager]
  );

  if (initializing || loading) {
    return (
      <section className="member-dashboard__main">
        <div className="member-dashboard__card">
          <Spiner />
        </div>
      </section>
    );
  }

  if (!user || isAdmin(user)) {
    return null;
  }

  const roleLabel = ROLE_LABELS[role] || "Collaborateur";
  const displayName = user?.userName || roleLabel;
  const avatarSrc = user?.profilePic || "/uploads/avatar.png";

  return (
    <section className="member-dashboard">
      <aside className="member-dashboard__sidebar">
        <div className="user-badge member-dashboard__user-badge">
          <img
            src={avatarSrc}
            alt={displayName}
            className="user-avatar"
            loading="lazy"
          />
          <span>Bonjour {displayName} !</span>
        </div>
        <nav className="member-dashboard__menu" aria-label="Menu du tableau de bord">
          {menuItems.map((item) => (
            <NavLink
              key={item.key}
              to={item.path}
              end={item.key === "profile"}
              className={({ isActive }) =>
                [
                  "member-dashboard__link",
                  isActive ? "member-dashboard__link--active" : "",
                ]
                  .filter(Boolean)
                  .join(" ")
              }
            >
              {menuIcons[item.key]}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="member-dashboard__main">
        <Outlet />
      </div>
    </section>
  );
};

export default MemberDashboard;
