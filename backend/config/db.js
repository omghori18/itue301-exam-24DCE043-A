const mongoose = require("mongoose");

const sanitizeErrorMessage = (message = "") =>
  message.replace(/\/\/([^:@\s]+):([^@\s]+)@/g, "//***:***@");

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    const err = new Error("MONGO_URI is not defined in environment variables.");
    console.error("MongoDB connection error:", err.message);
    throw err;
  }

  try {
    const conn = await mongoose.connect(mongoUri);
    console.log(
      `MongoDB connected successfully: ${conn.connection.host}/${conn.connection.name}`
    );
    return conn;
  } catch (error) {
    const safeMessage = sanitizeErrorMessage(error.message);
    console.error("MongoDB connection error:", safeMessage);
    throw new Error(safeMessage);
  }
};

module.exports = connectDB;
