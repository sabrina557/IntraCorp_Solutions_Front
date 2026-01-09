import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import Form from "react-bootstrap/Form";
import Button from "react-bootstrap/Button";
import Spinner from "react-bootstrap/Spinner";
import { toast } from "react-toastify";
import { register, clearErrors } from "../../JS/features/authSlice";
import { ROLE_LABELS, ROLES } from "../../JS/constants/roles";
import api from "../../api/axios";
import "./login-register.css";
import "./register.css";

const DEPARTMENT_DEFINITIONS = [
  { code: "IT", label: "Département Informatique (IT)" },
  { code: "SERVICE_CLIENT", label: "Département Service Client" },
  { code: "RH", label: "Département Ressources Humaines (RH)" },
];

const Register = () => {
  const dispatch = useDispatch();
  const { errors: serverErrors, success } = useSelector((state) => state.auth);

  const normalizeErrors = useMemo(
    () => (errPayload) => {
      if (!errPayload) return ["Inscription échouée"]; // fallback
      if (Array.isArray(errPayload)) {
        return errPayload.map((item) =>
          typeof item === "object" && item !== null && "message" in item
            ? String(item.message)
            : String(item)
        );
      }
      if (typeof errPayload === "string") return [errPayload];
      if (typeof errPayload === "object") {
        return Object.values(errPayload)
          .flat()
          .map((value) =>
            typeof value === "object" && value !== null && "message" in value
              ? String(value.message)
              : String(value)
          );
      }
      return ["Inscription échouée"];
    },
    []
  );

  const [newUser, setNewUser] = useState({
    userName: "",
    email: "",
    password: "",
    phone: "",
    roleTitre: "",
    departmentId: "",
    jobTitle: "",
    file: null,
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [departmentsError, setDepartmentsError] = useState(null);

  /* -------------------- handlers -------------------- */

  const handleChange = (e) => {
    setNewUser({ ...newUser, [e.target.name]: e.target.value });
    setErrors({ ...errors, [e.target.name]: "" });
  };

  const validate = () => {
    const err = {};

    if (!newUser.userName.trim())
      err.userName = "Le nom complet est obligatoire";

    if (!newUser.email || !newUser.email.includes("@"))
      err.email = "Une adresse e-mail valide est obligatoire";

    if (!newUser.password || newUser.password.length < 8)
      err.password = "Le mot de passe doit contenir au moins 8 caractères";

    if (!newUser.roleTitre)
      err.roleTitre = "Veuillez sélectionner un rôle";

    if (!newUser.departmentId)
      err.departmentId = "Veuillez sélectionner un département";

    if (!newUser.jobTitle.trim())
      err.jobTitle = "Le poste est obligatoire";

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!validate()) {
      toast.error("Veuillez corriger les erreurs du formulaire");
      return;
    }

    setLoading(true);

    const data = new FormData();
    data.append("userName", newUser.userName);
    data.append("email", newUser.email);
    data.append("password", newUser.password);
    data.append("phone", newUser.phone);
    data.append("roleTitre", newUser.roleTitre);
    data.append("departmentId", newUser.departmentId);
    data.append("jobTitle", newUser.jobTitle);
    if (newUser.file) data.append("profilePic", newUser.file);

    try {
      await dispatch(register(data)).unwrap();
    } catch (error) {
      const messages = normalizeErrors(error || serverErrors);
      const primaryMessage = messages.filter(Boolean)[0] || "Inscription échouée";
      toast.error(`❌ ${primaryMessage}`);
      dispatch(clearErrors());
    } finally {
      setLoading(false);
    }
  };


  /* -------------------- UI -------------------- */

  useEffect(() => {
    if (!success) return;
    toast.success(Array.isArray(success) ? success.join(" ") : success);
  }, [success]);

  useEffect(() => {
    let isActive = true;

    const fetchDepartments = async () => {
      setDepartmentsLoading(true);
      setDepartmentsError(null);
      try {
        const { data } = await api.get("/intranet/departments");
        if (!isActive) return;
        const fetched = Array.isArray(data?.departments) ? data.departments : [];
        const lookupByCode = new Map(
          fetched
            .filter((department) => department && department.code)
            .map((department) => [department.code, department])
        );
        const normalized = DEPARTMENT_DEFINITIONS.map((definition) => {
          const match = lookupByCode.get(definition.code);
          if (!match || !match._id) return null;
          return {
            ...match,
            name: definition.label,
          };
        }).filter(Boolean);

        setDepartments(normalized.length ? normalized : fetched);
      } catch (error) {
        if (!isActive) return;
        const fallbackMessage = "Échec du chargement des départements";
        const apiMessage =
          error?.response?.data?.errors?.[0]?.message ||
          error?.response?.data?.message ||
          error?.message ||
          fallbackMessage;
        setDepartmentsError(apiMessage);
        toast.error(`❌ ${apiMessage}`);
      } finally {
        if (isActive) {
          setDepartmentsLoading(false);
        }
      }
    };

    fetchDepartments();

    return () => {
      isActive = false;
    };
  }, []);

  return (
    <section className="auth-layout register-layout">
      <div className="auth-panel register-panel">
        <div className="auth-panel__header">
          <h2>Créer un compte</h2>
          <p className="muted">Ajouter un nouvel utilisateur à l'espace de travail</p>
        </div>

        <Form className="auth-form register-form" onSubmit={handleRegister} noValidate>
          {/* Full name */}
          <Form.Group className="auth-form__group register-form__group">
            <Form.Label>Nom complet</Form.Label>
            <Form.Control
              name="userName"
              value={newUser.userName}
              onChange={handleChange}
              isInvalid={!!errors.userName}
            />
            <Form.Control.Feedback type="invalid">
              {errors.userName}
            </Form.Control.Feedback>
          </Form.Group>

          {/* Email */}
          <Form.Group className="auth-form__group register-form__group">
            <Form.Label>E-mail</Form.Label>
            <Form.Control
              type="email"
              name="email"
              value={newUser.email}
              onChange={handleChange}
              isInvalid={!!errors.email}
            />
            <Form.Control.Feedback type="invalid">
              {errors.email}
            </Form.Control.Feedback>
          </Form.Group>

          {/* Password */}
          <Form.Group className="auth-form__group register-form__group">
            <Form.Label>Mot de passe</Form.Label>
            <Form.Control
              type="password"
              name="password"
              value={newUser.password}
              onChange={handleChange}
              isInvalid={!!errors.password}
            />
            <Form.Control.Feedback type="invalid">
              {errors.password}
            </Form.Control.Feedback>
          </Form.Group>

          {/* Phone */}
          <Form.Group className="auth-form__group register-form__group">
            <Form.Label>Téléphone</Form.Label>
            <Form.Control
              type="tel"
              name="phone"
              value={newUser.phone}
              onChange={handleChange}
            />
          </Form.Group>

          {/* Role */}
          <Form.Group className="auth-form__group register-form__group">
            <Form.Label>Rôle</Form.Label>
            <Form.Select
              name="roleTitre"
              value={newUser.roleTitre}
              onChange={handleChange}
              isInvalid={!!errors.roleTitre}
            >
              <option value="">Sélectionnez un rôle</option>
              {[ROLES.ADMIN, ROLES.MANAGER, ROLES.EMPLOYEE].map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role] || role}
                </option>
              ))}
            </Form.Select>
            <Form.Control.Feedback type="invalid">
              {errors.roleTitre}
            </Form.Control.Feedback>
          </Form.Group>

          {/* Department */}
          <Form.Group className="auth-form__group register-form__group">
            <Form.Label>Département</Form.Label>
            <Form.Select
              name="departmentId"
              value={newUser.departmentId}
              onChange={handleChange}
              isInvalid={!!errors.departmentId}
              disabled={departmentsLoading && !departments.length}
            >
              <option value="">Sélectionnez un département</option>
              {departments.map((department) => (
                <option key={department._id} value={department._id}>
                  {department.name}
                </option>
              ))}
            </Form.Select>
            <Form.Control.Feedback type="invalid">
              {errors.departmentId}
            </Form.Control.Feedback>
            {departmentsLoading && (
              <Form.Text muted>Chargement des départements...</Form.Text>
            )}
            {departmentsError && !errors.departmentId && (
              <Form.Text className="text-danger">{departmentsError}</Form.Text>
            )}
          </Form.Group>

          {/* Job title */}
          <Form.Group className="auth-form__group register-form__group register-form__group--full">
            <Form.Label>Poste</Form.Label>
            <Form.Control
              name="jobTitle"
              value={newUser.jobTitle}
              onChange={handleChange}
              isInvalid={!!errors.jobTitle}
            />
            <Form.Control.Feedback type="invalid">
              {errors.jobTitle}
            </Form.Control.Feedback>
          </Form.Group>

          {/* Profile picture */}
          <Form.Group className="auth-form__group register-form__group register-form__group--full">
            <Form.Label>Photo de profil</Form.Label>
            <Form.Control
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files[0];
                setNewUser({ ...newUser, file });
                setPreview(file ? URL.createObjectURL(file) : null);
              }}
            />
            {preview && (
              <div className="image-preview">
                <img src={preview} alt="Aperçu du profil" />
              </div>
            )}
          </Form.Group>

          {/* Submit */}
          <div className="register-form__actions register-form__group--full">
            <Button
              className="cta-button register-submit"
              type="submit"
              disabled={loading || departmentsLoading}
            >
              {loading ? (
                <>
                  <Spinner size="sm" className="me-2" />
                  Création...
                </>
              ) : (
                "Créer le compte"
              )}
            </Button>
          </div>
        </Form>
      </div>
    </section>
  );
};

export default Register;
