import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api";
import ParcelCard from "../components/ParcelCard";

const NEXT_STATUS_MAP = {
  booked: "in-transit",
  "in-transit": "out-for-delivery",
  "out-for-delivery": "delivered",
};

export default function AgentPanel() {
  const [hubs, setHubs] = useState([]);
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [hubsRes, parcelsRes] = await Promise.all([
        apiRequest("/hubs", { auth: false }),
        apiRequest("/parcels"),
      ]);
      setHubs(hubsRes.data || []);
      setParcels(parcelsRes.data || []);
    } catch (err) {
      setError(err.message || "Failed to load agent dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleToggleHub = async (hubId) => {
    setError("");
    setBusyId(hubId);
    try {
      const res = await apiRequest(`/hubs/${hubId}`, { method: "PATCH" });
      setHubs((prev) =>
        prev.map((hub) => (hub._id === hubId ? res.data : hub))
      );
    } catch (err) {
      setError(err.message || "Failed to toggle hub status");
    } finally {
      setBusyId("");
    }
  };

  const handleAdvanceStatus = async (parcelId, nextStatus) => {
    setError("");
    setBusyId(parcelId);
    try {
      const res = await apiRequest(`/parcels/${parcelId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: nextStatus }),
      });
      setParcels((prev) =>
        prev.map((parcel) => (parcel._id === parcelId ? res.data : parcel))
      );
    } catch (err) {
      setError(err.message || "Failed to update parcel status");
    } finally {
      setBusyId("");
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="header-eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            <span>Dispatch Control</span>
          </div>
          <h1 className="page-title">Agent Operations Panel</h1>
          <p className="page-subtitle">
            Manage regional hub availability and advance parcels through delivery milestones.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={loadDashboard}
            disabled={loading}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 12a9 9 0 1 1-2.64-6.36" />
              <path d="M21 3v6h-6" />
            </svg>
            <span>{loading ? "Refreshing..." : "Refresh Dashboard"}</span>
          </button>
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

      {loading ? (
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
          <p>Loading hubs and shipments...</p>
          <span className="state-hint">
            Syncing hub availability and parcel queue from SwiftParcel.
          </span>
        </div>
      ) : (
        <>
          <div className="section-block">
            <div className="section-header">
              <h2 className="section-title">Courier Hubs</h2>
              <span className="section-count">{hubs.length} locations</span>
            </div>
            <div className="hub-grid">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-tile">
                  <div className="hub-tile-top">
                    <div className="hub-title-group">
                      <span className="hub-icon-box" aria-hidden="true">
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M3 21h18" />
                          <path d="M5 21V7l7-4 7 4v14" />
                          <path d="M9 21v-6h6v6" />
                        </svg>
                      </span>
                      <div>
                        <div className="hub-name">{hub.name}</div>
                        <div className="hub-location">
                          {hub.city} — {hub.pincode}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`badge ${
                        hub.isOperational ? "hub-status-op" : "hub-status-off"
                      }`}
                    >
                      <span
                        className={`status-dot ${
                          hub.isOperational ? "status-dot-op" : "status-dot-off"
                        }`}
                        aria-hidden="true"
                      />
                      {hub.isOperational ? "Operational" : "Offline"}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={busyId === hub._id}
                    onClick={() => handleToggleHub(hub._id)}
                  >
                    {busyId === hub._id
                      ? "Updating..."
                      : hub.isOperational
                      ? "Mark Offline"
                      : "Mark Operational"}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="section-block">
            <div className="section-header">
              <h2 className="section-title">All Shipments</h2>
              <span className="section-count">{parcels.length} total</span>
            </div>
            {parcels.length === 0 ? (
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
                    <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" />
                    <path d="M3.27 6.96L12 12l8.73-5.04" />
                    <path d="M12 22.08V12" />
                  </svg>
                </span>
                <p>No parcels have been booked yet.</p>
                <span className="state-hint">
                  New customer shipments will appear here for dispatch updates.
                </span>
              </div>
            ) : (
              <div className="parcel-grid">
                {parcels.map((parcel) => {
                  const nextStatus = NEXT_STATUS_MAP[parcel.status];
                  return (
                    <div
                      key={parcel._id}
                      className="parcel-wrapper parcel-wrapper-attached"
                    >
                      <ParcelCard
                        trackingId={parcel.trackingId}
                        destinationCity={parcel.destinationCity}
                        weightKg={parcel.weightKg}
                        serviceType={parcel.serviceType}
                        status={parcel.status}
                        charge={parcel.charge}
                      />
                      <div className="agent-controls">
                        <span className="agent-origin">
                          {parcel.originHubId?.city
                            ? `From ${parcel.originHubId.city}`
                            : "Dispatch control"}
                        </span>
                        {nextStatus ? (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyId === parcel._id}
                            onClick={() =>
                              handleAdvanceStatus(parcel._id, nextStatus)
                            }
                          >
                            {busyId === parcel._id
                              ? "Updating..."
                              : `Advance to ${nextStatus}`}
                          </button>
                        ) : (
                          <span className="agent-final-state">
                            Final state ({parcel.status})
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}
