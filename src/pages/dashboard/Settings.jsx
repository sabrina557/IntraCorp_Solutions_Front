import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Card from "react-bootstrap/Card";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Stack from "react-bootstrap/Stack";
import Badge from "react-bootstrap/Badge";
import Alert from "react-bootstrap/Alert";
import { toast } from "react-toastify";
import Spiner from "../../components/Spiner";
import { fetchMyProfile, updateMyProfile } from "../../JS/features/intranet/profilesSlice";
import { ROLE_LABELS, ROLES } from "../../JS/constants/roles";
import { getUserRole } from "../../JS/utils/roles";
import "./settings.css";

const Settings = () => {
  const dispatch = useDispatch();
  const { user, loading: authLoading, initializing } = useSelector((state) => state.auth);
  const {
    mine: profileData,
    loading: profileLoading,
    error: profileError,
    loaded: profileLoaded,
  } = useSelector((state) => state.profiles);

  const [profileView, setProfileView] = useState({
    fullName: "",
    email: "",
    roleLabel: "",
    department: "",
    jobTitle: "",
    officeLocation: "",
    manager: "",
    phoneExtension: "",
    skills: "",
    bio: "",
  });

  const [security, setSecurity] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  // Charger le profil
  useEffect(() => {
    if (!user || profileLoading || profileError) return;
    if (profileLoaded) return;
    dispatch(fetchMyProfile());
  }, [dispatch, user, profileLoading, profileError, profileLoaded]);

  // Hydrater les champs du formulaire
  useEffect(() => {
    if (!user) return;
    const normalizedRole = getUserRole(profileData?.user) || getUserRole(user) || "";
    const roleLabel = normalizedRole ? ROLE_LABELS[normalizedRole] || normalizedRole : "";

    setProfileView({
      fullName: profileData?.user?.userName || user?.userName || "",
      email: profileData?.user?.email || user?.email || "",
      roleLabel,
      department: profileData?.department?.name || "",
      jobTitle: profileData?.jobTitle || "",
      officeLocation: profileData?.officeLocation || "",
      manager: profileData?.manager?.userName || "",
      phoneExtension: profileData?.phoneExtension || user?.phone || "",
      skills: Array.isArray(profileData?.skills) ? profileData.skills.join(", ") : "",
      bio: profileData?.bio || "",
    });
  }, [user, profileData]);

  // Permissions pour édition
  const canEditProfile = [ROLES.ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE].includes(
    getUserRole(user)
  );

  // Changement de champ
  const handleChange = (field) => (e) => {
    setProfileView({ ...profileView, [field]: e.target.value });
  };

  // Soumission du profil
  const handleProfileSubmit = (e) => {
    e.preventDefault();
    dispatch(
      updateMyProfile({
        userName: profileView.fullName,
        jobTitle: profileView.jobTitle,
        officeLocation: profileView.officeLocation,
        phoneExtension: profileView.phoneExtension,
        skills: profileView.skills.split(",").map((s) => s.trim()),
        bio: profileView.bio,
      })
    )
      .unwrap()
      .then(() => toast.success("Profil mis à jour avec succès"))
      .catch((err) => toast.error(err));
  };

  // Changement du mot de passe (temporaire)
  const handleSecurityChange = (field) => (e) => {
    setSecurity((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSecuritySubmit = (e) => {
    e.preventDefault();
    if (security.newPassword && security.newPassword !== security.confirmPassword) {
      toast.error("La confirmation du nouveau mot de passe ne correspond pas");
      return;
    }
    toast.info("La mise à jour du mot de passe sera bientôt disponible");
    setSecurity({ currentPassword: "", newPassword: "", confirmPassword: "" });
  };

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

  return (
    <section className="settings-view">
      <header className="settings-header">
        <div>
          <h1>Paramètres du compte</h1>
          <p>Modifiez vos informations personnelles, votre sécurité et vos préférences.</p>
        </div>
        <Badge bg="primary" className="settings-role">
          {profileView.roleLabel || "INCONNU"}
        </Badge>
      </header>

      <div className="settings-grid">
        {/* FORMULAIRE PROFIL */}
        <Card className="settings-section">
          <Card.Body>
            <Card.Title>Informations du profil</Card.Title>
            {profileError && (
              <Alert variant="danger">
                {profileError}
              </Alert>
            )}
            {!profileError && profileLoaded && !profileData && (
              <Alert variant="info">
                Votre profil intranet n'a pas encore été configuré.
              </Alert>
            )}

            <Form onSubmit={handleProfileSubmit}>
              <Form.Group className="mb-3">
                <Form.Label>Nom complet</Form.Label>
                <Form.Control
                  value={profileView.fullName}
                  onChange={handleChange("fullName")}
                  disabled={!canEditProfile}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>E-mail</Form.Label>
                <Form.Control value={profileView.email} disabled />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Téléphone</Form.Label>
                <Form.Control
                  value={profileView.phoneExtension}
                  onChange={handleChange("phoneExtension")}
                  disabled={!canEditProfile}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Département</Form.Label>
                <Form.Control value={profileView.department} disabled />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Poste</Form.Label>
                <Form.Control
                  value={profileView.jobTitle}
                  onChange={handleChange("jobTitle")}
                  disabled={!canEditProfile}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Lieu de travail</Form.Label>
                <Form.Control
                  value={profileView.officeLocation}
                  onChange={handleChange("officeLocation")}
                  disabled={!canEditProfile}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Responsable</Form.Label>
                <Form.Control value={profileView.manager} disabled />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Compétences</Form.Label>
                <Form.Control
                  value={profileView.skills}
                  onChange={handleChange("skills")}
                  disabled={!canEditProfile}
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Biographie</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={3}
                  value={profileView.bio}
                  onChange={handleChange("bio")}
                  disabled={!canEditProfile}
                />
              </Form.Group>

              {canEditProfile && (
                <Button type="submit" className="cta-button">
                  Enregistrer
                </Button>
              )}
            </Form>
          </Card.Body>
        </Card>

        {/* FORMULAIRE SECURITE */}
        <Card className="settings-section">
          <Card.Body>
            <Card.Title>Sécurité</Card.Title>
            <Form onSubmit={handleSecuritySubmit}>
              <Form.Group className="mb-3">
                <Form.Label>Mot de passe actuel</Form.Label>
                <Form.Control
                  type="password"
                  value={security.currentPassword}
                  onChange={handleSecurityChange("currentPassword")}
                  placeholder="Saisissez le mot de passe actuel"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Nouveau mot de passe</Form.Label>
                <Form.Control
                  type="password"
                  value={security.newPassword}
                  onChange={handleSecurityChange("newPassword")}
                  placeholder="Saisissez le nouveau mot de passe"
                />
              </Form.Group>

              <Form.Group className="mb-3">
                <Form.Label>Confirmez le nouveau mot de passe</Form.Label>
                <Form.Control
                  type="password"
                  value={security.confirmPassword}
                  onChange={handleSecurityChange("confirmPassword")}
                  placeholder="Confirmez le nouveau mot de passe"
                />
              </Form.Group>

              <Stack direction="horizontal" gap={3} className="justify-content-end">
                <Button
                  variant="outline-secondary"
                  type="button"
                  onClick={() => setSecurity({ currentPassword: "", newPassword: "", confirmPassword: "" })}
                >
                  Effacer
                </Button>
                <Button type="submit" className="cta-button">
                  Mettre à jour le mot de passe
                </Button>
              </Stack>
            </Form>
          </Card.Body>
        </Card>
      </div>
    </section>
  );
};

export default Settings;
