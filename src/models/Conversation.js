const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    members: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    // Last message shown in chat list
    lastMessage: {
      type: String,
      default: "",
    },

    // Time of last message
    lastMessageAt: {
      type: Date,
      default: null,
    },

    // Unread count for each participant
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model(
  "Conversation",
  conversationSchema
);