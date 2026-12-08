const mongoose = require("mongoose");

const parcelSchema = new mongoose.Schema(
  {
    trackingId: {
      type: String,
      required: [true, "Tracking ID is required"],
      unique: true,
      trim: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: [true, "Customer ID is required"],
    },
    originHubId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hub",
      required: [true, "Origin hub ID is required"],
    },
    destinationCity: {
      type: String,
      required: [true, "Destination city is required"],
      trim: true,
    },
    weightKg: {
      type: Number,
      required: [true, "Weight in kg is required"],
      validate: {
        validator: (value) =>
          typeof value === "number" && Number.isFinite(value) && value > 0,
        message: "Weight must be a finite number greater than 0",
      },
    },
    serviceType: {
      type: String,
      enum: ["standard", "express"],
      required: [true, "Service type is required"],
    },
    charge: {
      type: Number,
      required: [true, "Charge is required"],
      min: [0, "Charge cannot be negative"],
    },
    status: {
      type: String,
      enum: ["booked", "in-transit", "out-for-delivery", "delivered", "cancelled"],
      required: [true, "Status is required"],
      default: "booked",
    },
  },
  {
    timestamps: true,
  }
);

parcelSchema.index({ customerId: 1, createdAt: -1 });

module.exports = mongoose.model("Parcel", parcelSchema);
