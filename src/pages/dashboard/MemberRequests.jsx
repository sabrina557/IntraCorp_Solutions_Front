import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Badge from "react-bootstrap/Badge";
import Alert from "react-bootstrap/Alert";
import Stack from "react-bootstrap/Stack";
import Accordion from "react-bootstrap/Accordion";
import Modal from "react-bootstrap/Modal";
import Table from "react-bootstrap/Table";
import { toast } from "react-toastify";
import Spiner from "../../components/Spiner";
import api from "../../api/axios";
import {
  fetchTickets,
  createTicket,
  clearTicketError,
  addTicketComment,
  assignTicket,
} from "../../JS/features/intranet/ticketsSlice";
import { fetchMyTeam } from "../../JS/features/intranet/profilesSlice";
import { getUserRole } from "../../JS/utils/roles";
import { ROLES } from "../../JS/constants/roles";

const PROCESSED_STATUSES = new Set(["waiting", "resolved", "closed"]);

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

const statusLabels = {
  open: "Ouverte",
  in_progress: "En cours",
  waiting: "En attente",
  resolved: "Résolue",
  closed: "Fermée",
};

const defaultForm = {
  subject: "",
  description: "",
  category: CATEGORY_OPTIONS[0].value,
  priority: PRIORITY_OPTIONS[1].value,
};

const resolveApiOrigin = () => {
  try {
    if (api?.defaults?.baseURL) {
      return new URL(api.defaults.baseURL).origin;
    }
  } catch (_err) {}
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
};
  const formAttachmentInputId = "member-request-attachment-input";


const API_ORIGIN = resolveApiOrigin();

const resolveAttachmentUrl = (value) => {
  if (!value || typeof value !== "string") {
    return "";
  }
  if (value.startsWith("data:")) {
    return value;
  }
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  if (!API_ORIGIN) {
    return value;
  }
  if (value.startsWith("/")) {
    return `${API_ORIGIN}${value}`;
  }
  return `${API_ORIGIN}/${value}`;
};

function CommentList({ comments, label }) {
  if (!Array.isArray(comments) || comments.length === 0) {
    return null;
  }

  return (
    <div className="member-request__comments">
      {label ? <p className="member-request__meta mb-2">{label}</p> : null}
      <Stack gap={2}>
        {comments.map((comment, index) => {
          const commentId = comment?._id || comment?.createdAt || index;
          const authorName = comment?.author?.userName || comment?.author?.email || "Utilisateur";
          const createdAt = comment?.createdAt
            ? new Date(comment.createdAt).toLocaleString("fr-FR")
            : null;
          const attachments = Array.isArray(comment?.attachments) ? comment.attachments : [];

          return (
            <div key={commentId} className="member-request__comment">
              <div className="member-request__comment-header">
                <span className="member-request__comment-author">{authorName}</span>
                {createdAt ? <span className="member-request__comment-date">{createdAt}</span> : null}
              </div>
              <p className="mb-0">{comment?.message}</p>
              {attachments.length ? (
                <ul className="member-request__comment-attachments" aria-label="Pièces jointes">
                  {attachments.map((file, attachmentIndex) => {
                    const fileLabel = file?.name || `Pièce jointe ${attachmentIndex + 1}`;
                    const dataUrl = resolveAttachmentUrl(file?.url || file?.data);
                    if (!dataUrl) return null;
                    return (
                      <li key={`${commentId}-attachment-${attachmentIndex}`}>
                        <a
                          href={dataUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          download={file?.name || undefined}
                        >
                          {fileLabel}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          );
        })}
      </Stack>
    </div>
  );
}

const MemberRequests = () => {
  const dispatch = useDispatch();
  const { items, loading, saving, error } = useSelector((state) => state.tickets);
  const { user } = useSelector((state) => state.auth);
  const { teamMembers, teamLoading, teamLoaded } = useSelector((state) => state.profiles);
  const isManager = getUserRole(user) === ROLES.MANAGER;

  const [formData, setFormData] = useState(defaultForm);
  const [formAttachments, setFormAttachments] = useState([]);
  const [teamCommentDrafts, setTeamCommentDrafts] = useState({});
  const [teamActionFlags, setTeamActionFlags] = useState({});
  const [teamCommentAttachments, setTeamCommentAttachments] = useState({});
  const [showFormModal, setShowFormModal] = useState(false);

  const resolveActionError = (err, fallback) => {
    if (!err) return fallback;
    if (typeof err === "string") return err;
    if (err?.errors?.[0]?.message) return err.errors[0].message;
    if (err?.message) return err.message;
    return fallback;
  };

  useEffect(() => {
    dispatch(fetchTickets());
    return () => {
      dispatch(clearTicketError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (!isManager) return;
    if (teamLoading || teamLoaded) return;
    dispatch(fetchMyTeam());
  }, [dispatch, isManager, teamLoading, teamLoaded]);

  useEffect(() => {
    if (!error) return;
    toast.error(error);
  }, [error]);

  const currentUserId = user?._id || null;

  const myTickets = useMemo(() => {
    if (!currentUserId) return [];
    return items.filter((ticket) => {
      const requesterId = ticket?.requester?._id || ticket?.requester;
      return requesterId === currentUserId;
    });
  }, [currentUserId, items]);

  const findLatestManagerReply = (ticket) => {
    if (!ticket?.comments?.length) {
      return null;
    }
    for (let index = ticket.comments.length - 1; index >= 0; index -= 1) {
      const comment = ticket.comments[index];
      const authorRole = getUserRole(comment?.author);
      if (authorRole === ROLES.MANAGER) {
        return comment;
      }
    }
    return null;
  };

  const teamTickets = useMemo(() => {
    if (!isManager) return [];
    const memberIds = new Set(
      (teamMembers || [])
        .map((member) => member?.user?._id || member?.user)
        .filter(Boolean)
    );
    if (!memberIds.size) return [];
    return items.filter((ticket) => {
      const requesterId = ticket?.requester?._id || ticket?.requester;
      return requesterId && memberIds.has(requesterId);
    });
  }, [isManager, items, teamMembers]);

  const handleTeamCommentChange = (ticketId) => (event) => {
    setTeamCommentDrafts((prev) => ({ ...prev, [ticketId]: event.target.value }));
  };

  const setActionFlag = (ticketId, flag) => {
    setTeamActionFlags((prev) => ({ ...prev, [ticketId]: flag }));
  };

  const clearActionFlag = (ticketId) => {
    setTeamActionFlags((prev) => {
      const next = { ...prev };
      delete next[ticketId];
      return next;
    });
  };

  const sendManagerComment = async (ticketId, { silentSuccess = false } = {}) => {
    const message = (teamCommentDrafts[ticketId] || "").trim();
    const attachments = teamCommentAttachments[ticketId] || [];
    if (!message) {
      return { hasContent: attachments.length > 0, sent: false };
    }

    try {
      await dispatch(
        addTicketComment({
          id: ticketId,
          message,
          attachments: attachments.map((file) => ({
            name: file.name,
            type: file.type,
            size: file.size,
            data: file.data,
          })),
        })
      ).unwrap();

      if (!silentSuccess) {
        toast.success("Commentaire envoyé");
      }

      setTeamCommentDrafts((prev) => ({ ...prev, [ticketId]: "" }));
      setTeamCommentAttachments((prev) => {
        if (!prev[ticketId]) return prev;
        const next = { ...prev };
        delete next[ticketId];
        return next;
      });

      return { hasContent: true, sent: true };
    } catch (err) {
      toast.error(resolveActionError(err, "Impossible d'ajouter le commentaire"));
      return { hasContent: true, sent: false };
    }
  };

  const handleTeamCommentSubmit = async (ticketId) => {
    const message = (teamCommentDrafts[ticketId] || "").trim();
    const attachments = teamCommentAttachments[ticketId] || [];
    if (!message) {
      toast.error("Merci de saisir un message pour votre réponse");
      return;
    }

    setActionFlag(ticketId, "comment");
    try {
      await sendManagerComment(ticketId);
    } finally {
      clearActionFlag(ticketId);
    }
  };

  const readFileAsDataUrl = (file) =>
    new Promise((resolve, reject) => {
      if (typeof window === "undefined" || typeof FileReader === "undefined") {
        reject(new Error("unsupported"));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error("read_error"));
      reader.readAsDataURL(file);
    });

  const handleTeamAttachmentChange = (ticketId) => async (event) => {
    const { files } = event.target || {};
    if (!files || !files.length) return;
    const selected = Array.from(files);
    const input = event.target;

    try {
      const encoded = await Promise.all(
        selected.map(async (file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
          data: await readFileAsDataUrl(file),
        }))
      );

      setTeamCommentAttachments((prev) => ({
        ...prev,
        [ticketId]: [...(prev[ticketId] || []), ...encoded],
      }));
    } catch (_err) {
      toast.error("Impossible de charger le fichier");
    } finally {
      if (input) input.value = "";
    }
  };

  const handleRemoveAttachment = (ticketId, index) => () => {
    setTeamCommentAttachments((prev) => {
      const current = prev[ticketId] || [];
      const nextFiles = current.filter((_, idx) => idx !== index);
      const nextState = { ...prev };
      if (nextFiles.length) {
        nextState[ticketId] = nextFiles;
      } else {
        delete nextState[ticketId];
      }
      return nextState;
    });
  };

  const handleReturnToEmployee = async (ticket) => {
    const ticketId = ticket?._id;
    const employeeId = ticket?.requester?._id || ticket?.requester;
    if (!ticketId || !employeeId) {
      toast.error("Impossible de renvoyer cette demande");
      return;
    }

    const pendingMessage = (teamCommentDrafts[ticketId] || "").trim();
    const pendingAttachments = teamCommentAttachments[ticketId] || [];
    const hasPendingMessage = pendingMessage.length > 0;
    const hasPendingAttachments = pendingAttachments.length > 0;
    if (!hasPendingMessage && hasPendingAttachments) {
      toast.error("Merci d'ajouter un message avant de renvoyer la demande");
      return;
    }
    const hasPendingResponse = hasPendingMessage;

    setActionFlag(ticketId, "return");
    try {
      if (hasPendingResponse) {
        const { sent } = await sendManagerComment(ticketId, { silentSuccess: true });
        if (!sent) {
          return;
        }
      }

      await dispatch(assignTicket({ id: ticketId, assignee: employeeId })).unwrap();
      toast.success("Demande renvoyée au collaborateur");
    } catch (err) {
      toast.error(resolveActionError(err, "Échec du renvoi de la demande"));
    } finally {
      clearActionFlag(ticketId);
    }
  };

  const handleCloseFormModal = () => {
    if (saving) return;
    setShowFormModal(false);
    setFormAttachments([]);
  };

  const handleFormAttachmentChange = async (event) => {
    const { files } = event.target || {};
    if (!files || !files.length) return;
    const selected = Array.from(files);
    const input = event.target;

    try {
      const encoded = await Promise.all(
        selected.map(async (file) => ({
          name: file.name,
          type: file.type,
          size: file.size,
          data: await readFileAsDataUrl(file),
        }))
      );

      setFormAttachments((prev) => [...prev, ...encoded]);
    } catch (_err) {
      toast.error("Impossible de charger le fichier");
    } finally {
      if (input) input.value = "";
    }
  };

  const handleRemoveFormAttachment = (index) => () => {
    setFormAttachments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleChange = (field) => (event) => {
    setFormData((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.subject.trim() || !formData.description.trim()) {
      toast.error("Merci de renseigner l'objet et la description de la demande");
      return;
    }

    try {
      await dispatch(
        createTicket({
          subject: formData.subject.trim(),
          description: formData.description.trim(),
          category: formData.category,
          priority: formData.priority,
          attachments: formAttachments.map((file) => ({
            name: file.name,
            type: file.type,
            size: file.size,
            data: file.data,
          })),
        })
      ).unwrap();
      toast.success("Demande envoyée");
      setFormData(defaultForm);
      setFormAttachments([]);
      setShowFormModal(false);
    } catch (_err) {
      // error already surfaced via toast effect
    }
  };

  if (loading && items.length === 0) {
    return (
      <section className="member-dashboard__card">
        <Spiner />
      </section>
    );
  }

  return (
    <>
      {!isManager && (
        <>
          <section className="member-dashboard__card">
            <header className="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-4">
              <div>
                <h2 className="member-dashboard__section-title">Mes demandes</h2>
                <p className="text-muted mb-0">
                  Consultez vos demandes internes, suivez leur traitement et envoyez-en de nouvelles.
                </p>
              </div>
              <div className="d-flex flex-wrap gap-2 align-items-center justify-content-between">
                <Button className="cta-button" onClick={() => setShowFormModal(true)}>
                  Envoyer une demande
                </Button>
              </div>
            </header>

            {myTickets.length === 0 ? (
              <Alert variant="info" className="mb-0">
                Vous n'avez pas encore de demande. Cliquez sur « Envoyer une demande » pour en créer une.
              </Alert>
            ) : (
              <Table responsive hover className="member-request__table">
                <thead>
                  <tr>
                    <th>Objet</th>
                    <th>Catégorie</th>
                    <th>Dernière mise à jour</th>
                    <th>État</th>
                    <th>Commentaire du chef de département</th>
                  </tr>
                </thead>
                <tbody>
                  {myTickets.map((ticket) => {
                    const categoryLabel =
                      CATEGORY_OPTIONS.find((opt) => opt.value === ticket.category)?.label || ticket.category;
                    const managerReply = findLatestManagerReply(ticket);
                    const isProcessed = PROCESSED_STATUSES.has(ticket.status);
                    const statusText = isProcessed ? "Traité" : "En cours";
                    const commentDate = managerReply?.createdAt
                      ? new Date(managerReply.createdAt).toLocaleString("fr-FR")
                      : null;

                    return (
                      <tr key={ticket._id}>
                        <td>
                          <div className="member-request__table-subject">{ticket.subject}</div>
                        </td>
                        <td>{categoryLabel}</td>
                        <td>{new Date(ticket.updatedAt).toLocaleString("fr-FR")}</td>
                        <td>
                          <Badge bg={isProcessed ? "success" : "warning"} text={isProcessed ? undefined : "dark"}>
                            {statusText}
                          </Badge>
                        </td>
                        <td className="member-request__comment-cell">
                          {managerReply ? (
                            <div>
                              <div className="member-request__comment-author">
                                {managerReply.author?.userName || managerReply.author?.email || "Chef de département"}
                              </div>
                              <div>{managerReply.message}</div>
                              {commentDate ? <small className="text-muted">{commentDate}</small> : null}
                            </div>
                          ) : isProcessed ? (
                            <span className="text-muted">Demande en attente de votre action</span>
                          ) : (
                            <span className="text-muted">En cours</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            )}
          </section>

          <Modal
            show={showFormModal}
            onHide={handleCloseFormModal}
            centered
            backdrop="static"
            keyboard={!saving}
          >
            <Form onSubmit={handleSubmit}>
              <Modal.Header closeButton={!saving}>
                <Modal.Title>Envoyer une demande</Modal.Title>
              </Modal.Header>
              <Modal.Body>
                <p className="text-muted mb-3">
                  Décrivez clairement votre besoin afin que le chef de département puisse le traiter rapidement.
                </p>

                <Form.Group controlId="request-subject">
                  <Form.Label>Objet de la demande</Form.Label>
                  <Form.Control
                    value={formData.subject}
                    onChange={handleChange("subject")}
                    placeholder="Exemple : Problème d'accès VPN"
                    disabled={saving}
                    required
                  />
                </Form.Group>

                <Form.Group controlId="request-description" className="mt-3">
                  <Form.Label>Description</Form.Label>
                  <div className="member-request__description-wrapper">
                    <Form.Control
                      as="textarea"
                      rows={4}
                      value={formData.description}
                      onChange={handleChange("description")}
                      placeholder="Décrivez votre demande avec le plus de détails possible"
                      disabled={saving}
                      required
                    />
                    <label
                      htmlFor={formAttachmentInputId}
                      className="member-request__attachment-trigger"
                      title="Ajouter une pièce jointe"
                    >
                      <span aria-hidden="true">📎</span>
                      <span className="sr-only">Ajouter une pièce jointe</span>
                    </label>
                  </div>
                </Form.Group>

                <input
                  id={formAttachmentInputId}
                  type="file"
                  accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                  className="member-request__file-input"
                  multiple
                  onChange={handleFormAttachmentChange}
                  disabled={saving}
                />

                {formAttachments.length > 0 && (
                  <ul className="member-request__attachment-list mt-2">
                    {formAttachments.map((file, index) => (
                      <li key={`form-attachment-${index}`} className="member-request__attachment-item">
                        <span className="member-request__attachment-name">{file.name}</span>
                        <button
                          type="button"
                          className="member-request__attachment-remove"
                          onClick={handleRemoveFormAttachment(index)}
                          disabled={saving}
                          aria-label={`Retirer ${file.name}`}
                        >
                          ✕
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="d-flex flex-column flex-md-row gap-3 mt-3">
                  <Form.Group className="flex-fill" controlId="request-category">
                    <Form.Label>Catégorie</Form.Label>
                    <Form.Select
                      value={formData.category}
                      onChange={handleChange("category")}
                      disabled={saving}
                    >
                      {CATEGORY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>

                  <Form.Group className="flex-fill" controlId="request-priority">
                    <Form.Label>Priorité</Form.Label>
                    <Form.Select
                      value={formData.priority}
                      onChange={handleChange("priority")}
                      disabled={saving}
                    >
                      {PRIORITY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </Form.Select>
                  </Form.Group>
                </div>
              </Modal.Body>
              <Modal.Footer>
                <Button variant="outline-secondary" onClick={handleCloseFormModal} disabled={saving}>
                  Annuler
                </Button>
                <Button type="submit" className="cta-button" disabled={saving}>
                  {saving ? "Envoi..." : "Envoyer la demande"}
                </Button>
              </Modal.Footer>
            </Form>
          </Modal>
        </>
      )}

      {isManager && (
        <section className="member-request__manager mt-4">
          <header className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
            <div>
              <h2 className="member-dashboard__section-title">Demandes de mon équipe</h2>
              <p className="text-muted mb-0">
                Répondez aux collaborateurs et renvoyez les demandes nécessitant des compléments.
              </p>
            </div>
            <Badge bg="primary">Responsable</Badge>
          </header>

          {teamLoading && !teamLoaded ? (
            <div className="member-request__tickets">
              <Spiner />
            </div>
          ) : teamTickets.length === 0 ? (
            <Alert variant="info" className="mb-0">
              Aucun ticket d'équipe à traiter pour le moment.
            </Alert>
          ) : (
            <Accordion alwaysOpen className="member-request__accordion">
              {teamTickets.map((ticket) => {
                const ticketId = ticket._id;
                const requesterName = ticket.requester?.userName || "Collaborateur";
                const requesterEmail = ticket.requester?.email || "";
                const draft = teamCommentDrafts[ticketId] || "";
                const actionFlag = teamActionFlags[ticketId];
                const isSending = actionFlag === "comment";
                const isReturning = actionFlag === "return";
                const hasManagerReply = Boolean(findLatestManagerReply(ticket));
                const attachments = teamCommentAttachments[ticketId] || [];
                const requestAttachments = Array.isArray(ticket.attachments) ? ticket.attachments : [];
                const attachmentInputId = `manager-attachment-${ticketId}`;
                const hasMessage = draft.trim().length > 0;
                const hasAttachments = attachments.length > 0;
                const canSubmitComment = hasMessage || hasAttachments;
                const submitDisabled = Boolean(actionFlag) || !hasMessage;

                return (
                  <Accordion.Item eventKey={ticketId} key={ticketId} className="member-request__accordion-item">
                    <Accordion.Header>
                      <div className="member-request__accordion-header">
                        <div>
                          <h3 className="h6 mb-1">{ticket.subject}</h3>
                          <span className="member-request__meta">
                            {CATEGORY_OPTIONS.find((opt) => opt.value === ticket.category)?.label || ticket.category}
                            {" · "}
                            {requesterName}
                            {requesterEmail ? ` (${requesterEmail})` : ""}
                          </span>
                        </div>
                        <Badge
                          bg={hasManagerReply ? "success" : "light"}
                          text={hasManagerReply ? undefined : "dark"}
                        >
                          {hasManagerReply ? "Traité" : "En attente"}
                        </Badge>
                      </div>
                    </Accordion.Header>
                    <Accordion.Body>
                      <div className="member-request__ticket member-request__ticket--team">
                        <p className="mb-3">{ticket.description}</p>

                        {requestAttachments.length > 0 && (
                          <div className="member-request__ticket-attachments mb-3">
                            <p className="member-request__meta mb-2">Pièces jointes de la demande</p>
                            <ul className="member-request__comment-attachments">
                              {requestAttachments.map((file, index) => {
                                const url = resolveAttachmentUrl(file?.url || file?.data);
                                if (!url) return null;
                                return (
                                  <li key={`${ticketId}-request-attachment-${index}`}>
                                    <a
                                      href={url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      download={file?.name || undefined}
                                    >
                                      {file?.name || `Pièce jointe ${index + 1}`}
                                    </a>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        )}

                        <CommentList comments={ticket.comments} label="Historique des commentaires" />

                        <Form.Group className="mb-3" controlId={`manager-comment-${ticketId}`}>
                          <Form.Label className="text-muted">Ajouter un commentaire</Form.Label>
                          <Form.Control
                            as="textarea"
                            rows={2}
                            placeholder="Répondre à l'employé"
                            value={draft}
                            onChange={handleTeamCommentChange(ticketId)}
                            disabled={Boolean(actionFlag)}
                          />
                        </Form.Group>

                        <div className="member-request__attachment-bar">
                          <input
                            id={attachmentInputId}
                            type="file"
                            multiple
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
                            className="member-request__file-input"
                            onChange={handleTeamAttachmentChange(ticketId)}
                            disabled={Boolean(actionFlag)}
                          />
                          <label
                            htmlFor={attachmentInputId}
                            className="member-request__attachment-trigger"
                            title="Ajouter une pièce jointe"
                          >
                            <span aria-hidden="true">📎</span>
                            <span className="sr-only">Ajouter une pièce jointe</span>
                          </label>

                          {attachments.length > 0 && (
                            <ul className="member-request__attachment-list">
                              {attachments.map((file, index) => (
                                <li key={`${ticketId}-attachment-${index}`} className="member-request__attachment-item">
                                  <span className="member-request__attachment-name">{file.name}</span>
                                  <button
                                    type="button"
                                    className="member-request__attachment-remove"
                                    onClick={handleRemoveAttachment(ticketId, index)}
                                    disabled={Boolean(actionFlag)}
                                    aria-label={`Retirer ${file.name}`}
                                  >
                                    ✕
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <Stack
                          direction="horizontal"
                          gap={3}
                          className="justify-content-end align-items-center member-request__actions"
                        >
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => handleReturnToEmployee(ticket)}
                            disabled={Boolean(actionFlag) || !(ticket.requester?._id || ticket.requester)}
                          >
                            {isReturning ? "Renvoi..." : "Renvoyer à l'employé"}
                          </Button>
                          {canSubmitComment && (
                            <Button
                              size="sm"
                              variant="primary"
                              onClick={() => handleTeamCommentSubmit(ticketId)}
                              disabled={submitDisabled}
                            >
                              {isSending ? "Envoi..." : "Commenter"}
                            </Button>
                          )}
                        </Stack>
                      </div>
                    </Accordion.Body>
                  </Accordion.Item>
                );
              })}
            </Accordion>
          )}
        </section>
      )}
    </>
  );
};

export default MemberRequests;
