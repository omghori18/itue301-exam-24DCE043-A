/**
 * Calculate parcel shipping charge in INR.
 * Standard: Math.round(50 + 20 * weightKg)
 * Express:  Math.round((50 + 20 * weightKg) * 1.5)
 *
 * @param {number} weightKg
 * @param {"standard"|"express"} serviceType
 * @returns {number}
 */
const calculateCharge = (weightKg, serviceType) => {
  const baseCharge = 50 + 20 * weightKg;
  if (serviceType === "express") {
    return Math.round(baseCharge * 1.5);
  }
  return Math.round(baseCharge);
};

module.exports = calculateCharge;
