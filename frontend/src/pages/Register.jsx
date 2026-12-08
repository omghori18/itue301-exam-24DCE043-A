import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user) {
    return (
      <Navigate
        to={user.role === "agent" ? "/agent" : "/my-parcels"}
        replace
      />
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await apiRequest("/auth/register", {
        method: "POST",
        auth: false,
        body: JSON.stringify({ name, email, phone, password }),
      });

      navigate("/login", {
        replace: true,
        state: {
          registeredMessage:
            "Account created successfully. Please sign in with your credentials.",
        },
      });
    } catch (err) {
      setError(err.message || "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-split">
      <aside className="auth-visual-panel" aria-label="SwiftParcel customer onboarding">
        <div>
          <span className="auth-visual-badge">SwiftParcel Customer Portal</span>
          <h2 className="auth-visual-headline">
            Send couriers with instant pricing and live tracking.
          </h2>
          <p className="auth-visual-copy">
            Open your customer account to dispatch parcels from operational hubs and follow every delivery stage.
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
          <span>Standard &amp; Express</span>
          <span>Instant tracking ID</span>
          <span>Free pre-dispatch cancel</span>
        </div>
      </aside>

      <section className="auth-form-panel">
        <div className="auth-form-inner">
          <h1>Create Customer Account</h1>
          <p className="subtitle">
            Register with SwiftParcel to book and manage your courier deliveries.
          </p>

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
              <label htmlFor="register-name">Full Name</label>
              <input
                id="register-name"
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Mehta"
                required
              />
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="register-email">Email</label>
                <input
                  id="register-email"
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav@example.com"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="register-phone">Phone Number</label>
                <input
                  id="register-phone"
                  type="tel"
                  className="form-control"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="9876543210"
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="register-password">Password</label>
              <input
                id="register-password"
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Choose a strong password"
                minLength={6}
                required
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              disabled={submitting}
            >
              {submitting ? "Creating account..." : "Register"}
            </button>
          </form>

          <div className="auth-footer">
            Already registered? <Link to="/login">Sign in</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
