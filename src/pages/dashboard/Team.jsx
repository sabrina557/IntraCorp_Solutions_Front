import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Spiner from "../../components/Spiner";
import { fetchMyTeam } from "../../JS/features/intranet/profilesSlice";
import { updateUser, deleteUser } from "../../JS/features/userSlice";
import { createTicket } from "../../JS/features/intranet/ticketsSlice";
import { ROLE_LABELS, ROLES } from "../../JS/constants/roles";
import { getUserRole, normalizeRoleValue } from "../../JS/utils/roles";
import { toast } from "react-toastify";
import "./manageUsers.css";
import "./team.css";

const CATEGORY_OPTIONS = [
  { label: "Support IT", value: "IT" },
  { label: "Ressources humaines", value: "HR" },
  { label: "Logistique", value: "LOGISTICS" },
  { label: "Finance", value: "FINANCE" },
  { label: "Autre", value: "OTHER" },
];

const PRIORITY_OPTIONS = [
  { label: "Faible", value: "low" },
  { label: "Normale", value: "medium" },
  { label: "Haute", value: "high" },
  { label: "Urgente", value: "urgent" },
];

const defaultRequestForm = {
  subject: "",
  description: "",
  category: CATEGORY_OPTIONS[0].value,
  priority: PRIORITY_OPTIONS[1].value,
};

const REQUEST_MODE = {
  INDIVIDUAL: "individual",
  TEAM: "team",
};

const buildIndividualRequest = (recipientId = "") => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  recipient: recipientId,
  subject: "",
  description: "",
  category: CATEGORY_OPTIONS[0].value,
  priority: PRIORITY_OPTIONS[1].value,
});

const Team = () => {
  const dispatch = useDispatch();
  const { user, initializing, loading } = useSelector((state) => state.auth);
  const {
    teamMembers = [],
    teamDepartments = [],
    teamLoading,
    teamLoaded,
    error,
  } = useSelector((state) => state.profiles);

  const isManager = getUserRole(user) === ROLES.MANAGER;

  const [editingMember, setEditingMember] = useState(null);
  const [editValues, setEditValues] = useState({ userName: "", email: "", phone: "" });
  const [showEditModal, setShowEditModal] = useState(false);
  const [pendingActions, setPendingActions] = useState({});
  const [editSaving, setEditSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestMode, setRequestMode] = useState(REQUEST_MODE.INDIVIDUAL);
  const [teamRequestForm, setTeamRequestForm] = useState(defaultRequestForm);
  const [individualRequests, setIndividualRequests] = useState([buildIndividualRequest()]);
  const [requestSaving, setRequestSaving] = useState(false);

  const resolveActionError = (err, fallback) => {
    if (!err) return fallback;
    if (typeof err === "string") return err;
    if (err?.message) return err.message;
    if (Array.isArray(err?.errors) && err.errors[0]?.message) return err.errors[0].message;
    if (err?.data?.message) return err.data.message;
    return fallback;
  };

  const setPendingAction = (userId, action) => {
    if (!userId) return;
    setPendingActions((prev) => ({ ...prev, [userId]: action }));
  };

  const clearPendingAction = (userId) => {
    if (!userId) return;
    setPendingActions((prev) => {
      const next = { ...prev };
      delete next[userId];
      return next;
    });
  };

  const isActionPending = (userId) => Boolean(userId && pendingActions[userId]);

  useEffect(() => {
    if (!isManager) return;
    if (teamLoading || teamLoaded) return;
    dispatch(fetchMyTeam());
  }, [dispatch, isManager, teamLoading, teamLoaded]);

  const handleOpenEdit = (member) => {
    const targetUser = member?.user;
    if (!targetUser?._id) return;
    setEditingMember(member);
    setEditValues({
      userName: targetUser.userName || "",
      email: targetUser.email || "",
      phone: targetUser.phone || "",
    });
    setShowEditModal(true);
  };

  const handleCloseEditModal = (force = false) => {
    if (!force && editSaving) return;
    setShowEditModal(false);
    setEditingMember(null);
    setEditValues({ userName: "", email: "", phone: "" });
  };

  const handleOpenRequestModal = (member) => {
    const userId = member?.user?._id ? String(member.user._id) : "";
    setRequestMode(REQUEST_MODE.INDIVIDUAL);
    setIndividualRequests([buildIndividualRequest(userId)]);
    setTeamRequestForm(defaultRequestForm);
    setShowRequestModal(true);
  };

  const handleCloseRequestModal = (force = false) => {
    if (!force && requestSaving) return;
    setShowRequestModal(false);
    setRequestMode(REQUEST_MODE.INDIVIDUAL);
    setTeamRequestForm(defaultRequestForm);
    setIndividualRequests([buildIndividualRequest()]);
  };

  const handleRequestModeChange = (event) => {
    const { value } = event.target;
    if (requestSaving) return;
    const nextMode = value === REQUEST_MODE.TEAM ? REQUEST_MODE.TEAM : REQUEST_MODE.INDIVIDUAL;
    setRequestMode(nextMode);
    if (nextMode === REQUEST_MODE.TEAM) {
      setTeamRequestForm(defaultRequestForm);
    } else if (!individualRequests.length) {
      setIndividualRequests([buildIndividualRequest()]);
    }
  };

  const handleTeamRequestFieldChange = (field) => (event) => {
    const { value } = event.target;
    setTeamRequestForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleIndividualFieldChange = (requestId, field) => (event) => {
    const { value } = event.target;
    setIndividualRequests((prev) =>
      prev.map((item) => (item.id === requestId ? { ...item, [field]: value } : item))
    );
  };

  const handleAddIndividualRequest = () => {
    setIndividualRequests((prev) => [...prev, buildIndividualRequest()]);
  };

  const handleRemoveIndividualRequest = (requestId) => () => {
    setIndividualRequests((prev) => (prev.length <= 1 ? prev : prev.filter((item) => item.id !== requestId)));
  };

  const handleEditFieldChange = (field) => (event) => {
    const { value } = event.target;
    setEditValues((prev) => ({ ...prev, [field]: value }));
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    const member = editingMember;
    const userId = member?.user?._id;
    if (!userId) return;

    const userName = editValues.userName.trim();
    const email = editValues.email.trim();
    const phone = editValues.phone.trim();

    if (!userName || !email) {
      toast.error("Le nom et l'e-mail sont obligatoires");
      return;
    }

    setEditSaving(true);
    setPendingAction(userId, "edit");
    try {
      await dispatch(
        updateUser({
          id: userId,
          userUpdated: {
            userName,
            email,
            phone,
          },
        })
      ).unwrap();
      toast.success("Membre mis à jour");
      await dispatch(fetchMyTeam());
      handleCloseEditModal(true);
    } catch (err) {
      toast.error(resolveActionError(err, "Impossible de mettre à jour le membre"));
    } finally {
      setEditSaving(false);
      clearPendingAction(userId);
    }
  };

  const handleToggleActive = async (member) => {
    const targetUser = member?.user;
    if (!targetUser?._id) return;
    const userId = targetUser._id;
    const isActive = targetUser.isActive !== false;

    setPendingAction(userId, "toggle");
    try {
      await dispatch(
        updateUser({
          id: userId,
          userUpdated: { isActive: !isActive },
        })
      ).unwrap();
      toast.success(isActive ? "Membre désactivé" : "Membre activé");
      await dispatch(fetchMyTeam());
    } catch (err) {
      toast.error(resolveActionError(err, "Impossible de modifier le statut"));
    } finally {
      clearPendingAction(userId);
    }
  };

  const handleDeleteMember = async (member) => {
    const targetUser = member?.user;
    if (!targetUser?._id) return;
    const userId = targetUser._id;
    const targetName = targetUser.userName || "ce membre";

    if (!window.confirm(`Supprimer ${targetName} ? Cette action est irréversible.`)) {
      return;
    }

    setPendingAction(userId, "delete");
    try {
      await dispatch(deleteUser(userId)).unwrap();
      toast.success("Membre supprimé");
      await dispatch(fetchMyTeam());
    } catch (err) {
      toast.error(resolveActionError(err, "Impossible de supprimer le membre"));
    } finally {
      clearPendingAction(userId);
    }
  };

  const normalizedMembers = useMemo(() => {
    if (!teamMembers.length) return [];

    return teamMembers.map((member, index) => {
      const rawUser = member?.user || {};
      const userId = rawUser._id ? String(rawUser._id) : `member-${index}`;
      const displayName = rawUser.userName || "Collaborateur";
      const email = rawUser.email || "";
      const phone = rawUser.phone || member?.profile?.phoneExtension || "";
      const jobTitle = member?.profile?.jobTitle || "Poste non renseigné";
      const normalizedRole = normalizeRoleValue(rawUser?.role?.titre);
      const roleLabel = normalizedRole ? ROLE_LABELS[normalizedRole] || normalizedRole : null;
      const isActive = rawUser.isActive !== false;
      const initials = displayName.slice(0, 2).toUpperCase();
      const departments = Array.isArray(member?.departments)
        ? Array.from(
            new Set(
              member.departments
                .map((dept) => (dept && dept.name ? dept.name : null))
                .filter(Boolean)
            )
          )
        : [];

      return {
        member,
        userId,
        displayName,
        email,
        phone,
        jobTitle,
        roleLabel,
        isActive,
        initials,
        departments,
      };
    });
  }, [teamMembers]);

  const filteredMembers = useMemo(() => {
    if (!normalizedMembers.length) return [];
    const term = searchTerm.trim().toLowerCase();
    if (!term) return normalizedMembers;

    return normalizedMembers.filter(({ displayName, email, jobTitle, roleLabel, departments }) => {
      const haystack = [displayName, email, jobTitle, roleLabel, ...departments]
        .filter(Boolean)
        .map((value) => value.toLowerCase());
      return haystack.some((value) => value.includes(term));
    });
  }, [normalizedMembers, searchTerm]);

  const activeMembersCount = filteredMembers.filter((entry) => entry.isActive).length;
  const departmentCount = teamDepartments.length;
  const teamMemberOptions = useMemo(
    () =>
      normalizedMembers
        .filter(({ member }) => Boolean(member?.user?._id))
        .map(({ member, displayName }) => ({
          value: String(member.user._id),
          label: displayName,
        })),
    [normalizedMembers]
  );

  const handleSubmitRequest = async (event) => {
    event.preventDefault();

    if (requestMode === REQUEST_MODE.TEAM) {
      const subject = teamRequestForm.subject.trim();
      const description = teamRequestForm.description.trim();
      const recipientIds = teamMemberOptions.map((option) => option.value);

      if (!subject || !description) {
        toast.error("Merci de renseigner l'objet et la description");
        return;
      }

      if (!recipientIds.length) {
        toast.error("Votre équipe ne contient aucun membre");
        return;
      }

      setRequestSaving(true);
      try {
        await Promise.all(
          recipientIds.map((recipientId) =>
            dispatch(
              createTicket({
                subject,
                description,
                category: teamRequestForm.category,
                priority: teamRequestForm.priority,
                assignee: recipientId,
              })
            ).unwrap()
          )
        );
        toast.success("Tâche envoyée à toute l'équipe");
        handleCloseRequestModal(true);
      } catch (err) {
        toast.error(resolveActionError(err, "Impossible d'envoyer la demande"));
      } finally {
        setRequestSaving(false);
      }
      return;
    }

    const invalidEntry = individualRequests.find((entry) => {
      const subject = entry.subject.trim();
      const description = entry.description.trim();
      return !entry.recipient || !subject || !description;
    });

    if (invalidEntry) {
      toast.error("Chaque tâche doit comporter un destinataire, un objet et une description");
      return;
    }

    setRequestSaving(true);
    try {
      await Promise.all(
        individualRequests.map((entry) =>
          dispatch(
            createTicket({
              subject: entry.subject.trim(),
              description: entry.description.trim(),
              category: entry.category,
              priority: entry.priority,
              assignee: entry.recipient,
            })
          ).unwrap()
        )
      );
      toast.success(
        individualRequests.length > 1
          ? "Tâches envoyées aux membres sélectionnés"
          : "Tâche envoyée"
      );
      handleCloseRequestModal(true);
    } catch (err) {
      toast.error(resolveActionError(err, "Impossible d'envoyer la demande"));
    } finally {
      setRequestSaving(false);
    }
  };

  if (initializing || loading) {
    return (
      <section className="content-card manage-users manage-users--empty">
        <Spiner />
      </section>
    );
  }

  if (!user) {
    return null;
  }

  if (!isManager) {
    return (
      <section className="content-card manage-users manage-users--empty">
        <p className="muted">Cette section est réservée aux chefs de département.</p>
      </section>
    );
  }

  if (teamLoading && !teamLoaded) {
    return (
      <section className="content-card manage-users manage-users--empty">
        <Spiner />
      </section>
    );
  }

  const displayError = error && teamLoaded && !teamMembers.length;

  if (!filteredMembers.length) {
    const message = searchTerm.trim().length
      ? `Aucun membre ne correspond à « ${searchTerm} ».`
      : "Aucun collaborateur n’est rattaché pour le moment.";

    return (
      <section className="content-card manage-users manage-users--empty">
        {displayError ? (
          <p className="muted">{Array.isArray(error) ? error.join(" ") : error}</p>
        ) : (
          <p className="muted">{message}</p>
        )}
      </section>
    );
  }

  return (
    <section className="content-card manage-users team-manage">
      <header className="manage-users__header">
        <div>
          <h2>Mon équipe</h2>
          <p className="muted">Retrouvez les collaborateurs rattachés à vos départements ({departmentCount}).</p>
        </div>
        <div className="manage-users__header-actions">
          <span className="manage-users__count">{activeMembersCount} actif(s)</span>
          <div className="manage-users__search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21 20.29 16.65 15.9a7.27 7.27 0 0 0 1.82-4.8A7.1 7.1 0 0 0 11.3 4 7.1 7.1 0 0 0 4 11.1a7.1 7.1 0 0 0 7.3 7.09 7.22 7.22 0 0 0 4.45-1.5L20.1 20.9a.67.67 0 0 0 .45.18.68.68 0 0 0 .45-1.18ZM5.33 11.1A5.84 5.84 0 0 1 11.3 5.2a5.84 5.84 0 0 1 6 5.9 5.82 5.82 0 0 1-5.99 5.9 5.83 5.83 0 0 1-5.98-5.9Z" />
            </svg>
            <input
              type="search"
              placeholder="Rechercher un membre"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              aria-label="Rechercher un membre par nom, e-mail ou département"
            />
          </div>
        </div>
      </header>

      {displayError && (
        <div className="manage-users__alert manage-users__alert--danger">
          {Array.isArray(error) ? error.join(" ") : error}
        </div>
      )}

      <ul className="manage-users__list">
        {filteredMembers.map((entry) => {
          const { member, userId, displayName, email, phone, jobTitle, roleLabel, isActive, initials, departments } = entry;
          const isEditingCurrent = Boolean(
            showEditModal && editingMember?.user?._id && userId && editingMember.user._id === userId
          );
          const disableActions = isActionPending(userId) || isEditingCurrent;
          const canRequest = Boolean(member?.user?._id);

          return (
            <li key={userId} className={isActive ? undefined : "manage-users__item--inactive"}>
              <div className="manage-users__identity">
                <div className="manage-users__avatar manage-users__avatar--fallback" aria-hidden="true">
                  {initials}
                </div>
                <div>
                  <p className="manage-users__name">{displayName}</p>
                  {email && <p className="manage-users__email">{email}</p>}
                  <div className="team-manage__tags">
                    {departments.length ? (
                      departments.map((dept) => (
                        <span key={`${userId}-${dept}`} className="team-manage__tag">
                          {dept}
                        </span>
                      ))
                    ) : (
                      <span className="team-manage__tag team-manage__tag--muted">Non assigné</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="team-manage__meta">
                <div className="team-manage__meta-info">
                  <span className="team-manage__meta-item">{jobTitle}</span>
                  {phone && <span className="team-manage__meta-item">{phone}</span>}
                  {roleLabel && <span className="manage-users__role">{roleLabel}</span>}
                  <span
                    className={
                      isActive
                        ? "manage-users__status team-manage__status--active"
                        : "manage-users__status manage-users__status--disabled"
                    }
                  >
                    {isActive ? "Actif" : "Inactif"}
                  </span>
                </div>
                <div className="manage-users__actions">
                  <button
                    type="button"
                    className="manage-users__button manage-users__button--primary"
                    onClick={() => handleOpenRequestModal(member)}
                    disabled={requestSaving || !canRequest}
                  >
                    Envoyer demande
                  </button>
                  <button
                    type="button"
                    className="manage-users__button"
                    onClick={() => handleOpenEdit(member)}
                    disabled={disableActions}
                  >
                    Modifier
                  </button>
                  <button
                    type="button"
                    className={
                      isActive
                        ? "manage-users__button manage-users__button--muted"
                        : "manage-users__button manage-users__button--primary"
                    }
                    onClick={() => handleToggleActive(member)}
                    disabled={disableActions}
                  >
                    {isActive ? "Désactiver" : "Activer"}
                  </button>
                  <button
                    type="button"
                    className="manage-users__button manage-users__button--danger"
                    onClick={() => handleDeleteMember(member)}
                    disabled={disableActions}
                  >
                    Supprimer
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {showEditModal && (
        <div
          className="manage-users__modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-edit-title"
        >
          <div className="manage-users__modal">
            <header className="manage-users__modal-header">
              <h3 id="team-edit-title">Modifier le membre</h3>
              <button
                type="button"
                className="manage-users__modal-close"
                onClick={() => handleCloseEditModal()}
                aria-label="Fermer la fenêtre de modification"
                disabled={editSaving}
              >
                &times;
              </button>
            </header>

            <form className="manage-users__modal-form" onSubmit={handleEditSubmit}>
              <label className="manage-users__modal-label" htmlFor="team-edit-name">
                Nom complet
              </label>
              <input
                id="team-edit-name"
                name="userName"
                type="text"
                value={editValues.userName}
                onChange={handleEditFieldChange("userName")}
                className="manage-users__modal-input"
                disabled={editSaving}
                required
              />

              <label className="manage-users__modal-label" htmlFor="team-edit-email">
                E-mail
              </label>
              <input
                id="team-edit-email"
                name="email"
                type="email"
                value={editValues.email}
                onChange={handleEditFieldChange("email")}
                className="manage-users__modal-input"
                disabled={editSaving}
                required
              />

              <label className="manage-users__modal-label" htmlFor="team-edit-phone">
                Téléphone
              </label>
              <input
                id="team-edit-phone"
                name="phone"
                type="tel"
                value={editValues.phone}
                onChange={handleEditFieldChange("phone")}
                className="manage-users__modal-input"
                disabled={editSaving}
              />

              <footer className="manage-users__modal-actions">
                <button
                  type="button"
                  className="manage-users__button manage-users__button--muted"
                  onClick={() => handleCloseEditModal()}
                  disabled={editSaving}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="manage-users__button manage-users__button--primary"
                  disabled={editSaving}
                >
                  {editSaving ? "Enregistrement..." : "Enregistrer"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}

      {showRequestModal && (
        <div
          className="manage-users__modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="team-request-title"
        >
          <div className="manage-users__modal">
            <header className="manage-users__modal-header">
              <h3 id="team-request-title">Envoyer une demande</h3>
              <button
                type="button"
                className="manage-users__modal-close"
                onClick={handleCloseRequestModal}
                aria-label="Fermer la fenêtre de demande"
                disabled={requestSaving}
              >
                &times;
              </button>
            </header>

            <form className="manage-users__modal-form" onSubmit={handleSubmitRequest}>
              <fieldset className="team-manage__mode">
                <legend>Type de tâche</legend>
                <label className="team-manage__mode-option">
                  <input
                    type="radio"
                    name="team-request-mode"
                    value={REQUEST_MODE.INDIVIDUAL}
                    checked={requestMode === REQUEST_MODE.INDIVIDUAL}
                    onChange={handleRequestModeChange}
                    disabled={requestSaving}
                  />
                  <span>Tâche(s) individuelle(s)</span>
                </label>
                <label className="team-manage__mode-option">
                  <input
                    type="radio"
                    name="team-request-mode"
                    value={REQUEST_MODE.TEAM}
                    checked={requestMode === REQUEST_MODE.TEAM}
                    onChange={handleRequestModeChange}
                    disabled={requestSaving || !teamMemberOptions.length}
                  />
                  <span>Toute l'équipe</span>
                </label>
              </fieldset>

              {requestMode === REQUEST_MODE.TEAM ? (
                <div className="team-manage__team-form">
                  <p className="muted team-manage__team-hint">
                    Le même message sera envoyé à {teamMemberOptions.length} membre(s) de votre équipe.
                  </p>

                  <label className="manage-users__modal-label" htmlFor="team-request-subject">
                    Objet
                  </label>
                  <input
                    id="team-request-subject"
                    name="subject"
                    type="text"
                    value={teamRequestForm.subject}
                    onChange={handleTeamRequestFieldChange("subject")}
                    className="manage-users__modal-input"
                    disabled={requestSaving}
                    required
                  />

                  <label className="manage-users__modal-label" htmlFor="team-request-description">
                    Description
                  </label>
                  <textarea
                    id="team-request-description"
                    name="description"
                    rows={4}
                    value={teamRequestForm.description}
                    onChange={handleTeamRequestFieldChange("description")}
                    className="manage-users__modal-input"
                    disabled={requestSaving}
                    required
                  />

                  <div className="team-manage__request-grid">
                    <label className="manage-users__modal-label" htmlFor="team-request-category">
                      Catégorie
                    </label>
                    <select
                      id="team-request-category"
                      name="category"
                      value={teamRequestForm.category}
                      onChange={handleTeamRequestFieldChange("category")}
                      className="manage-users__modal-select"
                      disabled={requestSaving}
                    >
                      {CATEGORY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>

                    <label className="manage-users__modal-label" htmlFor="team-request-priority">
                      Priorité
                    </label>
                    <select
                      id="team-request-priority"
                      name="priority"
                      value={teamRequestForm.priority}
                      onChange={handleTeamRequestFieldChange("priority")}
                      className="manage-users__modal-select"
                      disabled={requestSaving}
                    >
                      {PRIORITY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ) : (
                <div className="team-manage__individual">
                  {teamMemberOptions.length ? null : (
                    <p className="muted">Aucun collaborateur disponible pour attribuer une tâche.</p>
                  )}

                  {individualRequests.map((entry, index) => (
                    <div key={entry.id} className="team-manage__individual-card">
                      <header className="team-manage__individual-header">
                        <h4>Tâche {index + 1}</h4>
                        {individualRequests.length > 1 ? (
                          <button
                            type="button"
                            className="team-manage__individual-remove"
                            onClick={handleRemoveIndividualRequest(entry.id)}
                            disabled={requestSaving}
                            aria-label="Supprimer cette tâche"
                          >
                            ✕
                          </button>
                        ) : null}
                      </header>

                      <label className="manage-users__modal-label" htmlFor={`team-request-recipient-${entry.id}`}>
                        Destinataire
                      </label>
                      <select
                        id={`team-request-recipient-${entry.id}`}
                        value={entry.recipient}
                        onChange={handleIndividualFieldChange(entry.id, "recipient")}
                        className="manage-users__modal-select"
                        disabled={requestSaving}
                        required
                      >
                        <option value="" disabled>
                          Sélectionnez un membre
                        </option>
                        {teamMemberOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>

                      <label className="manage-users__modal-label" htmlFor={`team-request-subject-${entry.id}`}>
                        Objet
                      </label>
                      <input
                        id={`team-request-subject-${entry.id}`}
                        type="text"
                        value={entry.subject}
                        onChange={handleIndividualFieldChange(entry.id, "subject")}
                        className="manage-users__modal-input"
                        disabled={requestSaving}
                        required
                      />

                      <label className="manage-users__modal-label" htmlFor={`team-request-description-${entry.id}`}>
                        Description
                      </label>
                      <textarea
                        id={`team-request-description-${entry.id}`}
                        rows={3}
                        value={entry.description}
                        onChange={handleIndividualFieldChange(entry.id, "description")}
                        className="manage-users__modal-input"
                        disabled={requestSaving}
                        required
                      />

                      <div className="team-manage__request-grid">
                        <label className="manage-users__modal-label" htmlFor={`team-request-category-${entry.id}`}>
                          Catégorie
                        </label>
                        <select
                          id={`team-request-category-${entry.id}`}
                          value={entry.category}
                          onChange={handleIndividualFieldChange(entry.id, "category")}
                          className="manage-users__modal-select"
                          disabled={requestSaving}
                        >
                          {CATEGORY_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>

                        <label className="manage-users__modal-label" htmlFor={`team-request-priority-${entry.id}`}>
                          Priorité
                        </label>
                        <select
                          id={`team-request-priority-${entry.id}`}
                          value={entry.priority}
                          onChange={handleIndividualFieldChange(entry.id, "priority")}
                          className="manage-users__modal-select"
                          disabled={requestSaving}
                        >
                          {PRIORITY_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    className="manage-users__button team-manage__individual-add"
                    onClick={handleAddIndividualRequest}
                    disabled={requestSaving || !teamMemberOptions.length}
                  >
                    Ajouter une tâche
                  </button>
                </div>
              )}

              <footer className="manage-users__modal-actions">
                <button
                  type="button"
                  className="manage-users__button manage-users__button--muted"
                  onClick={handleCloseRequestModal}
                  disabled={requestSaving}
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="manage-users__button manage-users__button--primary"
                  disabled={requestSaving}
                >
                  {requestSaving ? "Envoi..." : "Envoyer"}
                </button>
              </footer>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};

export default Team;
