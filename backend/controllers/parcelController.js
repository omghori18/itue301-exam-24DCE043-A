const crypto = require("node:crypto");
const mongoose = require("mongoose");
const Parcel = require("../models/Parcel");
const Hub = require("../models/Hub");
const Customer = require("../models/Customer");
const calculateCharge = require("../utils/calculateCharge");
const parcelEventEmitter = require("../events/ParcelEventEmitter");

const NEXT_STATUS = {
  booked: "in-transit",
  "in-transit": "out-for-delivery",
  "out-for-delivery": "delivered",
};

const generateTrackingId = () =>
  `SP-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;

const createParcel = async (req, res) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const customerId = req.user.id;

  const [hub, customer] = await Promise.all([
    Hub.findById(originHubId).lean(),
    Customer.findById(customerId).select("email").lean(),
  ]);

  if (!hub) {
    return res.status(404).json({
      success: false,
      message: "Origin hub not found",
    });
  }

  if (!hub.isOperational) {
    return res.status(400).json({
      success: false,
      message: "Origin hub is currently non-operational",
    });
  }

  if (!customer) {
    return res.status(401).json({
      success: false,
      message: "Authenticated customer record not found",
    });
  }

  const charge = calculateCharge(weightKg, serviceType);

  let parcel;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      parcel = await Parcel.create({
        trackingId: generateTrackingId(),
        customerId,
        originHubId,
        destinationCity,
        weightKg,
        serviceType,
        charge,
        status: "booked",
      });
      break;
    } catch (error) {
      if (error.code === 11000 && attempt < 2) {
        continue;
      }
      throw error;
    }
  }

  parcelEventEmitter.emit("parcel-booked", {
    trackingId: parcel.trackingId,
    destinationCity: parcel.destinationCity,
    email: customer.email,
  });

  return res.status(201).json({
    success: true,
    data: parcel,
  });
};

const getMyParcels = async (req, res) => {
  const parcels = await Parcel.find({ customerId: req.user.id })
    .sort({ createdAt: -1 })
    .populate("originHubId", "name city")
    .lean();

  return res.status(200).json({
    success: true,
    data: parcels,
  });
};

const getAllParcels = async (req, res) => {
  const parcels = await Parcel.find()
    .sort({ createdAt: -1 })
    .populate("originHubId", "name city")
    .populate("customerId", "name email phone")
    .lean();

  return res.status(200).json({
    success: true,
    data: parcels,
  });
};

const cancelParcel = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid parcel id",
    });
  }

  const existing = await Parcel.findById(id).select("customerId status").lean();
  if (!existing) {
    return res.status(404).json({
      success: false,
      message: "Parcel not found",
    });
  }

  if (existing.customerId.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: "Forbidden: you can only cancel your own parcels",
    });
  }

  if (existing.status !== "booked") {
    return res.status(400).json({
      success: false,
      message: "Only parcels with status 'booked' can be cancelled",
    });
  }

  const updated = await Parcel.findOneAndUpdate(
    { _id: id, customerId: req.user.id, status: "booked" },
    { $set: { status: "cancelled" } },
    { returnDocument: "after" }
  ).populate("originHubId", "name city");

  if (!updated) {
    return res.status(400).json({
      success: false,
      message: "Parcel can no longer be cancelled",
    });
  }

  return res.status(200).json({
    success: true,
    data: updated,
  });
};

const updateParcelStatus = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid parcel id",
    });
  }

  if (!status || typeof status !== "string") {
    return res.status(400).json({
      success: false,
      message: "status is required",
    });
  }

  const existing = await Parcel.findById(id).select("status").lean();
  if (!existing) {
    return res.status(404).json({
      success: false,
      message: "Parcel not found",
    });
  }

  const expectedNextStatus = NEXT_STATUS[existing.status];
  if (!expectedNextStatus || status !== expectedNextStatus) {
    return res.status(400).json({
      success: false,
      message: `Invalid status transition from '${existing.status}' to '${status}'`,
    });
  }

  const updated = await Parcel.findOneAndUpdate(
    { _id: id, status: existing.status },
    { $set: { status: expectedNextStatus } },
    { returnDocument: "after" }
  )
    .populate("originHubId", "name city")
    .populate("customerId", "name email phone");

  if (!updated) {
    return res.status(400).json({
      success: false,
      message: "Parcel status changed concurrently; transition rejected",
    });
  }

  return res.status(200).json({
    success: true,
    data: updated,
  });
};

module.exports = {
  createParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateParcelStatus,
};
