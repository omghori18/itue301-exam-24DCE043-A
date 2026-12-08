const http = require("node:http");
const { performance } = require("node:perf_hooks");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

process.env.MONGO_URI = "mongodb://127.0.0.1:27017/swiftparcel_test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "benchmark_jwt_secret";

const connectDB = require("../config/db");
const app = require("../app");
const Hub = require("../models/Hub");
const Customer = require("../models/Customer");
const { cache, HUBS_CACHE_KEY } = require("../config/cache");

const runBenchmark = async () => {
  await connectDB();

  if (mongoose.connection.name !== "swiftparcel_test") {
    throw new Error(`Refusing to benchmark on ${mongoose.connection.name}`);
  }

  await mongoose.connection.dropDatabase();
  cache.flushAll();

  const hubs = await Hub.create([
    { name: "Mumbai Central Hub", city: "Mumbai", pincode: "400001", isOperational: true },
    { name: "Bengaluru Tech Park Hub", city: "Bengaluru", pincode: "560001", isOperational: true },
    { name: "Delhi NCR Logistics Hub", city: "New Delhi", pincode: "110001", isOperational: true },
    { name: "Chennai Port Hub", city: "Chennai", pincode: "600001", isOperational: false },
  ]);

  const agent = await Customer.create({
    name: "Benchmark Agent",
    email: "bench.agent@swiftparcel.test",
    password: "BenchPassword123!",
    phone: "9876543210",
    role: "agent",
  });

  const agentToken = jwt.sign(
    { id: agent._id.toString(), role: agent.role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );

  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;
  const targetHubId = hubs[0]._id.toString();

  const missTimes = [];
  const hitTimes = [];

  try {
    // Warm up connection pool without affecting measured rounds
    await fetch(`${baseUrl}/health`);

    for (let i = 1; i <= 3; i += 1) {
      // Force cache invalidation by toggling one hub twice (restores original state)
      await fetch(`${baseUrl}/hubs/${targetHubId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${agentToken}` },
      });
      await fetch(`${baseUrl}/hubs/${targetHubId}`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${agentToken}` },
      });

      const tMissStart = performance.now();
      const missRes = await fetch(`${baseUrl}/hubs`);
      await missRes.json();
      const missMs = performance.now() - tMissStart;
      const missHeader = missRes.headers.get("x-cache");
      if (missHeader !== "MISS") {
        throw new Error(`Expected X-Cache: MISS on round ${i}, got ${missHeader}`);
      }
      missTimes.push(missMs);

      const tHitStart = performance.now();
      const hitRes = await fetch(`${baseUrl}/hubs`);
      await hitRes.json();
      const hitMs = performance.now() - tHitStart;
      const hitHeader = hitRes.headers.get("x-cache");
      if (hitHeader !== "HIT") {
        throw new Error(`Expected X-Cache: HIT on round ${i}, got ${hitHeader}`);
      }
      hitTimes.push(hitMs);
    }

    const avgMiss = missTimes.reduce((a, b) => a + b, 0) / missTimes.length;
    const avgHit = hitTimes.reduce((a, b) => a + b, 0) / hitTimes.length;

    console.log("\n=== SwiftParcel Hubs Cache Benchmark (3 MISS / 3 HIT) ===");
    missTimes.forEach((ms, idx) =>
      console.log(`MISS #${idx + 1}: ${ms.toFixed(3)} ms`)
    );
    console.log(`Average MISS: ${avgMiss.toFixed(3)} ms`);
    hitTimes.forEach((ms, idx) =>
      console.log(`HIT  #${idx + 1}: ${ms.toFixed(3)} ms`)
    );
    console.log(`Average HIT : ${avgHit.toFixed(3)} ms`);
    console.log(
      `Speedup     : ${(avgMiss / avgHit).toFixed(2)}x (${(avgMiss - avgHit).toFixed(3)} ms saved)`
    );
  } finally {
    cache.del(HUBS_CACHE_KEY);
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
    await new Promise((resolve) => server.close(resolve));
  }
};

runBenchmark().catch((err) => {
  console.error("Benchmark failed:", err.message);
  process.exit(1);
});
