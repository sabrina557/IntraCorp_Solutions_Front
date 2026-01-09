import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Card from "react-bootstrap/Card";
import Badge from "react-bootstrap/Badge";
import Alert from "react-bootstrap/Alert";
import Stack from "react-bootstrap/Stack";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import { toast } from "react-toastify";
import Spiner from "../../components/Spiner";
import { fetchMyProfile, updateMyProfile } from "../../JS/features/intranet/profilesSlice";
import { ROLE_LABELS } from "../../JS/constants/roles";
import { getUserRole } from "../../JS/utils/roles";
import "./settings.css";

const Profile = () => {
  const dispatch = useDispatch();
  const { user, loading: authLoading, initializing } = useSelector((state) => state.auth);
  const {
    mine: profileData,
    loading: profileLoading,
    error: profileError,
    loaded: profileLoaded,
    saving: profileSaving,
  } = useSelector((state) => state.profiles);

  const [formValues, setFormValues] = useState({
    jobTitle: "",
    officeLocation: "",
    phoneExtension: "",
    skills: "",
    bio: "",
  });

  useEffect(() => {
    if (!user || profileLoading) return;
    if (!profileLoaded || (!profileData && !profileError)) {
      dispatch(fetchMyProfile());
    }
  }, [dispatch, user, profileLoading, profileLoaded, profileData, profileError]);

  useEffect(() => {
    setFormValues({
      jobTitle: profileData?.jobTitle || "",
      officeLocation: profileData?.officeLocation || "",
      phoneExtension: profileData?.phoneExtension || user?.phone || "",
      skills: Array.isArray(profileData?.skills) ? profileData.skills.join(", ") : "",
      bio: profileData?.bio || "",
    });
  }, [profileData, user]);

  if (initializing || authLoading || profileLoading) {
    return (
      <section className="settings-view">
        <div className="settings-loading">
          <Spiner />
        </div>
      </section>
    );
  }

  if (!user || !user.role) {
    return (
      <section className="settings-view">
        <div className="settings-loading">
          <Spiner />
          <p className="mt-3">Chargement du profil...</p>
        </div>
      </section>
    );
  }

  if (!profileLoaded && !profileData) {
    return (
      <section className="settings-view">
        <div className="settings-loading">
          <Spiner />
        </div>
      </section>
    );
  }

  const normalizedRole = getUserRole(profileData?.user) || getUserRole(user);
  const roleLabel = normalizedRole ? ROLE_LABELS[normalizedRole] || normalizedRole : "";

  const profileView = {
    name: profileData?.user?.userName || user?.userName,
    email: profileData?.user?.email || user?.email,
    roleLabel,
    department: profileData?.department?.name || "Non attribué",
    jobTitle: profileData?.jobTitle || "Non renseigné",
  };

  const handleFieldChange = (field) => (event) => {
    setFormValues((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleProfileUpdate = async (event) => {
    event.preventDefault();
    try {
      await dispatch(
        updateMyProfile({
          jobTitle: formValues.jobTitle || undefined,
          officeLocation: formValues.officeLocation || undefined,
          phoneExtension: formValues.phoneExtension || undefined,
          skills: formValues.skills
            .split(",")
            .map((skill) => skill.trim())
            .filter(Boolean),
          bio: formValues.bio || undefined,
        })
      ).unwrap();
      toast.success("Profil mis à jour");
    } catch (error) {
      const message = Array.isArray(error)
        ? error.map((item) => (item?.message ? item.message : String(item))).join(" ")
        : error?.message || String(error || "Mise à jour impossible");
      toast.error(message);
    }
  };

  return (
    <section className="settings-view">
      <header className="settings-header">
        <div>
          <h1>Mon profil</h1>
          <p>Informations visibles par vos collègues sur l'intranet.</p>
        </div>
        <Badge bg="primary" className="settings-role">{profileView.roleLabel || "Rôle inconnu"}</Badge>
      </header>

      {profileError && <Alert variant="danger">{profileError}</Alert>}

      <div className="settings-grid">
        <Card className="settings-section">
          <Card.Body>
            <Card.Title>Détails du profil</Card.Title>
            <Card.Subtitle className="mb-3 text-muted">Ces informations proviennent de votre fiche employé.</Card.Subtitle>
            <Stack gap={3}>
              <div><span className="text-muted d-block">Nom</span><strong>{profileView.name}</strong></div>
              <div><span className="text-muted d-block">Email</span><strong>{profileView.email}</strong></div>
              <div><span className="text-muted d-block">Rôle</span><strong>{profileView.roleLabel}</strong></div>
              <div><span className="text-muted d-block">Département</span><strong>{profileView.department}</strong></div>
              <div><span className="text-muted d-block">Poste</span><strong>{profileView.jobTitle}</strong></div>
            </Stack>
          </Card.Body>
        </Card>

        {!profileData && !profileError && (
          <Card className="settings-section">
            <Card.Body>
              <Alert variant="info" className="mb-0">
                Votre profil détaillé n'est pas encore configuré. Complétez les informations ci-dessous pour le rendre visible à votre équipe.
              </Alert>
            </Card.Body>
          </Card>
        )}

        <Card className="settings-section">
          <Card.Body>
            <Card.Title>Mettre à jour mon profil</Card.Title>
            <Card.Subtitle className="mb-3 text-muted">
              Ajustez les informations visibles par votre équipe.
            </Card.Subtitle>

            <Form onSubmit={handleProfileUpdate}>
              <Form.Group className="mb-3" controlId="profile-jobTitle">
                <Form.Label>Poste</Form.Label>
                <Form.Control
                  value={formValues.jobTitle}
                  onChange={handleFieldChange("jobTitle")}
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="profile-officeLocation">
                <Form.Label>Lieu de travail</Form.Label>
                <Form.Control
                  value={formValues.officeLocation}
                  onChange={handleFieldChange("officeLocation")}
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="profile-phoneExtension">
                <Form.Label>Téléphone</Form.Label>
                <Form.Control
                  value={formValues.phoneExtension}
                  onChange={handleFieldChange("phoneExtension")}
                />
              </Form.Group>

              <Form.Group className="mb-3" controlId="profile-skills">
                <Form.Label>Compétences</Form.Label>
                <Form.Control
                  value={formValues.skills}
                  placeholder="Communication, Gestion projet, ..."
                  onChange={handleFieldChange("skills")}
                />
                <Form.Text muted>Séparer chaque compétence par une virgule.</Form.Text>
              </Form.Group>

              <Form.Group className="mb-3" controlId="profile-bio">
                <Form.Label>Biographie</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={formValues.bio}
                  onChange={handleFieldChange("bio")}
                />
              </Form.Group>

              <div className="d-flex justify-content-end">
                <Button type="submit" className="cta-button" disabled={profileSaving}>
                  {profileSaving ? "Enregistrement..." : "Enregistrer"}
                </Button>
              </div>
            </Form>
          </Card.Body>
        </Card>
      </div>
    </section>
  );
};

export default Profile;
