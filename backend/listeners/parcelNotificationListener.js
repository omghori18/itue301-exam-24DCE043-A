const parcelEventEmitter = require("../events/ParcelEventEmitter");

let isRegistered = false;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const handleParcelBooked = async (payload) => {
  const startTime = new Date().toISOString();
  try {
    const { trackingId, destinationCity, email } = payload || {};
    console.log(
      `[Notification START ${startTime}] Sending SMS/notification for ${trackingId} -> ${destinationCity} (${email})`
    );

    await sleep(2000);

    const endTime = new Date().toISOString();
    console.log(
      `[Notification DONE  ${endTime}] Simulated SMS sent for ${trackingId} to ${email}`
    );
  } catch (error) {
    console.error(
      `[Notification ERROR ${new Date().toISOString()}] Failed to process parcel-booked notification:`,
      error.message
    );
  }
};

const registerParcelNotificationListener = () => {
  if (isRegistered) return;
  parcelEventEmitter.on("parcel-booked", handleParcelBooked);
  isRegistered = true;
};

module.exports = {
  registerParcelNotificationListener,
  handleParcelBooked,
};
