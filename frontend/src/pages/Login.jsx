import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";

const getRedirectForRole = (role) => {
  if (role === "agent") return "/agent";
  if (role === "customer") return "/my-parcels";
  return "/login";
};

export default function Login() {
  const { isAuthenticated, user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const registeredMessage = location.state?.registeredMessage || "";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return <Navigate to={getRedirectForRole(user.role)} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const response = await apiRequest("/auth/login", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ email, password }),
      });

      const { token, user: loggedInUser } = response.data;
      login(token, loggedInUser);
      navigate(getRedirectForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      setError(err.message || "Unable to sign in");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <aside className="auth-visual-panel" aria-label="SwiftParcel overview">
        <div>
          <span className="auth-visual-badge">SwiftParcel Dispatch Network</span>
          <h2 className="auth-visual-headline">
            Precision courier booking across active regional hubs.
          </h2>
          <p className="auth-visual-copy">
            Book shipments with transparent pricing, follow every delivery milestone, and manage hub capacity in real time.
          </p>
        </div>

        <div className="auth-illustration-wrap" aria-hidden="true">
          <svg
            className="auth-illustration-svg"
            viewBox="0 0 420 190"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect
              x="12"
              y="18"
              width="396"
              height="154"
              rx="14"
              stroke="rgba(255,255,255,0.16)"
              strokeDasharray="4 4"
            />
            <path
              d="M54 128 C 122 128, 128 62, 206 62 C 284 62, 294 118, 364 118"
              stroke="#FFC53D"
              strokeWidth="3"
              strokeDasharray="7 6"
              strokeLinecap="round"
            />
            <circle cx="54" cy="128" r="14" fill="#FFFFFF" />
            <circle cx="54" cy="128" r="6" fill="#0F3D3E" />
            <rect x="34" y="148" width="42" height="10" rx="5" fill="rgba(255,255,255,0.28)" />

            <circle cx="206" cy="62" r="18" fill="#FFC53D" />
            <path
              d="M206 53l8 4.5v9l-8 4.5-8-4.5v-9l8-4.5z"
              stroke="#142021"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <rect x="176" y="88" width="60" height="10" rx="5" fill="rgba(255,255,255,0.34)" />

            <circle cx="364" cy="118" r="14" fill="#FFFFFF" />
            <path
              d="M359 118l3.5 3.5 6.5-7"
              stroke="#0F3D3E"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="340" y="140" width="48" height="10" rx="5" fill="rgba(255,255,255,0.28)" />
          </svg>
        </div>

        <div className="auth-visual-meta">
          <span>Server-verified pricing</span>
          <span>Live hub status</span>
          <span>4-stage delivery tracking</span>
        </div>
      </aside>

      <section className="auth-form-panel">
        <div className="auth-form-inner">
          <h1>Sign in to SwiftParcel</h1>
          <p className="subtitle">
            Book shipments, track deliveries, or manage hub operations.
          </p>

          {registeredMessage && (
            <div className="alert alert-success">
              <svg
                className="alert-icon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M9 12l2 2 4-4" />
              </svg>
              <span>{registeredMessage}</span>
            </div>
          )}
          {error && (
            <div className="alert alert-error" role="alert">
              <svg
                className="alert-icon"
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16h.01" />
              </svg>
              <span>{error}</span>
            </div>
          )}

          <form className="form-stack" onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="login-password">Password</label>
              <input
                id="login-password"
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={submitting}
            >
              {submitting ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="auth-footer">
            New customer? <Link to="/register">Create an account</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
