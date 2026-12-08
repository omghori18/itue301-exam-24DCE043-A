const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const EventEmitter = require("node:events");
const parcelEventEmitter = require("../events/ParcelEventEmitter");
const {
  handleParcelBooked,
  registerParcelNotificationListener,
} = require("../listeners/parcelNotificationListener");

describe("ParcelEventEmitter and Notification Listener", () => {
  it("exports a single shared EventEmitter subclass instance", () => {
    assert.ok(parcelEventEmitter instanceof EventEmitter);
    const secondImport = require("../events/ParcelEventEmitter");
    assert.strictEqual(parcelEventEmitter, secondImport);
  });

  it("registers listener only once when called multiple times", () => {
    registerParcelNotificationListener();
    registerParcelNotificationListener();
    assert.equal(parcelEventEmitter.listenerCount("parcel-booked"), 1);
  });

  it("catches its own errors without throwing an unhandled rejection", async () => {
    const originalConsoleLog = console.log;
    const originalConsoleError = console.error;
    console.log = () => {
      throw new Error("Simulated logger failure");
    };
    let errorLogged = false;
    console.error = () => {
      errorLogged = true;
    };

    try {
      await handleParcelBooked({
        trackingId: "SP-ERR00001",
        destinationCity: "Surat",
        email: "test@swiftparcel.test",
      });
      assert.equal(errorLogged, true);
    } finally {
      console.log = originalConsoleLog;
      console.error = originalConsoleError;
    }
  });
});
