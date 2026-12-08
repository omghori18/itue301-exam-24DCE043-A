const STATUS_CLASS_MAP = {
  booked: "status-booked",
  "in-transit": "status-in-transit",
  "out-for-delivery": "status-out-for-delivery",
  delivered: "status-delivered",
  cancelled: "status-cancelled",
};

const STATUS_LABEL_MAP = {
  booked: "Booked",
  "in-transit": "In Transit",
  "out-for-delivery": "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
}) {
  const statusClass = STATUS_CLASS_MAP[status] || "status-booked";
  const statusLabel = STATUS_LABEL_MAP[status] || status;
  const canCancel = status === "booked" && typeof onCancel === "function";

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="meta-label">Tracking ID</span>
          <div className="tracking-code">{trackingId}</div>
        </div>
        <div className="badge-group">
          {serviceType === "express" && (
            <span className="badge badge-express">EXPRESS</span>
          )}
          <span className={`badge ${statusClass}`}>{statusLabel}</span>
        </div>
      </div>

      <div className="parcel-meta">
        <div>
          <span className="meta-label">Destination</span>
          <span className="meta-value">{destinationCity}</span>
        </div>
        <div>
          <span className="meta-label">Weight</span>
          <span className="meta-value">{weightKg} kg</span>
        </div>
        <div>
          <span className="meta-label">Service</span>
          <span className="meta-value">
            {serviceType === "express" ? "Express" : "Standard"}
          </span>
        </div>
      </div>

      <div className="parcel-card-footer">
        <div>
          <span className="meta-label">Charge</span>
          <span className="parcel-charge">₹{charge}</span>
        </div>
        {canCancel && (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </article>
  );
}
