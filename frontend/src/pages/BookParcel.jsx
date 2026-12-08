import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";

export default function BookParcel() {
  const [hubs, setHubs] = useState([]);
  const [loadingHubs, setLoadingHubs] = useState(true);
  const [originHubId, setOriginHubId] = useState("");
  const [destinationCity, setDestinationCity] = useState("");
  const [weightKg, setWeightKg] = useState("2");
  const [serviceType, setServiceType] = useState("standard");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [bookedParcel, setBookedParcel] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchHubs = async () => {
      setLoadingHubs(true);
      setError("");
      try {
        const res = await apiRequest("/hubs", { auth: false });
        if (!active) return;
        const operationalHubs = (res.data || []).filter(
          (hub) => hub.isOperational
        );
        setHubs(operationalHubs);
        if (operationalHubs.length > 0) {
          setOriginHubId((prev) => prev || operationalHubs[0]._id);
        }
      } catch (err) {
        if (active) {
          setError(err.message || "Failed to load operational hubs");
        }
      } finally {
        if (active) setLoadingHubs(false);
      }
    };

    fetchHubs();
    return () => {
      active = false;
    };
  }, []);

  // Estimated charge is derived during render and never stored in state.
  const parsedWeight = Number(weightKg);
  const estimatedCharge =
    Number.isFinite(parsedWeight) && parsedWeight > 0
      ? Math.round(
          (50 + 20 * parsedWeight) * (serviceType === "express" ? 1.5 : 1)
        )
      : null;

  const selectedHub = hubs.find((hub) => hub._id === originHubId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBookedParcel(null);

    if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
      setError("Please enter a valid weight greater than 0 kg.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest("/parcels", {
        method: "POST",
        body: JSON.stringify({
          originHubId,
          destinationCity,
          weightKg: parsedWeight,
          serviceType,
        }),
      });
      setBookedParcel(res.data);
      setDestinationCity("");
    } catch (err) {
      setError(err.message || "Failed to book parcel");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="header-eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            <span>New Dispatch</span>
          </div>
          <h1 className="page-title">Book a Parcel</h1>
          <p className="page-subtitle">
            Dispatch from an active SwiftParcel hub with instant server-verified pricing.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/my-parcels" className="btn btn-outline">
            View My Parcels
          </Link>
        </div>
      </div>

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

      {bookedParcel && (
        <div className="alert alert-success" role="status">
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
          <span>
            <strong>Booking confirmed!</strong> Tracking ID:{" "}
            <span className="tracking-code">{bookedParcel.trackingId}</span> —
            Server charge: <strong>₹{bookedParcel.charge}</strong>{" "}
            (<Link to="/my-parcels">Track in My Parcels</Link>)
          </span>
        </div>
      )}

      {loadingHubs ? (
        <div className="state-box">
          <span className="state-icon" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2L21 7v10l-9 5-9-5V7l9-5z" />
              <path d="M3 7l9 5 9-5" />
              <path d="M12 22V12" />
            </svg>
          </span>
          <p>Loading operational hubs...</p>
          <span className="state-hint">
            Checking active dispatch hubs before preparing your booking form.
          </span>
        </div>
      ) : hubs.length === 0 ? (
        <div className="state-box">
          <span className="state-icon" aria-hidden="true">
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v4M12 16h.01" />
            </svg>
          </span>
          <p>No operational hubs are currently available for new bookings.</p>
          <span className="state-hint">
            All regional hubs are currently offline. Please try again later.
          </span>
        </div>
      ) : (
        <div className="book-layout">
          <div className="card">
            <form className="form-stack" onSubmit={handleSubmit}>
              <div className="form-section">
                <h2 className="form-section-title">1. Route Details</h2>
                <div className="form-group">
                  <label htmlFor="book-hub">Origin Hub (Operational Only)</label>
                  <select
                    id="book-hub"
                    className="form-control"
                    value={originHubId}
                    onChange={(e) => setOriginHubId(e.target.value)}
                    required
                  >
                    {hubs.map((hub) => (
                      <option key={hub._id} value={hub._id}>
                        {hub.name} — {hub.city} ({hub.pincode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid-2">
                  <div className="form-group">
                    <label htmlFor="book-destination">Destination City</label>
                    <input
                      id="book-destination"
                      type="text"
                      className="form-control"
                      value={destinationCity}
                      onChange={(e) => setDestinationCity(e.target.value)}
                      placeholder="e.g. Pune"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="book-weight">Weight (kg)</label>
                    <input
                      id="book-weight"
                      type="number"
                      step="0.1"
                      min="0.1"
                      className="form-control"
                      value={weightKg}
                      onChange={(e) => setWeightKg(e.target.value)}
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h2 className="form-section-title">2. Service Tier</h2>
                <div className="form-group">
                  <label>Service Type</label>
                  <div className="radio-row">
                    <label
                      className={`radio-option ${
                        serviceType === "standard" ? "selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="serviceType"
                        value="standard"
                        checked={serviceType === "standard"}
                        onChange={(e) => setServiceType(e.target.value)}
                      />
                      <span>Standard (Base ₹50 + ₹20/kg)</span>
                    </label>
                    <label
                      className={`radio-option ${
                        serviceType === "express" ? "selected" : ""
                      }`}
                    >
                      <input
                        type="radio"
                        name="serviceType"
                        value="express"
                        checked={serviceType === "express"}
                        onChange={(e) => setServiceType(e.target.value)}
                      />
                      <span>Express (1.5× priority)</span>
                    </label>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={submitting}
              >
                {submitting ? "Booking parcel..." : "Confirm Booking"}
              </button>
            </form>
          </div>

          <aside className="estimate-panel" aria-label="Estimated charge summary">
            <div className="estimate-eyebrow">
              <span className="estimate-dot" aria-hidden="true" />
              <span>Estimated Charge</span>
            </div>
            <div className="estimate-value">
              {estimatedCharge !== null ? `₹${estimatedCharge}` : "—"}
            </div>
            <div className="estimate-divider" />
            <div className="estimate-summary">
              <div className="estimate-row">
                <span>Origin Hub</span>
                <strong>{selectedHub ? selectedHub.city : "—"}</strong>
              </div>
              <div className="estimate-row">
                <span>Weight</span>
                <strong>
                  {Number.isFinite(parsedWeight) && parsedWeight > 0
                    ? `${parsedWeight} kg`
                    : "—"}
                </strong>
              </div>
              <div className="estimate-row">
                <span>Service</span>
                <strong>
                  {serviceType === "express" ? "Express (1.5×)" : "Standard"}
                </strong>
              </div>
            </div>
            <p className="estimate-note">
              Final charge is verified and calculated on the server when you confirm booking.
            </p>
          </aside>
        </div>
      )}
    </section>
  );
}
