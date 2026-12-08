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
          <h1 className="page-title">Agent Operations Panel</h1>
          <p className="page-subtitle">
            Manage regional hub availability and advance parcels through delivery milestones.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline"
          onClick={loadDashboard}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "Refresh Dashboard"}
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="state-box">Loading hubs and shipments...</div>
      ) : (
        <>
          <div className="section-block">
            <h2 className="section-title">Courier Hubs ({hubs.length})</h2>
            <div className="hub-grid">
              {hubs.map((hub) => (
                <div key={hub._id} className="hub-card">
                  <div className="parcel-card-header">
                    <div>
                      <div style={{ fontWeight: 700, color: "var(--navy-900)" }}>
                        {hub.name}
                      </div>
                      <div style={{ fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                        {hub.city} — {hub.pincode}
                      </div>
                    </div>
                    <span
                      className={`badge ${
                        hub.isOperational ? "hub-status-op" : "hub-status-off"
                      }`}
                    >
                      {hub.isOperational ? "Operational" : "Offline"}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="btn btn-navy btn-sm"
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
            <h2 className="section-title">All Shipments ({parcels.length})</h2>
            {parcels.length === 0 ? (
              <div className="state-box">No parcels have been booked yet.</div>
            ) : (
              <div className="parcel-grid">
                {parcels.map((parcel) => {
                  const nextStatus = NEXT_STATUS_MAP[parcel.status];
                  return (
                    <div key={parcel._id} className="parcel-wrapper">
                      <ParcelCard
                        trackingId={parcel.trackingId}
                        destinationCity={parcel.destinationCity}
                        weightKg={parcel.weightKg}
                        serviceType={parcel.serviceType}
                        status={parcel.status}
                        charge={parcel.charge}
                      />
                      <div className="agent-controls">
                        <span style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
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
                          <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--text-muted)" }}>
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
