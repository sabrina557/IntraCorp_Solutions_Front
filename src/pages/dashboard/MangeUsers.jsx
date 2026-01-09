import React, { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  getAllUsers,
  updateUser,
  deleteUser,
  clearUserError,
  clearUserSuccess,
} from "../../JS/features/userSlice";
import { toast } from "react-toastify";
import "./manageUsers.css";
import { ROLE_LABELS, ROLES } from "../../JS/constants/roles";
import { isAdmin, normalizeRoleValue } from "../../JS/utils/roles";
import Spiner from "../../components/Spiner";

const PAGE_SIZE = 10;

const ManageUsers = () => {
  const dispatch = useDispatch();
  const { user: authUser, loading: authLoading, initializing: authInitializing } = useSelector(
    (state) => state.auth
  );
  const { users = [], loadingUser, errors, success } = useSelector(
    (state) => state.user
  );

  const [pageIndex, setPageIndex] = useState(0);
  const [avatarErrorMap, setAvatarErrorMap] = useState({});
  const [editingUser, setEditingUser] = useState(null);
  const [editFormValues, setEditFormValues] = useState({
    userName: "",
    email: "",
    phone: "",
    roleTitre: "",
  });
  const [searchTerm, setSearchTerm] = useState("");

  const roleOptions = useMemo(
    () => [
      { label: ROLE_LABELS[ROLES.ADMIN], value: ROLES.ADMIN },
      { label: ROLE_LABELS[ROLES.MANAGER], value: ROLES.MANAGER },
      { label: ROLE_LABELS[ROLES.EMPLOYEE], value: ROLES.EMPLOYEE },
    ],
    []
  );

  const normalizedUsers = useMemo(() => {
    if (!users.length) return [];
    const lowerTerm = searchTerm.trim().toLowerCase();
    if (!lowerTerm) return users;
    return users.filter((user) => {
      const nameMatch = user?.userName?.toLowerCase().includes(lowerTerm);
      const emailMatch = user?.email?.toLowerCase().includes(lowerTerm);
      return Boolean(nameMatch || emailMatch);
    });
  }, [users, searchTerm]);

  // Fetch users
  const adminReady = isAdmin(authUser);

  useEffect(() => {
    if (!adminReady) return;
    dispatch(clearUserError());
    dispatch(clearUserSuccess());
    dispatch(getAllUsers());
    return () => {
      dispatch(clearUserError());
      dispatch(clearUserSuccess());
    };
  }, [dispatch, adminReady]);

  // Reset page when users list changes
  useEffect(() => {
    setPageIndex(0);
  }, [users.length]);

  // Toast success
  useEffect(() => {
    if (success) toast.success(success);
  }, [success]);

  // Toast errors
  useEffect(() => {
    if (!errors) return;
    if (Array.isArray(errors)) {
      errors.forEach((err) => toast.error(err));
    } else if (typeof errors === "object") {
      Object.values(errors).forEach((err) => toast.error(err));
    } else {
      toast.error(errors);
    }
  }, [errors]);

  const handleAvatarError = (id) => () => {
    setAvatarErrorMap((prev) => ({ ...prev, [id]: true }));
  };

  const handleOpenEditModal = (user) => {
    setEditingUser(user);
    setEditFormValues({
      userName: user?.userName || "",
      email: user?.email || "",
      phone: user?.phone || "",
      roleTitre: normalizeRoleValue(user?.role?.titre) || "",
    });
  };

  const handleCloseEditModal = () => {
    setEditingUser(null);
    setEditFormValues({ userName: "", email: "", phone: "", roleTitre: "" });
  };

  const handleEditFieldChange = (event) => {
    const { name, value } = event.target;
    setEditFormValues((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    if (!editingUser) return;
    try {
      await dispatch(
        updateUser({
          id: editingUser._id,
          userUpdated: {
            userName: editFormValues.userName,
            email: editFormValues.email,
            phone: editFormValues.phone,
            ...(editFormValues.roleTitre
              ? { roleTitre: editFormValues.roleTitre }
              : {}),
          },
        })
      ).unwrap();
      handleCloseEditModal();
    } catch (_err) {
      // Errors will surface through the global toast effect
    }
  };

  const handleToggleUserActive = (user) => {
    if (!user?._id) return;
    const isActive = user.isActive !== false;
    const actionLabel = isActive ? "désactiver" : "activer";
    if (
      !window.confirm(
        `Voulez-vous vraiment ${actionLabel} ${user.userName || "cet utilisateur"} ?`
      )
    ) {
      return;
    }

    dispatch(
      updateUser({
        id: user._id,
        userUpdated: { isActive: !isActive },
      })
    );
  };

  const handleDeleteUser = (id, name) => {
    if (window.confirm(`Supprimer ${name} de l'espace de travail ?`)) {
      dispatch(deleteUser(id));
      toast.success(`${name} a été supprimé`);
    }
  };

  // Pagination
  const activeUsersCount = normalizedUsers.filter(
    (user) => user?.isActive !== false
  ).length;
  const totalPages = Math.max(
    1,
    Math.ceil(normalizedUsers.length / PAGE_SIZE)
  );
  const start = pageIndex * PAGE_SIZE;
  const end = start + PAGE_SIZE;
  const paginatedUsers = normalizedUsers.slice(start, end);
  const canPaginate = normalizedUsers.length > PAGE_SIZE;

  const handleNextPage = () => {
    if (!normalizedUsers.length) return;
    setPageIndex((current) => (current >= totalPages - 1 ? 0 : current + 1));
  };

  const handlePrevPage = () => {
    if (!normalizedUsers.length) return;
    setPageIndex((current) => (current <= 0 ? totalPages - 1 : current - 1));
  };

  if (authInitializing || authLoading) {
    return (
      <section className="content-card manage-users manage-users--empty">
        <Spiner />
      </section>
    );
  }

  if (!adminReady) {
    return (
      <section className="content-card manage-users manage-users--empty">
        <p className="muted">Vous devez disposer des droits administrateur pour accéder à l'annuaire.</p>
      </section>
    );
  }

  if (loadingUser) {
    return (
      <section className="content-card manage-users manage-users--empty">
        <Spiner />
      </section>
    );
  }

  if (!normalizedUsers.length) {
    const message = searchTerm.trim().length
      ? `Aucun utilisateur ne correspond à « ${searchTerm} ».`
      : "Aucun utilisateur trouvé.";
    return (
      <section className="content-card manage-users manage-users--empty">
        <p className="muted">{message}</p>
      </section>
    );
  }

  return (
    <section className="content-card manage-users">
      <header className="manage-users__header">
        <h2>Annuaire des utilisateurs</h2>
        <div className="manage-users__header-actions">
          <span className="manage-users__count">{activeUsersCount} actif(s)</span>
          <div className="manage-users__search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 20.29 16.65 15.9a7.27 7.27 0 0 0 1.82-4.8A7.1 7.1 0 0 0 11.3 4 7.1 7.1 0 0 0 4 11.1a7.1 7.1 0 0 0 7.3 7.09 7.22 7.22 0 0 0 4.45-1.5L20.1 20.9a.67.67 0 0 0 .45.18.68.68 0 0 0 .45-1.18ZM5.33 11.1A5.84 5.84 0 0 1 11.3 5.2a5.84 5.84 0 0 1 6 5.9 5.82 5.82 0 0 1-5.99 5.9 5.83 5.83 0 0 1-5.98-5.9Z" />
            </svg>
            <input
              type="search"
              placeholder="Rechercher par nom ou e-mail"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Rechercher des utilisateurs par nom ou e-mail"
            />
          </div>
        </div>
      </header>

      <ul className="manage-users__list">
        {paginatedUsers.map((user) => {
          const initials = user?.userName?.slice(0, 2).toUpperCase();
          const avatarSrc = user?.profilePic || "";
          const normalizedRole = normalizeRoleValue(user?.role?.titre);
          const roleLabel = normalizedRole ? ROLE_LABELS[normalizedRole] || normalizedRole : null;
          const showFallback = avatarErrorMap[user._id] || !avatarSrc;
          const isActive = user?.isActive !== false;
          return (
            <li
              key={user._id}
              className={isActive ? undefined : "manage-users__item--inactive"}
            >
              <div className="manage-users__identity">
                <div
                  className={
                    showFallback
                      ? "manage-users__avatar manage-users__avatar--fallback"
                      : "manage-users__avatar"
                  }
                >
                  {showFallback ? (
                    initials
                  ) : (
                    <img
                      src={avatarSrc}
                      alt={`Avatar de ${user.userName || "l'utilisateur"}`}
                      loading="lazy"
                      onError={handleAvatarError(user._id)}
                    />
                  )}
                </div>
                <div>
                  <p className="manage-users__name">{user.userName}</p>
                  {user.email && <p className="manage-users__email">{user.email}</p>}
                </div>
              </div>

              <div className="manage-users__meta">
                {roleLabel && (
                  <span className="manage-users__role">{roleLabel}</span>
                )}
                {!isActive && (
                  <span className="manage-users__status manage-users__status--disabled">
                    Désactivé
                  </span>
                )}
                <div className="manage-users__actions">
                  <button
                    type="button"
                    className="manage-users__button"
                    onClick={() => handleOpenEditModal(user)}
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    className="manage-users__button manage-users__button--danger"
                    onClick={() =>
                      handleDeleteUser(user._id, user.userName || "cet utilisateur")
                    }
                  >
                    Supprimer
                  </button>
                  <button
                    type="button"
                    className={
                      isActive
                        ? "manage-users__button manage-users__button--muted"
                        : "manage-users__button manage-users__button--primary"
                    }
                    onClick={() => handleToggleUserActive(user)}
                  >
                    {isActive ? "Désactiver" : "Activer"}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {canPaginate && (
        <footer className="manage-users__pagination">
          <button type="button" onClick={handlePrevPage}>&larr;</button>
          <button type="button" onClick={handleNextPage}>&rarr;</button>
        </footer>
      )}

      {editingUser && (
        <div className="manage-users__modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="manage-users-edit-title">
          <div className="manage-users__modal">
            <header className="manage-users__modal-header">
              <h3 id="manage-users-edit-title">Modifier l'utilisateur</h3>
              <button type="button" className="manage-users__modal-close" onClick={handleCloseEditModal} aria-label="Fermer la fenêtre de modification">
                &times;
              </button>
            </header>
            <form className="manage-users__modal-form" onSubmit={handleEditSubmit}>
              <label className="manage-users__modal-label" htmlFor="edit-user-name">
                Nom complet
              </label>
              <input
                id="edit-user-name"
                name="userName"
                type="text"
                value={editFormValues.userName}
                onChange={handleEditFieldChange}
                className="manage-users__modal-input"
                required
              />

              <label className="manage-users__modal-label" htmlFor="edit-user-email">
                E-mail
              </label>
              <input
                id="edit-user-email"
                name="email"
                type="email"
                value={editFormValues.email}
                onChange={handleEditFieldChange}
                className="manage-users__modal-input"
                required
              />

              <label className="manage-users__modal-label" htmlFor="edit-user-phone">
                Téléphone
              </label>
              <input
                id="edit-user-phone"
                name="phone"
                type="tel"
                value={editFormValues.phone}
                onChange={handleEditFieldChange}
                className="manage-users__modal-input"
              />

              <label className="manage-users__modal-label" htmlFor="edit-user-role">
                Rôle
              </label>
              <select
                id="edit-user-role"
                name="roleTitre"
                value={editFormValues.roleTitre}
                onChange={handleEditFieldChange}
                className="manage-users__modal-select"
              >
                <option value="" disabled>
                  Sélectionnez un rôle
                </option>
                {roleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <footer className="manage-users__modal-actions">
                <button type="button" className="manage-users__button manage-users__button--muted" onClick={handleCloseEditModal}>
                  Annuler
                </button>
                <button type="submit" className="manage-users__button manage-users__button--primary">
                  Enregistrer
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default ManageUsers;
