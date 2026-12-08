const mongoose = require("mongoose");
const Hub = require("../models/Hub");
const { cache, HUBS_CACHE_KEY } = require("../config/cache");

const getHubs = async (req, res) => {
  const cachedHubs = cache.get(HUBS_CACHE_KEY);
  if (cachedHubs !== undefined) {
    res.set("X-Cache", "HIT");
    return res.status(200).json({
      success: true,
      data: cachedHubs,
    });
  }

  const hubs = await Hub.find().sort({ name: 1 }).lean();
  cache.set(HUBS_CACHE_KEY, hubs);
  res.set("X-Cache", "MISS");

  return res.status(200).json({
    success: true,
    data: hubs,
  });
};

const toggleHubOperational = async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid hub id",
    });
  }

  const hub = await Hub.findById(id);
  if (!hub) {
    return res.status(404).json({
      success: false,
      message: "Hub not found",
    });
  }

  hub.isOperational = !hub.isOperational;
  await hub.save();
  cache.del(HUBS_CACHE_KEY);

  return res.status(200).json({
    success: true,
    data: hub,
  });
};

module.exports = {
  getHubs,
  toggleHubOperational,
};
