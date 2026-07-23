const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    trainNumber: {
      type: String,
      required: true,
    },

    departureStation: {
      type: String,
      required: true,
    },

    arrivalStation: {
      type: String,
      required: true,
    },


    seatNumber: {
      type: String,
      required: true,
    },

    travelDate: {
      type: Date,
      required: true,
    },

    offerAmount: {
      type: Number,
      default: 0,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Seat", seatSchema);