const express = require("express");
const Request = require("../models/Request");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// ====================================
// Test Route
// ====================================
router.get("/", (req, res) => {
  res.json({
    message: "Chat Route Working ✅",
  });
});

// ====================================
// Chat List
// ====================================
router.get(
  "/list",
  authMiddleware,
  async (req, res) => {
    try {
      const conversations = await Conversation.find({
        members: req.user.id,
      })
        .populate("members", "name mobile profilePhoto isOnline")
        .sort({ updatedAt: -1 });

      conversations.forEach((c) => {
        console.log(
          "LIST:",
          c._id.toString(),
          Object.fromEntries(c.unreadCounts)
        );
      });

      console.log("REQ USER ID =", req.user.id);

      conversations.forEach((c) => {
        console.log(
          "UNREAD MAP =",
          Object.fromEntries(c.unreadCounts)
        );
      });

      const chatList = conversations.map(
        (conversation) => {
          const otherUser =
            conversation.members.find(
              (member) =>
                member._id.toString() !==
                req.user.id
            );

          return {
            conversationId: conversation._id,
            userId: otherUser?._id,
            name: otherUser?.name,
            mobile: otherUser?.mobile,
            profilePhoto: otherUser?.profilePhoto,
            isOnline: otherUser?.isOnline,
            lastMessage: conversation.lastMessage,
            updatedAt: conversation.updatedAt,

            unreadCount:
              conversation.unreadCounts?.get(req.user.id) || 0,
          };
        }
      );

      res.status(200).json(chatList);

    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  }
);

// ====================================
// Get Contact Details After Acceptance
// ====================================
router.get("/:requestId", authMiddleware, async (req, res) => {
  try {
    const request = await Request.findById(req.params.requestId);

    if (!request) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    if (
      request.ownerId.toString() !== req.user.id &&
      request.requesterId.toString() !== req.user.id
    ) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    if (request.status !== "accepted") {
      return res.status(400).json({
        message: "Request not accepted yet",
      });
    }

    const owner = await User.findById(request.ownerId).select(
      "name mobile"
    );

    const requester = await User.findById(
      request.requesterId
    ).select("name mobile");

    res.status(200).json({
      owner,
      requester,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// ====================================
// Create / Get Conversation
// ====================================
router.post(
  "/conversation/:requestId",
  authMiddleware,
  async (req, res) => {
    try {

      const request = await Request.findById(
        req.params.requestId
      );

      if (!request) {
        return res.status(404).json({
          message: "Request not found",
        });
      }

      if (
        request.ownerId.toString() !== req.user.id &&
        request.requesterId.toString() !== req.user.id
      ) {
        return res.status(403).json({
          message: "Not authorized",
        });
      }

      if (request.status !== "accepted") {
        return res.status(400).json({
          message: "Request not accepted",
        });
      }

      let conversation = await Conversation.findOne({
        members: {
          $all: [
            request.ownerId,
            request.requesterId,
          ],
        },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          members: [
            request.ownerId,
            request.requesterId,
          ],
        });
      }

      res.status(200).json(conversation);

    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  }
);
// ====================================
// Send Message
// ====================================
router.post(
  "/send",
  authMiddleware,
  async (req, res) => {
    try {
      const io = req.app.get("io");
      const { conversationId, text } = req.body;

      const conversation =
        await Conversation.findById(conversationId);

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found",
        });
      }

      // Sirf conversation members message bhej sakte hain
      if (
        !conversation.members
          .map((id) => id.toString())
          .includes(req.user.id)
      ) {
        return res.status(403).json({
          message: "Not authorized",
        });
      }

      const message = await Message.create({
        conversationId,
        senderId: req.user.id,
        text,
      });
      conversation.lastMessage = text;
      conversation.updatedAt = new Date();
      // Increase unread count for receiver
      const receiverId = conversation.members.find(
        (id) => id.toString() !== req.user.id
      );

      conversation.unreadCounts.set(
        receiverId.toString(),
        (conversation.unreadCounts.get(receiverId.toString()) || 0) + 1
      );

      await conversation.save();

      console.log(
        "UNREAD AFTER SAVE =",
        Object.fromEntries(conversation.unreadCounts)
      );



      const populatedMessage = await Message.findById(message._id)
        .populate("senderId", "name");

      console.log("📤 EMITTING MESSAGE");
      console.log(populatedMessage);

      io.to(conversationId).emit(
        "receive_message",
        populatedMessage
      );

      console.log("💬 CHAT UPDATED EMITTED");

      io.emit("chat_updated", {
        conversationId,
        lastMessage: text,
        updatedAt: new Date(),
      });

      res.status(201).json(populatedMessage);

    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  }
);


// ====================================
// Mark Chat as Read
// ====================================
router.put(
  "/read/:conversationId",
  authMiddleware,
  async (req, res) => {
    try {
      const conversation = await Conversation.findById(
        req.params.conversationId
      );

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found",
        });
      }

      conversation.unreadCounts.set(req.user.id, 0);

      await conversation.save();

      res.status(200).json({
        message: "Chat marked as read",
      });

    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  }
);

// ====================================
// Get Messages
// ====================================
router.get(
  "/messages/:conversationId",
  authMiddleware,
  async (req, res) => {
    try {
      const conversation =
        await Conversation.findById(
          req.params.conversationId
        );

      if (!conversation) {
        return res.status(404).json({
          message: "Conversation not found",
        });
      }

      if (
        !conversation.members
          .map((id) => id.toString())
          .includes(req.user.id)
      ) {
        return res.status(403).json({
          message: "Not authorized",
        });
      }

      const messages = await Message.find({
        conversationId: req.params.conversationId,
      })
        .populate("senderId", "name")
        .sort({ createdAt: 1 });

      res.status(200).json(messages);

    } catch (error) {
      res.status(500).json({
        message: error.message,
      });
    }
  }
);


// ====================================
// Get User Online Status
// ====================================
router.get(
  "/status/:userId",
  authMiddleware,
  async (req, res) => {
    try {
      const user = await User.findById(req.params.userId).select(
        "isOnline lastSeen"
      );
      console.log("USER STATUS =", user);

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      res.status(200).json({
        isOnline: user.isOnline,
        lastSeen: user.lastSeen,
      });

    } catch (error) {
      console.log("❌ STATUS ROUTE ERROR =", error);

      res.status(500).json({
        message: error.message,
      });
    }
  }

);

module.exports = router;