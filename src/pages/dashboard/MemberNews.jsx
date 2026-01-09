import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Card from "react-bootstrap/Card";
import Badge from "react-bootstrap/Badge";
import Alert from "react-bootstrap/Alert";
import Stack from "react-bootstrap/Stack";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Modal from "react-bootstrap/Modal";
import { toast } from "react-toastify";
import Spiner from "../../components/Spiner";
import {
  fetchNews,
  createNews,
  updateNews,
  deleteNews,
  clearNewsError,
} from "../../JS/features/intranet/newsSlice";
import { isManager } from "../../JS/utils/roles";
import { resolveAssetUrl } from "../../JS/utils/assets";

const buildDefaultForm = () => ({
  title: "",
  summary: "",
  content: "",
  tags: "",
  coverImage: null,
});

const buildFormFromPost = (post) => ({
  title: post?.title || "",
  summary: post?.summary || "",
  content: post?.content || "",
  tags: Array.isArray(post?.tags) ? post.tags.join(", ") : "",
  coverImage: null,
});

const normalizeId = (value) => (value ? String(value) : null);

const MemberNews = () => {
  const dispatch = useDispatch();
  const { items, loading, error, saving, deletingIds } = useSelector(
    (state) => state.news
  );
  const { user } = useSelector((state) => state.auth);
  const [form, setForm] = useState(buildDefaultForm);
  const [showModal, setShowModal] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const modalFormRef = useRef(null);

  const canPublish = isManager(user);
  const userId = normalizeId(user?._id || user?.id || user?.ID);

  useEffect(() => {
    dispatch(fetchNews());
    return () => {
      dispatch(clearNewsError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (!error || !canPublish) {
      return;
    }
    toast.error(error);
  }, [error, canPublish]);

  const { pinned, regular } = useMemo(() => {
    const pinnedItems = [];
    const regularItems = [];
    items.forEach((post) => {
      if (post.isPinned) {
        pinnedItems.push(post);
      } else {
        regularItems.push(post);
      }
    });
    return { pinned: pinnedItems, regular: regularItems };
  }, [items]);

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setForm((prev) => ({ ...prev, coverImage: file }));
  };

  const resetForm = () => {
    if (modalFormRef.current) {
      modalFormRef.current.reset();
    }
    setForm(buildDefaultForm());
    setEditingPost(null);
  };

  const handleModalExited = () => {
    resetForm();
  };

  const handleOpenModal = () => {
    resetForm();
    setShowModal(true);
    dispatch(clearNewsError());
  };

  const handleEdit = (post) => {
    if (modalFormRef.current) {
      modalFormRef.current.reset();
    }
    setEditingPost(post);
    setForm(buildFormFromPost(post));
    setShowModal(true);
    dispatch(clearNewsError());
  };

  const handleCloseModal = () => {
    setShowModal(false);
    dispatch(clearNewsError());
  };

  const buildPayload = () => {
    const payload = new FormData();
    payload.append("title", form.title.trim());
    payload.append("content", form.content.trim());
    payload.append("status", editingPost?.status || "published");

    const summaryValue = form.summary.trim();
    if (summaryValue) {
      payload.append("summary", summaryValue);
    }

    const tagsArray = form.tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    tagsArray.forEach((tag) => payload.append("tags", tag));

    if (form.coverImage) {
      payload.append("coverImage", form.coverImage);
    }

    return payload;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      toast.error("Le titre et le contenu sont obligatoires");
      return;
    }

    const payload = buildPayload();

    try {
      if (editingPost) {
        await dispatch(
          updateNews({ id: editingPost._id, changes: payload })
        ).unwrap();
        toast.success("Actualite mise a jour");
      } else {
        await dispatch(createNews(payload)).unwrap();
        toast.success("Actualite publiee avec succes");
      }
      handleCloseModal();
    } catch (_error) {
      // handled via error effect
    }
  };

  const handleReset = () => {
    if (modalFormRef.current) {
      modalFormRef.current.reset();
    }
    if (editingPost) {
      setForm(buildFormFromPost(editingPost));
      return;
    }
    setForm(buildDefaultForm());
  };

  const handleDelete = async (post) => {
    if (!window.confirm("Confirmer la suppression de cette actualite ?")) {
      return;
    }
    try {
      await dispatch(deleteNews(post._id)).unwrap();
      toast.success("Actualite supprimee");
    } catch (deleteError) {
      const message =
        typeof deleteError === "string"
          ? deleteError
          : "Impossible de supprimer l'actualite";
      toast.error(message);
    }
  };

  const canManagePost = (post) => {
    if (!canPublish || !userId) {
      return false;
    }
    const author = post.author;
    const authorId = normalizeId(
      typeof author === "object" ? author?._id || author?.id || author?.ID : author
    );
    return authorId === userId;
  };

  const renderActions = (post) => {
    if (!canManagePost(post)) {
      return null;
    }
    const isDeleting = deletingIds.includes(post._id);
    return (
      <div className="d-flex justify-content-end gap-2 mt-3">
        <Button
          type="button"
          variant="outline-secondary"
          onClick={() => handleEdit(post)}
          disabled={saving || isDeleting}
        >
          Modifier
        </Button>
        <Button
          type="button"
          variant="outline-danger"
          onClick={() => handleDelete(post)}
          disabled={isDeleting || saving}
        >
          {isDeleting ? "Suppression..." : "Supprimer"}
        </Button>
      </div>
    );
  };

  if (loading && items.length === 0) {
    return (
      <section className="member-dashboard__card">
        <Spiner />
      </section>
    );
  }

  const isEditing = Boolean(editingPost);
  const editingCoverUrl = isEditing
    ? resolveAssetUrl(editingPost.coverImage)
    : null;

  return (
    <section className="member-dashboard__card">
      <header className="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3">
        <div>
          <h2 className="member-dashboard__section-title">Actualites internes</h2>
          <p className="text-muted mb-0">
            Restez informe des dernieres annonces et evenements de l'entreprise.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Badge bg="secondary">{items.length} publication(s)</Badge>
          {canPublish && (
            <Button
              type="button"
              variant="primary"
              className="cta-button"
              onClick={handleOpenModal}
            >
              Publier une actualite
            </Button>
          )}
        </div>
      </header>

      {error && canPublish && (
        <Alert variant="danger" className="mb-3">
          {error}
        </Alert>
      )}

      {items.length === 0 ? (
        <Alert variant="info" className="mb-0">
          Aucune actualite publiee pour le moment.
        </Alert>
      ) : (
        <div className="member-news__list">
          {pinned.length > 0 && (
            <section>
              <h3 className="h6 text-uppercase text-muted mb-2">A la une</h3>
              <Stack gap={3}>
                {pinned.map((post) => {
                  const coverImageUrl = resolveAssetUrl(post.coverImage);
                  return (
                    <Card key={post._id} border="warning" bg="light">
                      <Card.Body>
                        {coverImageUrl && (
                          <div className="member-news__cover mb-3">
                            <img
                              src={coverImageUrl}
                              alt={`Illustration pour ${post.title}`}
                              loading="lazy"
                            />
                          </div>
                        )}
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <div>
                            <Card.Title className="mb-1">{post.title}</Card.Title>
                            <div className="member-news__meta">
                              <span>{post.author?.userName || "Service Communication"}</span>
                              {post.publishedAt && (
                                <span>
                                  Publie le {new Date(post.publishedAt).toLocaleDateString("fr-FR", {
                                    day: "2-digit",
                                    month: "long",
                                    year: "numeric",
                                  })}
                                </span>
                              )}
                            </div>
                          </div>
                          <Badge bg="warning" text="dark">
                            Mis en avant
                          </Badge>
                        </div>
                        {post.summary && (
                          <Card.Subtitle className="mt-2">{post.summary}</Card.Subtitle>
                        )}
                        <Card.Text className="mt-3">{post.content}</Card.Text>
                        {post.tags?.length > 0 && (
                          <div className="member-news__tags">
                            {post.tags.map((tag) => (
                              <Badge key={tag} bg="secondary">
                                #{tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {renderActions(post)}
                      </Card.Body>
                    </Card>
                  );
                })}
              </Stack>
            </section>
          )}

          {regular.length > 0 && (
            <section>
              {pinned.length > 0 && (
                <h3 className="h6 text-uppercase text-muted mb-2 mt-4">Toutes les actualites</h3>
              )}
              <Stack gap={3}>
                {regular.map((post) => {
                  const coverImageUrl = resolveAssetUrl(post.coverImage);
                  return (
                    <Card key={post._id}>
                      <Card.Body>
                        {coverImageUrl && (
                          <div className="member-news__cover mb-3">
                            <img
                              src={coverImageUrl}
                              alt={`Illustration pour ${post.title}`}
                              loading="lazy"
                            />
                          </div>
                        )}
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <div>
                            <Card.Title className="mb-1">{post.title}</Card.Title>
                            <div className="member-news__meta">
                              <span>{post.author?.userName || "Service Communication"}</span>
                              {post.publishedAt && (
                                <span>
                                  Publie le {new Date(post.publishedAt).toLocaleDateString("fr-FR", {
                                    day: "2-digit",
                                    month: "long",
                                    year: "numeric",
                                  })}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        {post.summary && (
                          <Card.Subtitle className="mt-2">{post.summary}</Card.Subtitle>
                        )}
                        <Card.Text className="mt-3">{post.content}</Card.Text>
                        {post.tags?.length > 0 && (
                          <div className="member-news__tags">
                            {post.tags.map((tag) => (
                              <Badge key={tag} bg="light" text="dark">
                                #{tag}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {renderActions(post)}
                      </Card.Body>
                    </Card>
                  );
                })}
              </Stack>
            </section>
          )}
        </div>
      )}

      {canPublish && (
        <Modal
          show={showModal}
          onHide={handleCloseModal}
          onExited={handleModalExited}
          backdrop="static"
          centered
        >
          <Modal.Header closeButton>
            <Modal.Title>
              {isEditing ? "Modifier une actualite" : "Publier une actualite"}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form onSubmit={handleSubmit} ref={modalFormRef}>
              <Form.Group className="mb-3" controlId="member-news-title">
                <Form.Label>Titre</Form.Label>
                <Form.Control
                  value={form.title}
                  onChange={handleChange("title")}
                  placeholder="Annonce importante pour l'equipe"
                  disabled={saving}
                  required
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="member-news-summary">
                <Form.Label>Resume</Form.Label>
                <Form.Control
                  value={form.summary}
                  onChange={handleChange("summary")}
                  placeholder="Resume en une ligne (optionnel)"
                  disabled={saving}
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="member-news-content">
                <Form.Label>Contenu</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={4}
                  value={form.content}
                  onChange={handleChange("content")}
                  placeholder="Redigez ici l'annonce complete"
                  disabled={saving}
                  required
                />
              </Form.Group>

              <Form.Group className="mb-4" controlId="member-news-tags">
                <Form.Label>Mots-cles</Form.Label>
                <Form.Control
                  value={form.tags}
                  onChange={handleChange("tags")}
                  placeholder="Separes par des virgules (ex. Equipe, Evenement)"
                  disabled={saving}
                />
              </Form.Group>

              <Form.Group className="mb-4" controlId="member-news-cover">
                <Form.Label>Image de couverture</Form.Label>
                <Form.Control
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleFileChange}
                  disabled={saving}
                />
                <Form.Text muted>
                  Formats acceptes: PNG ou JPEG. Optionnel.
                </Form.Text>
                {isEditing && editingCoverUrl && (
                  <div className="mt-3">
                    <small className="text-muted d-block mb-1">
                      Apercu actuel (laissez vide pour conserver l'image)
                    </small>
                    <div className="member-news__cover mb-0">
                      <img
                        src={editingCoverUrl}
                        alt={`Couverture actuelle de ${editingPost.title}`}
                        loading="lazy"
                      />
                    </div>
                  </div>
                )}
              </Form.Group>

              <div className="d-flex justify-content-end gap-2">
                <Button
                  type="button"
                  variant="outline-secondary"
                  onClick={handleReset}
                  disabled={saving}
                >
                  Reinitialiser
                </Button>
                <Button type="submit" className="cta-button" disabled={saving}>
                  {saving
                    ? isEditing
                      ? "Enregistrement..."
                      : "Publication..."
                    : isEditing
                    ? "Mettre a jour"
                    : "Publier"}
                </Button>
              </div>
            </Form>
          </Modal.Body>
        </Modal>
      )}
    </section>
  );
};

export default MemberNews;
