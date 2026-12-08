const mongoose = require("mongoose");

const VALID_SERVICE_TYPES = ["standard", "express"];

const validateParcel = (req, res, next) => {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body || {};

  if (!originHubId || !destinationCity || weightKg === undefined || !serviceType) {
    return res.status(400).json({
      success: false,
      message:
        "originHubId, destinationCity, weightKg, and serviceType are required",
    });
  }

  if (!mongoose.Types.ObjectId.isValid(originHubId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid originHubId",
    });
  }

  if (typeof destinationCity !== "string" || !destinationCity.trim()) {
    return res.status(400).json({
      success: false,
      message: "destinationCity must be a non-empty string",
    });
  }

  const parsedWeight =
    typeof weightKg === "number"
      ? weightKg
      : typeof weightKg === "string" && weightKg.trim() !== ""
      ? Number(weightKg)
      : NaN;

  if (!Number.isFinite(parsedWeight) || parsedWeight <= 0) {
    return res.status(400).json({
      success: false,
      message: "weightKg must be a finite number greater than 0",
    });
  }

  if (!VALID_SERVICE_TYPES.includes(serviceType)) {
    return res.status(400).json({
      success: false,
      message: "serviceType must be either 'standard' or 'express'",
    });
  }

  req.body.destinationCity = destinationCity.trim();
  req.body.weightKg = parsedWeight;

  return next();
};

module.exports = validateParcel;
