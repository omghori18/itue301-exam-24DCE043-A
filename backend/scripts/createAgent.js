const mongoose = require("mongoose");
const loadEnv = require("../utils/loadEnv");
const connectDB = require("../config/db");
const Customer = require("../models/Customer");

loadEnv();

const REQUIRED_VARS = [
  "AGENT_NAME",
  "AGENT_EMAIL",
  "AGENT_PASSWORD",
  "AGENT_PHONE",
];

const createAgent = async () => {
  const missing = REQUIRED_VARS.filter(
    (key) => !process.env[key] || !process.env[key].trim()
  );

  if (missing.length > 0) {
    console.error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
    process.exit(1);
  }

  const name = process.env.AGENT_NAME.trim();
  const email = process.env.AGENT_EMAIL.trim().toLowerCase();
  const password = process.env.AGENT_PASSWORD;
  const phone = process.env.AGENT_PHONE.trim();

  await connectDB();

  const existing = await Customer.findOne({ email });
  if (existing) {
    console.log(
      `Account already exists for ${email} (role: ${existing.role}). No changes made.`
    );
    return;
  }

  const agent = await Customer.create({
    name,
    email,
    password,
    phone,
    role: "agent",
  });

  console.log(`Agent created successfully: ${agent.email} (id: ${agent._id})`);
};

createAgent()
  .catch((error) => {
    console.error("Create agent failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
