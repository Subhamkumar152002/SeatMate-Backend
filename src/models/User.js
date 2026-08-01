const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },

    mobile: {
      type: String,
      required: true,
      unique: true,
    },



    password: {
      type: String,
      required: true,
    },

    email: {
      type: String,
      default: "",
    },

    profilePhoto: {
      type: String,
      default: "",
    },

    isOnline: {
      type: Boolean,
      default: false,
    },

    lastSeen: {
      type: Date,
      default: null,
    },
    subscription: {
      type: String,
      enum: ["free", "premium"],
      default: "free",
    },

    subscriptionPlan: {
      type: String,
      enum: ["free", "monthly", "quarterly", "yearly"],
      default: "free",
    },

    subscriptionStartDate: {
      type: Date,
      default: null,
    },

    subscriptionExpiryDate: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);