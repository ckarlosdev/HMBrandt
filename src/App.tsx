import { Button, Card, Col, Container, Dropdown, Row } from "react-bootstrap";
import { DemolitionSpinner } from "react-demolition-spinner";
import hmbLogo from "./assets/hmbLogo.png";
import "./styles/buttons.css";
import { MdLogout } from "react-icons/md";
import { useEffect, useState } from "react";
import { api } from "./hooks/apiConfig";
import { useAuthStore } from "../src/stores/authStore";
import useUserMe from "./hooks/useUser";
import { CARDS_DATA, type CardItem } from "./types/utils";

function App() {
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);

  // Al volver con "atrás" (bfcache en iOS/Safari) la página se restaura con el
  // estado anterior: limpiamos el spinner de navegación.
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setNavigatingTo(null);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const handleNavigation = (url: string, type: string) => {
    if (navigatingTo) return; // evita doble toque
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
    setNavigatingTo(type);
    window.location.assign(targetUrl.toString());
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
      window.location.assign("https://ckarlosdev.github.io/login/");
    }
  };

  if (loadingUser) {
    return (
      <div className="min-vh-100 d-flex flex-column justify-content-center align-items-center gap-4 bg-light">
        <img className="header-logo" src={hmbLogo} alt="HM Brandt" />
        <DemolitionSpinner
          size="clamp(180px, 60vw, 260px)"
          label="Loading"
          ariaLabel="Loading user"
        />
      </div>
    );
  }

  const fullName = userAuth?.fullName || "Guest";
  const firstName = fullName.trim().split(/\s+/)[0] || "Guest";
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
            window.location.assign("https://ckarlosdev.github.io/login/")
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

      <main className="flex-grow-1 bg-light p-3 p-md-4">
        <div className="text-center mb-3 mb-md-4 pt-1 pt-md-2">
          <h3 className="mb-1 fw-bold">Hi, {firstName}</h3>
          <p className="text-secondary mb-0">Select a module</p>
        </div>

        <Row className="g-3 justify-content-center">
          {CARDS_DATA.filter((card) => canAccess(card.requiredRoles)).map(
            (modulo: CardItem) => {
              const isOpening = navigatingTo === modulo.name;
              return (
                <Col key={modulo.name} xs={12} sm={6} md={4} lg={3}>
                  <Card
                    className="module-card bg-white shadow border rounded-4 text-center hover-shadow-lg transition w-100 h-100"
                    as="button"
                    disabled={navigatingTo !== null}
                    aria-busy={isOpening}
                    onClick={() => handleNavigation(modulo.url, modulo.name)}
                    style={{
                      border: "none",
                      cursor: "pointer",
                      appearance: "none",
                    }}
                  >
                    <Card.Title className="module-title">
                      {modulo.name}
                    </Card.Title>
                    <Card.Body className="position-relative">
                      <img
                        className="module-logo"
                        src={modulo.logo}
                        alt=""
                        style={{ visibility: isOpening ? "hidden" : "visible" }}
                      />
                      {isOpening && (
                        <div className="position-absolute top-50 start-50 translate-middle">
                          <DemolitionSpinner
                            size="clamp(96px, 22vw, 130px)"
                            label={false}
                            ariaLabel={`Opening ${modulo.name}`}
                          />
                        </div>
                      )}
                    </Card.Body>
                  </Card>
                </Col>
              );
            },
          )}
        </Row>
      </main>
    </Container>
  );
}

export default App;
