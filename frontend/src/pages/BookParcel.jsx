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
          <h1 className="page-title">Book a Parcel</h1>
          <p className="page-subtitle">
            Dispatch from an active SwiftParcel hub with instant server-verified pricing.
          </p>
        </div>
        <Link to="/my-parcels" className="btn btn-outline">
          View My Parcels
        </Link>
      </div>

      <div className="card" style={{ maxWidth: "640px" }}>
        {error && (
          <div className="alert alert-error" role="alert">
            {error}
          </div>
        )}

        {bookedParcel && (
          <div className="alert alert-success" role="status">
            <strong>Booking confirmed!</strong> Tracking ID:{" "}
            <span className="tracking-code">{bookedParcel.trackingId}</span> —
            Server charge: <strong>₹{bookedParcel.charge}</strong>{" "}
            (<Link to="/my-parcels">Track in My Parcels</Link>)
          </div>
        )}

        {loadingHubs ? (
          <div className="state-box">Loading operational hubs...</div>
        ) : hubs.length === 0 ? (
          <div className="state-box">
            No operational hubs are currently available for new bookings.
          </div>
        ) : (
          <form className="form-stack" onSubmit={handleSubmit}>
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

            <div className="estimate-box">
              <span className="estimate-label">Estimated Charge</span>
              <span className="estimate-value">
                {estimatedCharge !== null ? `₹${estimatedCharge}` : "—"}
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting ? "Booking parcel..." : "Confirm Booking"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
