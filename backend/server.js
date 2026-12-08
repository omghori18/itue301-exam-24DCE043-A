const loadEnv = require("./utils/loadEnv");
const connectDB = require("./config/db");
const app = require("./app");
const {
  registerParcelNotificationListener,
} = require("./listeners/parcelNotificationListener");

loadEnv();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    registerParcelNotificationListener();
    await connectDB();
    app.listen(PORT, (err) => {
      if (err) {
        console.error(`Failed to start server on port ${PORT}:`, err.message);
        process.exit(1);
      }
      console.log(`SwiftParcel API server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start SwiftParcel API:", error.message);
    process.exit(1);
  }
};

startServer();
