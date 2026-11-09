import {
  Button,
  Card,
  Col,
  Container,
  Dropdown,
  Row,
  Spinner,
} from "react-bootstrap";
import hmbLogo from "./assets/hmbLogo.png";
import "./styles/buttons.css";
import { MdLogout } from "react-icons/md";
import { useState } from "react";
import { api } from "./hooks/apiConfig";
import { useAuthStore } from "../src/stores/authStore";
import useUserMe from "./hooks/useUser";
import { CARDS_DATA } from "./types/utils";

function App() {
  const handleNavigation = (url: string, type: string) => {
    const targetUrl = new URL(url);

    // 1. Solo adjuntamos tokens si el tipo requiere SSO/autenticación externa
    if (type === "Equipment Issues") {
      if (!token) {
        console.warn("Token not found");
        return;
      }

      targetUrl.searchParams.set("token", token);
      if (refreshToken) {
        targetUrl.searchParams.set("refreshToken", refreshToken);
      }
    }

    // 2. La navegación se ejecuta SIEMPRE para todos los tipos
    window.location.href = targetUrl.toString();
  };

  const [isLoading, setIsLoading] = useState(false);
  const { refreshToken, logout, user: userAuth, token } = useAuthStore();
  const { isLoading: loadingUser } = useUserMe();

  const handleLogout = async () => {
    setIsLoading(true);
    try {
      if (refreshToken) {
        await api.post("/auth/revoke", { refreshToken });
      }
    } catch (error) {
      console.error("Error revoking token, loging out local...", error);
    } finally {
      logout();
      window.location.href = "https://ckarlosdev.github.io/login/";
    }
  };

  if (loadingUser) {
    return <Spinner />;
  }

  const fullName = userAuth?.fullName || "Guest";
  const initials =
    fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .filter((_, i, arr) => i === 0 || i === arr.length - 1)
      .join("")
      .toUpperCase() || "?";

  // console.log("a", userAuth);
  const canAccess = (cardRoles: string[]) => {
    // Verificamos si alguno de los roles del usuario coincide con los requeridos
    return userAuth?.roles.some((role) => cardRoles.includes(role.name));
  };

  if (!token) {
    return (
      <div style={{ textAlign: "center", marginTop: "50px" }}>
        <h4>Session expired. Redirecting to login...</h4>
        <Button
          variant="outline-secondary"
          onClick={() =>
            (window.location.href = "https://ckarlosdev.github.io/login/")
          }
        >
          Go to Login
        </Button>
      </div>
    );
  }

  return (
    <Container fluid className="d-flex flex-column min-vh-100 p-0">
      <header className="app-header">
        <div />

        <img className="header-logo" src={hmbLogo} alt="HM Brandt" />

        <div className="header-actions">
          {/* Tablet / desktop: name + logout button */}
          <div className="d-none d-md-flex align-items-center gap-3">
            <div className="header-user text-truncate">
              <span style={{ opacity: 0.7 }}>User: </span>
              <span className="text-dark">{fullName}</span>
            </div>
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={handleLogout}
              disabled={isLoading}
              className="logout-btn flex-shrink-0"
            >
              <span style={{ marginRight: "4px" }}>
                {isLoading ? "Logging out" : "Logout"}
              </span>
              <MdLogout size={18} />
            </Button>
          </div>

          {/* Mobile: initials avatar with dropdown */}
          <Dropdown align="end" className="d-md-none">
            <Dropdown.Toggle
              as="button"
              className="avatar-btn"
              aria-label={`User menu for ${fullName}`}
            >
              {initials}
            </Dropdown.Toggle>
            <Dropdown.Menu className="shadow border-0 rounded-3">
              <Dropdown.Header className="avatar-menu-header">
                <div className="fw-bold text-dark text-truncate">
                  {fullName}
                </div>
              </Dropdown.Header>
              <Dropdown.Divider />
              <Dropdown.Item
                as="button"
                onClick={handleLogout}
                disabled={isLoading}
                className="d-flex align-items-center gap-2 text-danger"
              >
                <MdLogout size={18} />
                {isLoading ? "Logging out..." : "Logout"}
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown>
        </div>
      </header>

      <Row className="flex-grow-1 m-0 bg-light">
        <Col className="d-flex justify-content-center p-2 p-md-4">
          <Row className="flex-grow-1 m-0">
            <Col className="d-flex justify-content-center p-2 p-md-4">
              <div style={{ width: "100%" }}>
                <h3 className="text-center mb-3 mb-md-5">Select a Module</h3>

                <Row className="g-4 justify-content-center">
                  {CARDS_DATA.filter((card) =>
                    canAccess(card.requiredRoles),
                  ).map((modulo: any) => (
                    <Col key={modulo.name} xs={12} md={6} lg={4}>
                      <Card
                        className="module-card bg-white shadow border rounded-4 text-center hover-shadow-lg transition w-100 h-100"
                        as="button"
                        onClick={() =>
                          handleNavigation(modulo.url, modulo.name)
                        }
                        style={{
                          border: "none",
                          cursor: "pointer",
                          appearance: "none",
                        }}
                      >
                        <Card.Title className="module-title">
                          {modulo.name}
                        </Card.Title>
                        <Card.Body>
                          <img
                            className="module-logo"
                            src={modulo.logo}
                            alt=""
                          />
                        </Card.Body>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </div>
            </Col>
          </Row>
        </Col>
      </Row>
    </Container>
  );
}

export default App;
