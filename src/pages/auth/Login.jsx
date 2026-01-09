import Button from "react-bootstrap/Button";
import Form from "react-bootstrap/Form";
import Alert from "react-bootstrap/Alert";
import "./login-register.css";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";
import { login } from "../../JS/features/authSlice";
import { getUserRole } from "../../JS/utils/roles";
import { ROLES } from "../../JS/constants/roles";
import Spiner from "../../components/Spiner";

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, errors, initializing, nextRoute } = useSelector(
    (state) => state.auth
  );

  const [credentials, setCredentials] = useState({
    email: "",
    password: "",
  });

  const errorMessage = useMemo(() => {
    if (!errors) return null;
    if (Array.isArray(errors)) {
      return errors
        .map((entry) => {
          if (typeof entry === "string") return entry;
          if (entry && typeof entry === "object" && "message" in entry) {
            return String(entry.message);
          }
          return String(entry ?? "");
        })
        .filter(Boolean)
        .join(" ");
    }
    if (typeof errors === "string") return errors;
    if (typeof errors === "object") {
      return Object.values(errors)
        .flat()
        .map((value) => {
          if (typeof value === "string") return value;
          if (value && typeof value === "object" && "message" in value) {
            return String(value.message);
          }
          return String(value ?? "");
        })
        .filter(Boolean)
        .join(" ");
    }
    return null;
  }, [errors]);

  useEffect(() => {
    if (initializing || !user) return;

    const roleName = getUserRole(user);
    if (roleName === ROLES.ADMIN || roleName === ROLES.MANAGER || roleName === ROLES.EMPLOYEE) {
      const target =
        nextRoute || (roleName === ROLES.ADMIN ? "/admin/dashboard/news" : "/workspace/news");
      navigate(target, { replace: true });
      return;
    }

    navigate("/unauthorized", { replace: true });
  }, [user, initializing, nextRoute, navigate]);

  useEffect(() => {
    if (!errorMessage) return;
    toast.error(errorMessage, { toastId: "auth/login-error" });
  }, [errorMessage]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setCredentials((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    dispatch(
      login({
        email: credentials.email,
        password: credentials.password,
      })
    );
  };

  if (initializing) {
    return (
      <section className="auth-layout auth-layout--loading">
        <div className="auth-loading">
          <Spiner />
        </div>
      </section>
    );
  }

  return (
    <section className="auth-layout">
      <div className="auth-illustration" aria-hidden="true">
        <div className="auth-illustration__overlay">
          <h1>Bienvenue</h1>
          <p>Connectez-vous et gardez votre organisation alignée depuis un même espace.</p>
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-panel__header">
          <h2>Connectez-vous à votre compte</h2>
          <p className="muted">Accédez en toute sécurité à votre tableau de bord personnalisé.</p>
        </div>

        {errorMessage && <Alert variant="danger">{errorMessage}</Alert>}

        <Form className="auth-form" onSubmit={handleSubmit} noValidate>
          <Form.Group className="auth-form__group" controlId="loginEmail">
            <Form.Label>Adresse e-mail</Form.Label>
            <Form.Control
              type="email"
              name="email"
              placeholder="nom@exemple.com"
              value={credentials.email}
              onChange={handleChange}
              autoComplete="email"
              required
              disabled={loading}
            />
          </Form.Group>

          <Form.Group className="auth-form__group" controlId="loginPassword">
            <Form.Label>Mot de passe</Form.Label>
            <Form.Control
              type="password"
              name="password"
              placeholder="Saisissez votre mot de passe"
              value={credentials.password}
              onChange={handleChange}
              autoComplete="current-password"
              required
              disabled={loading}
            />
          </Form.Group>

          <div className="auth-form__actions">
            <Button type="submit" className="cta-button" disabled={loading}>
              {loading ? "Connexion..." : "Se connecter"}
            </Button>
          </div>
        </Form>
      </div>
    </section>
  );
};

export default Login;
