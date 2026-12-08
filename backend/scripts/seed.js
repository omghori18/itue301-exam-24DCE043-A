const mongoose = require("mongoose");
const loadEnv = require("../utils/loadEnv");
const connectDB = require("../config/db");
const Hub = require("../models/Hub");

loadEnv();

const INITIAL_HUBS = [
  {
    name: "Mumbai Central Hub",
    city: "Mumbai",
    pincode: "400001",
    isOperational: true,
  },
  {
    name: "Bengaluru Tech Park Hub",
    city: "Bengaluru",
    pincode: "560001",
    isOperational: true,
  },
  {
    name: "Delhi NCR Logistics Hub",
    city: "New Delhi",
    pincode: "110001",
    isOperational: true,
  },
  {
    name: "Chennai Port Hub",
    city: "Chennai",
    pincode: "600001",
    isOperational: false,
  },
];

const seedHubs = async () => {
  await connectDB();

  let inserted = 0;
  let existing = 0;

  for (const hub of INITIAL_HUBS) {
    const result = await Hub.updateOne(
      { name: hub.name, city: hub.city },
      { $setOnInsert: hub },
      { upsert: true }
    );
    if (result.upsertedCount > 0) {
      inserted += 1;
    } else {
      existing += 1;
    }
  }

  const total = await Hub.countDocuments();
  console.log(
    `Hub seed complete: ${inserted} inserted, ${existing} already present, ${total} total hubs.`
  );
};

seedHubs()
  .catch((error) => {
    console.error("Seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
  });
