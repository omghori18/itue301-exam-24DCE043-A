import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import ParcelCard from "../components/ParcelCard";

export default function MyParcels() {
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const loadParcels = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await apiRequest("/parcels/my");
      setParcels(res.data || []);
    } catch (err) {
      setError(err.message || "Failed to load parcels");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadParcels();
  }, [loadParcels]);

  const handleCancel = async (parcelId) => {
    setError("");
    setActionMessage("");
    try {
      const res = await apiRequest(`/parcels/${parcelId}/cancel`, {
        method: "PATCH",
      });
      setParcels((prev) =>
        prev.map((item) => (item._id === parcelId ? res.data : item))
      );
      setActionMessage(`Parcel ${res.data.trackingId} cancelled.`);
    } catch (err) {
      setError(err.message || "Could not cancel parcel");
    }
  };

  return (
    <section>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">
            Track your shipments and cancel bookings that have not yet dispatched.
          </p>
        </div>
        <div className="badge-group">
          <button
            type="button"
            className="btn btn-outline"
            onClick={loadParcels}
            disabled={loading}
          >
            {loading ? "Refreshing..." : "Refresh"}
          </button>
          <Link to="/book" className="btn btn-primary">
            Book New Parcel
          </Link>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}
      {actionMessage && (
        <div className="alert alert-success" role="status">
          {actionMessage}
        </div>
      )}

      {loading ? (
        <div className="state-box">Loading your parcels...</div>
      ) : parcels.length === 0 ? (
        <div className="state-box">
          <p>You have not booked any parcels yet.</p>
          <Link to="/book" className="btn btn-primary" style={{ marginTop: "0.75rem" }}>
            Book Your First Parcel
          </Link>
        </div>
      ) : (
        <div className="parcel-grid">
          {parcels.map((parcel) => (
            <div key={parcel._id} className="parcel-wrapper">
              <ParcelCard
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={() => handleCancel(parcel._id)}
              />
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
