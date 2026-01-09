import { useEffect, useState } from "react";
import Container from "react-bootstrap/Container";
import Button from "react-bootstrap/Button";
import Navbar from "react-bootstrap/Navbar";
import { useDispatch } from "react-redux";
import { logout } from "../JS/features/authSlice";
import { useNavigate } from "react-router-dom";
import logo from "../assets/logo.png";
function NavBare() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(() => {
    if (typeof window !== "undefined") {
      return window.localStorage.getItem("app-theme") === "dark" ? "dark" : "light";
    }
    return "light";
  });

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.classList.toggle("theme-dark", theme === "dark");
    if (typeof window !== "undefined") {
      window.localStorage.setItem("app-theme", theme);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  };
  return (
    <Navbar expand="lg" className="app-navbar">
      <Container className="align-items-center">
        <div className="d-flex align-items-center gap-3">
          <img src={logo} alt="IntraCorp Solutions" className="app-navbar__logo" />
        </div>
        <Navbar.Toggle aria-controls="basic-navbar-nav" />
        <Navbar.Collapse id="basic-navbar-nav">
          <div className="ms-auto d-flex align-items-center gap-3 justify-content-end flex-nowrap">
            <Button
              variant="outline-secondary"
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Passer en mode clair" : "Passer en mode sombre"}
            >
              {theme === "dark" ? "🌙" : "☀️"}
            </Button>
            <Button
              variant="primary"
              className="cta-button"
              onClick={() => {
                dispatch(logout(navigate));
              }}
            >
              Se déconnecter
            </Button>
          </div>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavBare;
