const NodeCache = require("node-cache");

const HUBS_CACHE_KEY = "hubs";
const HUBS_CACHE_TTL_SECONDS = 60;

const cache = new NodeCache({
  stdTTL: HUBS_CACHE_TTL_SECONDS,
  checkperiod: 120,
});

module.exports = {
  cache,
  HUBS_CACHE_KEY,
  HUBS_CACHE_TTL_SECONDS,
};
