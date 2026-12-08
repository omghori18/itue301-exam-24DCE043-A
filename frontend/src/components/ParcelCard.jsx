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

const PROGRESS_STEPS = [
  { key: "booked", label: "Booked" },
  { key: "in-transit", label: "In Transit" },
  { key: "out-for-delivery", label: "Out" },
  { key: "delivered", label: "Delivered" },
];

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
  const isCancelled = status === "cancelled";
  const activeStepIndex = PROGRESS_STEPS.findIndex((step) => step.key === status);

  return (
    <article
      className={`parcel-ticket ${isCancelled ? "parcel-ticket-cancelled" : ""}`}
    >
      <div className="ticket-header">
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

      <div className="ticket-divider" aria-hidden="true" />

      <div className="ticket-body">
        <div className="parcel-meta">
          <div className="meta-item">
            <svg
              className="meta-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 21s-6-5.33-6-10a6 6 0 1 1 12 0c0 4.67-6 10-6 10z" />
              <circle cx="12" cy="11" r="2.2" />
            </svg>
            <div>
              <span className="meta-label">Destination</span>
              <span className="meta-value destination-city">{destinationCity}</span>
            </div>
          </div>

          <div className="meta-item">
            <svg
              className="meta-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M6 7h12l2 13H4L6 7z" />
              <path d="M9 7a3 3 0 0 1 6 0" />
            </svg>
            <div>
              <span className="meta-label">Weight</span>
              <span className="meta-value">{weightKg} kg</span>
            </div>
          </div>

          <div className="meta-item">
            <svg
              className="meta-icon"
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
            </svg>
            <div>
              <span className="meta-label">Service</span>
              <span className="meta-value">
                {serviceType === "express" ? "Express" : "Standard"}
              </span>
            </div>
          </div>
        </div>

        {isCancelled ? (
          <div className="cancelled-banner">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M15 9l-6 6M9 9l6 6" />
            </svg>
            <span>Shipment cancelled — dispatch halted</span>
          </div>
        ) : (
          <div className="tracker" aria-label="Parcel progress">
            {PROGRESS_STEPS.map((step, index) => {
              const isCompleted = activeStepIndex > index;
              const isCurrent = activeStepIndex === index;
              const stepClass = isCompleted
                ? "completed"
                : isCurrent
                ? "current"
                : "";

              return (
                <div key={step.key} className={`tracker-step ${stepClass}`}>
                  <span className="tracker-dot" aria-hidden="true">
                    {isCompleted ? (
                      <svg
                        width="11"
                        height="11"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    ) : isCurrent ? (
                      <svg
                        width="8"
                        height="8"
                        viewBox="0 0 8 8"
                        fill="currentColor"
                      >
                        <circle cx="4" cy="4" r="3" />
                      </svg>
                    ) : null}
                  </span>
                  <span className="tracker-label">{step.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="ticket-footer">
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
