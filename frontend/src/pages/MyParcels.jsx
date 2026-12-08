import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "../services/api";
import ParcelCard from "../components/ParcelCard";

const STATUS_FILTERS = [
  { value: "all", label: "All" },
  { value: "booked", label: "booked" },
  { value: "in-transit", label: "in-transit" },
  { value: "out-for-delivery", label: "out-for-delivery" },
  { value: "delivered", label: "delivered" },
  { value: "cancelled", label: "cancelled" },
];

export default function MyParcels() {
  const [parcels, setParcels] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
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

  const filteredParcels =
    statusFilter === "all"
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section>
      <div className="page-header">
        <div>
          <div className="header-eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            <span>Customer Shipments</span>
          </div>
          <h1 className="page-title">My Parcels</h1>
          <p className="page-subtitle">
            Track your shipments and cancel bookings that have not yet dispatched.
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-outline"
            onClick={loadParcels}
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
            <span>{loading ? "Refreshing..." : "Refresh"}</span>
          </button>
          <Link to="/book" className="btn btn-primary">
            Book New Parcel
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
      {actionMessage && (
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
          <span>{actionMessage}</span>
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
          <p>Loading your parcels...</p>
          <span className="state-hint">
            Fetching your latest shipment records from SwiftParcel.
          </span>
        </div>
      ) : parcels.length === 0 ? (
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
          <p>You have not booked any parcels yet.</p>
          <span className="state-hint">
            Create your first courier booking to receive a tracking ID and follow delivery milestones.
          </span>
          <Link to="/book" className="btn btn-primary empty-cta">
            Book Your First Parcel
          </Link>
        </div>
      ) : (
        <>
          <div className="filter-bar">
            <div className="filter-pills" role="group" aria-label="Filter parcels by status">
              {STATUS_FILTERS.map((filterOption) => (
                <button
                  key={filterOption.value}
                  type="button"
                  className={`filter-pill ${
                    statusFilter === filterOption.value ? "active" : ""
                  }`}
                  onClick={() => setStatusFilter(filterOption.value)}
                >
                  {filterOption.label}
                </button>
              ))}
            </div>
            <span className="filter-count">
              Showing {filteredParcels.length} of {parcels.length}
            </span>
          </div>

          {filteredParcels.length === 0 ? (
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
                  <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                </svg>
              </span>
              <p>No parcels match status &ldquo;{statusFilter}&rdquo;.</p>
              <span className="state-hint">
                Select another status filter or reset to view all booked shipments.
              </span>
              <button
                type="button"
                className="btn btn-outline empty-cta"
                onClick={() => setStatusFilter("all")}
              >
                Show All Parcels
              </button>
            </div>
          ) : (
            <div className="parcel-grid">
              {filteredParcels.map((parcel) => (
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
        </>
      )}
    </section>
  );
}
