const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");

process.env.MONGO_URI = "mongodb://127.0.0.1:27017/swiftparcel_test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_jwt_secret_swiftparcel";

const connectDB = require("../config/db");
const app = require("../app");
const Customer = require("../models/Customer");
const Hub = require("../models/Hub");
const Parcel = require("../models/Parcel");
const { cache, HUBS_CACHE_KEY } = require("../config/cache");
const parcelEventEmitter = require("../events/ParcelEventEmitter");
const {
  registerParcelNotificationListener,
} = require("../listeners/parcelNotificationListener");
const calculateCharge = require("../utils/calculateCharge");

let server;
let baseUrl;

const apiRequest = async (path, options = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const body = await response.json();
  return { status: response.status, headers: response.headers, body };
};

describe("SwiftParcel Backend API Integration Tests", () => {
  let operationalHub;
  let nonOperationalHub;
  let customerToken;
  let otherCustomerToken;
  let agentToken;
  let adminToken;
  let customerUser;

  before(async () => {
    registerParcelNotificationListener();
    await connectDB();

    if (mongoose.connection.name !== "swiftparcel_test") {
      throw new Error(
        `Refusing to clear unexpected database: ${mongoose.connection.name}`
      );
    }

    await mongoose.connection.dropDatabase();
    cache.flushAll();

    [operationalHub, nonOperationalHub] = await Hub.create([
      {
        name: "Test Mumbai Hub",
        city: "Mumbai",
        pincode: "400001",
        isOperational: true,
      },
      {
        name: "Test Chennai Hub",
        city: "Chennai",
        pincode: "600001",
        isOperational: false,
      },
    ]);

    const agent = await Customer.create({
      name: "Test Agent",
      email: "agent@swiftparcel.test",
      password: "AgentPassword123!",
      phone: "9876543210",
      role: "agent",
    });

    const admin = await Customer.create({
      name: "Test Admin",
      email: "admin@swiftparcel.test",
      password: "AdminPassword123!",
      phone: "9876543211",
      role: "admin",
    });

    agentToken = jwt.sign(
      { id: agent._id.toString(), role: agent.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    adminToken = jwt.sign(
      { id: admin._id.toString(), role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}/api/v1`;
  });

  after(async () => {
    if (mongoose.connection.readyState === 1) {
      if (mongoose.connection.name === "swiftparcel_test") {
        await mongoose.connection.dropDatabase();
      }
      await mongoose.connection.close();
    }
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("calculates standard and express charges accurately", () => {
    assert.equal(calculateCharge(2, "standard"), 90);
    assert.equal(calculateCharge(2, "express"), 135);
  });

  it("GET /health returns 200 and status message", async () => {
    const res = await apiRequest("/health");
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.message, "SwiftParcel API is running");
  });

  it("POST /auth/register enforces customer role despite role escalation attempt and rejects duplicates", async () => {
    const res = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Aarav Mehta",
        email: "Aarav@SwiftParcel.test ",
        password: "Password123!",
        phone: "9123456780",
        role: "agent",
      }),
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.user.role, "customer");
    assert.equal(res.body.data.user.email, "aarav@swiftparcel.test");
    assert.equal("password" in res.body.data.user, false);
    customerUser = res.body.data.user;

    const dup = await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Aarav Duplicate",
        email: "aarav@swiftparcel.test",
        password: "Password123!",
        phone: "9123456780",
      }),
    });
    assert.equal(dup.status, 409);
    assert.equal(dup.body.success, false);

    await apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: "Priya Nair",
        email: "priya@swiftparcel.test",
        password: "Password123!",
        phone: "9123456789",
      }),
    });
  });

  it("POST /auth/login returns 1h JWT and safe user info, and rejects bad credentials", async () => {
    const bad = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "aarav@swiftparcel.test",
        password: "WrongPassword",
      }),
    });
    assert.equal(bad.status, 401);
    assert.equal(bad.body.success, false);

    const loginRes = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "aarav@swiftparcel.test",
        password: "Password123!",
      }),
    });
    assert.equal(loginRes.status, 200);
    assert.equal(loginRes.body.success, true);
    assert.ok(loginRes.body.data.token);
    assert.equal("password" in loginRes.body.data.user, false);

    const decoded = jwt.verify(
      loginRes.body.data.token,
      process.env.JWT_SECRET
    );
    assert.equal(decoded.role, "customer");
    assert.equal(decoded.exp - decoded.iat, 3600);
    customerToken = loginRes.body.data.token;

    const otherLogin = await apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: "priya@swiftparcel.test",
        password: "Password123!",
      }),
    });
    otherCustomerToken = otherLogin.body.data.token;
  });

  it("rejects missing, invalid, and expired tokens with 401", async () => {
    const missing = await apiRequest("/parcels/my");
    assert.equal(missing.status, 401);

    const invalid = await apiRequest("/parcels/my", {
      headers: { Authorization: "Bearer invalid.jwt.token" },
    });
    assert.equal(invalid.status, 401);

    const expiredToken = jwt.sign(
      { id: customerUser.id, role: "customer" },
      process.env.JWT_SECRET,
      { expiresIn: -10 }
    );
    const expired = await apiRequest("/parcels/my", {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expired.status, 401);
  });

  it("enforces role-based authorization across customer, agent, and admin", async () => {
    const custToggle = await apiRequest(`/hubs/${operationalHub._id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(custToggle.status, 403);

    const custListAll = await apiRequest("/parcels", {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(custListAll.status, 403);

    const agentBook = await apiRequest("/parcels", {
      method: "POST",
      headers: { Authorization: `Bearer ${agentToken}` },
      body: JSON.stringify({
        originHubId: operationalHub._id,
        destinationCity: "Pune",
        weightKg: 2,
        serviceType: "standard",
      }),
    });
    assert.equal(agentBook.status, 403);

    const adminListAll = await apiRequest("/parcels", {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.equal(adminListAll.status, 403);
  });

  it("GET /hubs caches results (MISS -> HIT -> MISS after PATCH) and exposes X-Cache", async () => {
    cache.del(HUBS_CACHE_KEY);

    const miss1 = await apiRequest("/hubs", {
      headers: { Origin: "http://localhost:5173" },
    });
    assert.equal(miss1.status, 200);
    assert.equal(miss1.headers.get("x-cache"), "MISS");
    assert.match(
      miss1.headers.get("access-control-expose-headers") || "",
      /X-Cache/i
    );
    assert.equal(miss1.body.data.length, 2);

    const hit1 = await apiRequest("/hubs");
    assert.equal(hit1.status, 200);
    assert.equal(hit1.headers.get("x-cache"), "HIT");

    const toggle = await apiRequest(`/hubs/${nonOperationalHub._id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    assert.equal(toggle.status, 200);
    assert.equal(toggle.body.data.isOperational, true);

    const miss2 = await apiRequest("/hubs");
    assert.equal(miss2.status, 200);
    assert.equal(miss2.headers.get("x-cache"), "MISS");

    // Restore nonOperationalHub back to false for booking validation tests
    await apiRequest(`/hubs/${nonOperationalHub._id}`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${agentToken}` },
    });

    const missingHub = await apiRequest(
      `/hubs/${new mongoose.Types.ObjectId()}`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${agentToken}` },
      }
    );
    assert.equal(missingHub.status, 404);
  });

  it("validates parcel booking inputs, hub availability, server-side charge, and non-blocking event emission", async () => {
    const nonOpRes = await apiRequest("/parcels", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        originHubId: nonOperationalHub._id,
        destinationCity: "Jaipur",
        weightKg: 2,
        serviceType: "standard",
      }),
    });
    assert.equal(nonOpRes.status, 400);

    const missingHubRes = await apiRequest("/parcels", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        originHubId: new mongoose.Types.ObjectId(),
        destinationCity: "Jaipur",
        weightKg: 2,
        serviceType: "standard",
      }),
    });
    assert.equal(missingHubRes.status, 404);

    const badWeightRes = await apiRequest("/parcels", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        originHubId: operationalHub._id,
        destinationCity: "Jaipur",
        weightKg: 0,
        serviceType: "standard",
      }),
    });
    assert.equal(badWeightRes.status, 400);

    const badServiceRes = await apiRequest("/parcels", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        originHubId: operationalHub._id,
        destinationCity: "Jaipur",
        weightKg: 2,
        serviceType: "overnight",
      }),
    });
    assert.equal(badServiceRes.status, 400);

    let capturedEvent = null;
    const eventPromise = new Promise((resolve) => {
      parcelEventEmitter.once("parcel-booked", (payload) => {
        capturedEvent = payload;
        resolve(payload);
      });
    });

    const startMs = Date.now();
    const bookStandard = await apiRequest("/parcels", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        originHubId: operationalHub._id,
        destinationCity: "Pune",
        weightKg: 2,
        serviceType: "standard",
        charge: 1,
      }),
    });
    const responseElapsedMs = Date.now() - startMs;

    assert.equal(bookStandard.status, 201);
    assert.equal(bookStandard.body.data.charge, 90);
    assert.equal(bookStandard.body.data.status, "booked");
    assert.match(bookStandard.body.data.trackingId, /^SP-[0-9A-F]{8}$/);
    assert.ok(
      responseElapsedMs < 1500,
      `Expected booking response before 2s SMS delay, got ${responseElapsedMs}ms`
    );

    await eventPromise;
    assert.deepEqual(capturedEvent, {
      trackingId: bookStandard.body.data.trackingId,
      destinationCity: "Pune",
      email: "aarav@swiftparcel.test",
    });

    const bookExpress = await apiRequest("/parcels", {
      method: "POST",
      headers: { Authorization: `Bearer ${customerToken}` },
      body: JSON.stringify({
        originHubId: operationalHub._id,
        destinationCity: "Hyderabad",
        weightKg: 2,
        serviceType: "express",
        charge: 99999,
      }),
    });
    assert.equal(bookExpress.status, 201);
    assert.equal(bookExpress.body.data.charge, 135);
  });

  it("enforces ownership, newest-first populated listing, and atomic cancellation", async () => {
    const myRes = await apiRequest("/parcels/my", {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(myRes.status, 200);
    assert.equal(myRes.body.data.length, 2);
    assert.equal(myRes.body.data[0].destinationCity, "Hyderabad");
    assert.equal(myRes.body.data[0].originHubId.name, "Test Mumbai Hub");
    assert.equal(myRes.body.data[0].originHubId.city, "Mumbai");

    const otherMyRes = await apiRequest("/parcels/my", {
      headers: { Authorization: `Bearer ${otherCustomerToken}` },
    });
    assert.equal(otherMyRes.status, 200);
    assert.equal(otherMyRes.body.data.length, 0);

    const parcelToCancel = myRes.body.data[0]._id;

    const forbiddenCancel = await apiRequest(
      `/parcels/${parcelToCancel}/cancel`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${otherCustomerToken}` },
      }
    );
    assert.equal(forbiddenCancel.status, 403);

    const [c1, c2] = await Promise.all([
      apiRequest(`/parcels/${parcelToCancel}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${customerToken}` },
      }),
      apiRequest(`/parcels/${parcelToCancel}/cancel`, {
        method: "PATCH",
        headers: { Authorization: `Bearer ${customerToken}` },
      }),
    ]);

    const statuses = [c1.status, c2.status].sort();
    assert.deepEqual(statuses, [200, 400]);

    const afterCancelTransition = await apiRequest(
      `/parcels/${parcelToCancel}/status`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${agentToken}` },
        body: JSON.stringify({ status: "in-transit" }),
      }
    );
    assert.equal(afterCancelTransition.status, 400);
  });

  it("enforces strict sequential status transitions and rejects skips, backwards, and malformed JSON", async () => {
    const allRes = await apiRequest("/parcels", {
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    assert.equal(allRes.status, 200);
    const bookedParcel = allRes.body.data.find((p) => p.status === "booked");
    assert.ok(bookedParcel);

    const skipToOut = await apiRequest(`/parcels/${bookedParcel._id}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${agentToken}` },
      body: JSON.stringify({ status: "out-for-delivery" }),
    });
    assert.equal(skipToOut.status, 400);

    const skipToDelivered = await apiRequest(
      `/parcels/${bookedParcel._id}/status`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${agentToken}` },
        body: JSON.stringify({ status: "delivered" }),
      }
    );
    assert.equal(skipToDelivered.status, 400);

    const step1 = await apiRequest(`/parcels/${bookedParcel._id}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${agentToken}` },
      body: JSON.stringify({ status: "in-transit" }),
    });
    assert.equal(step1.status, 200);
    assert.equal(step1.body.data.status, "in-transit");

    const cancelAfterTransit = await apiRequest(
      `/parcels/${bookedParcel._id}/cancel`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${customerToken}` },
      }
    );
    assert.equal(cancelAfterTransit.status, 400);

    const backToBooked = await apiRequest(
      `/parcels/${bookedParcel._id}/status`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${agentToken}` },
        body: JSON.stringify({ status: "booked" }),
      }
    );
    assert.equal(backToBooked.status, 400);

    const step2 = await apiRequest(`/parcels/${bookedParcel._id}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${agentToken}` },
      body: JSON.stringify({ status: "out-for-delivery" }),
    });
    assert.equal(step2.status, 200);
    assert.equal(step2.body.data.status, "out-for-delivery");

    const backToTransit = await apiRequest(
      `/parcels/${bookedParcel._id}/status`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${agentToken}` },
        body: JSON.stringify({ status: "in-transit" }),
      }
    );
    assert.equal(backToTransit.status, 400);

    const step3 = await apiRequest(`/parcels/${bookedParcel._id}/status`, {
      method: "PATCH",
      headers: { Authorization: `Bearer ${agentToken}` },
      body: JSON.stringify({ status: "delivered" }),
    });
    assert.equal(step3.status, 200);
    assert.equal(step3.body.data.status, "delivered");

    const afterDelivered = await apiRequest(
      `/parcels/${bookedParcel._id}/status`,
      {
        method: "PATCH",
        headers: { Authorization: `Bearer ${agentToken}` },
        body: JSON.stringify({ status: "in-transit" }),
      }
    );
    assert.equal(afterDelivered.status, 400);

    const malformedRes = await fetch(`${baseUrl}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    assert.equal(malformedRes.status, 400);
    const malformedBody = await malformedRes.json();
    assert.equal(malformedBody.success, false);

    const notFoundRes = await apiRequest("/nonexistent-endpoint");
    assert.equal(notFoundRes.status, 404);
    assert.equal(notFoundRes.body.success, false);

    // Wait briefly so the background 2s notification finishes cleanly before DB/server teardown
    await new Promise((resolve) => setTimeout(resolve, 2100));
  });
});
