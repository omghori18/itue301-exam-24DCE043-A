const path = require("path");
const fs = require("fs");
const dotenv = require("dotenv");

/**
 * Load environment variables from backend/.env, root .env, or default dotenv.
 */
const loadEnv = () => {
  const backendEnvPath = path.resolve(__dirname, "../.env");
  const rootEnvPath = path.resolve(__dirname, "../../.env");

  if (fs.existsSync(backendEnvPath)) {
    dotenv.config({ path: backendEnvPath });
  } else if (fs.existsSync(rootEnvPath)) {
    dotenv.config({ path: rootEnvPath });
  } else {
    dotenv.config();
  }
};

module.exports = loadEnv;
