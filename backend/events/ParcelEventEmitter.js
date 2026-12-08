const EventEmitter = require("node:events");

class ParcelEventEmitter extends EventEmitter {}

const parcelEventEmitter = new ParcelEventEmitter();
parcelEventEmitter.ParcelEventEmitter = ParcelEventEmitter;

module.exports = parcelEventEmitter;
