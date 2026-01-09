import { useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Alert from "react-bootstrap/Alert";
import Badge from "react-bootstrap/Badge";
import Button from "react-bootstrap/Button";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Modal from "react-bootstrap/Modal";
import Stack from "react-bootstrap/Stack";
import { toast } from "react-toastify";
import Spiner from "../../components/Spiner";
import {
  clearNewsError,
  createNews,
  deleteNews,
  fetchNews,
  togglePinNews,
  updateNews,
} from "../../JS/features/intranet/newsSlice";
import { resolveAssetUrl } from "../../JS/utils/assets";

const buildDefaultForm = () => ({
  title: "",
  summary: "",
  content: "",
  tags: "",
  status: "published",
  coverImage: null,
});

const statusLabels = {
  draft: "Brouillon",
  published: "Publie",
};

const buildFormFromPost = (post) => ({
  title: post?.title || "",
  summary: post?.summary || "",
  content: post?.content || "",
  tags: Array.isArray(post?.tags) ? post.tags.join(", ") : "",
  status: post?.status || "published",
  coverImage: null,
});

const News = () => {
  const dispatch = useDispatch();
  const { items, loading, saving, error, deletingIds } = useSelector(
    (state) => state.news
  );
  const [form, setForm] = useState(buildDefaultForm);
  const [showModal, setShowModal] = useState(false);
  const [editingPost, setEditingPost] = useState(null);
  const formRef = useRef(null);

  useEffect(() => {
    dispatch(fetchNews({ status: "all" }));
    return () => {
      dispatch(clearNewsError());
    };
  }, [dispatch]);

  useEffect(() => {
    if (!error) {
      return;
    }
    toast.error(error);
  }, [error]);

  const publishedCount = useMemo(
    () => items.filter((post) => post.status === "published").length,
    [items]
  );

  const handleChange = (field) => (event) => {
    const value = event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setForm((prev) => ({ ...prev, coverImage: file }));
  };

  const resetFormFields = () => {
    if (formRef.current) {
      formRef.current.reset();
    }
    setForm(buildDefaultForm());
    setEditingPost(null);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    dispatch(clearNewsError());
  };

  const handleOpenModal = () => {
    setEditingPost(null);
    setForm(buildDefaultForm());
    setShowModal(true);
    dispatch(clearNewsError());
  };

  const handleEdit = (post) => {
    setEditingPost(post);
    setForm(buildFormFromPost(post));
    setShowModal(true);
    dispatch(clearNewsError());
  };

  const buildPayload = () => {
    const payload = new FormData();
    payload.append("title", form.title.trim());
    payload.append("content", form.content.trim());
    payload.append("status", form.status);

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
      // toast handled by effect
    }
  };

  const handleReset = () => {
    if (editingPost) {
      if (formRef.current) {
        formRef.current.reset();
      }
      setForm(buildFormFromPost(editingPost));
      return;
    }
    resetFormFields();
  };

  const handleTogglePin = (id) => {
    dispatch(togglePinNews(id));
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

  if (loading && !items.length) {
    return (
      <section className="content-card">
        <Spiner />
      </section>
    );
  }

  const isEditing = Boolean(editingPost);
  const editingCoverUrl = editingPost
    ? resolveAssetUrl(editingPost.coverImage)
    : null;

  return (
    <section className="content-card">
      <header className="d-flex align-items-center justify-content-between mb-4">
        <div>
          <h2 className="mb-1">Gestion des actualites</h2>
          <p className="mb-0 text-muted">
            Publiez des annonces et tenez l'organisation informee.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Badge bg="primary">{publishedCount} publie(s)</Badge>
          <Button
            type="button"
            variant="primary"
            className="cta-button"
            onClick={handleOpenModal}
          >
            Publier une actualite
          </Button>
        </div>
      </header>

      {error && (
        <Alert variant="danger" className="mb-3">
          {error}
        </Alert>
      )}

      {items.length === 0 ? (
        <Alert variant="info">Aucune actualite publiee pour le moment.</Alert>
      ) : (
        <Stack gap={3}>
          {items.map((post) => {
            const coverUrl = resolveAssetUrl(post.coverImage);
            const isDeleting = deletingIds.includes(post._id);
            return (
              <Card key={post._id}>
                <Card.Body>
                  {coverUrl && (
                    <div className="news-cover">
                      <img
                        src={coverUrl}
                        alt={`Illustration pour ${post.title}`}
                        loading="lazy"
                      />
                    </div>
                  )}
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <Card.Title className="mb-1">{post.title}</Card.Title>
                      <div className="text-muted small">
                        {post.author?.userName || "Auteur inconnu"} - {statusLabels[post.status] || post.status}
                        {post.publishedAt
                          ? ` - ${new Date(post.publishedAt).toLocaleString()}`
                          : ""}
                      </div>
                    </div>
                    {post.isPinned && <Badge bg="warning">Epingle</Badge>}
                  </div>
                  {post.summary && (
                    <Card.Subtitle className="mb-2">{post.summary}</Card.Subtitle>
                  )}
                  <Card.Text>{post.content}</Card.Text>
                  {post.tags?.length > 0 && (
                    <div className="d-flex flex-wrap gap-2 mt-3">
                      {post.tags.map((tag) => (
                        <Badge key={tag} bg="secondary">
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <div className="d-flex justify-content-end gap-2 mt-3">
                    <Button
                      type="button"
                      variant="outline-primary"
                      onClick={() => handleTogglePin(post._id)}
                      disabled={saving}
                    >
                      {post.isPinned ? "Retirer l'epingle" : "Epingler"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline-secondary"
                      onClick={() => handleEdit(post)}
                      disabled={saving}
                    >
                      Modifier
                    </Button>
                    <Button
                      type="button"
                      variant="outline-danger"
                      onClick={() => handleDelete(post)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? "Suppression..." : "Supprimer"}
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            );
          })}
        </Stack>
      )}

      <Modal
        show={showModal}
        onHide={handleCloseModal}
        onExited={resetFormFields}
        backdrop="static"
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {isEditing ? "Modifier l'actualite" : "Publier une actualite"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form onSubmit={handleSubmit} ref={formRef}>
            <Form.Group className="mb-3" controlId="news-title">
              <Form.Label>Titre</Form.Label>
              <Form.Control
                value={form.title}
                onChange={handleChange("title")}
                placeholder="Les resultats trimestriels sont disponibles"
                disabled={saving}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="news-summary">
              <Form.Label>Resume</Form.Label>
              <Form.Control
                value={form.summary}
                onChange={handleChange("summary")}
                placeholder="Resume en une ligne (optionnel)"
                disabled={saving}
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="news-content">
              <Form.Label>Contenu</Form.Label>
              <Form.Control
                as="textarea"
                rows={5}
                value={form.content}
                onChange={handleChange("content")}
                placeholder="Redigez ici l'annonce complete"
                disabled={saving}
                required
              />
            </Form.Group>

            <Form.Group className="mb-3" controlId="news-cover-image">
              <Form.Label>Image de couverture</Form.Label>
              <Form.Control
                type="file"
                accept="image/png,image/jpeg"
                onChange={handleFileChange}
                disabled={saving}
              />
              <Form.Text muted>
                Formats acceptes: PNG ou JPEG.
              </Form.Text>
              {isEditing && editingCoverUrl && (
                <div className="mt-3">
                  <small className="text-muted d-block mb-1">
                    Apercu actuel (conserve si aucune nouvelle image n'est choisie)
                  </small>
                  <div className="news-cover">
                    <img
                      src={editingCoverUrl}
                      alt={`Couverture actuelle de ${editingPost.title}`}
                      loading="lazy"
                    />
                  </div>
                </div>
              )}
            </Form.Group>

            <Form.Group className="mb-3" controlId="news-tags">
              <Form.Label>Mots-cles</Form.Label>
              <Form.Control
                value={form.tags}
                onChange={handleChange("tags")}
                placeholder="Separes par des virgules (ex. RH, Evenement)"
                disabled={saving}
              />
            </Form.Group>

            <Form.Group className="mb-4" controlId="news-status">
              <Form.Label>Statut</Form.Label>
              <Form.Select
                value={form.status}
                onChange={handleChange("status")}
                disabled={saving}
              >
                <option value="draft">Brouillon</option>
                <option value="published">Publier immediatement</option>
              </Form.Select>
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
                  ? "Enregistrement..."
                  : isEditing
                  ? "Mettre a jour"
                  : "Enregistrer"}
              </Button>
            </div>
          </Form>
        </Modal.Body>
      </Modal>
    </section>
  );
};

export default News;
