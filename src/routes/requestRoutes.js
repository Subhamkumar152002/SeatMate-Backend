const express = require("express");
const Request = require("../models/Request");
const Seat = require("../models/Seat");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();


// =======================
// Create Request
// =======================
router.post("/create/:seatId", authMiddleware, async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.seatId);

    if (!seat) {
      return res.status(404).json({
        message: "Seat not found",
      });
    }

    // User apni seat par request nahi bhej sakta
    if (seat.userId.toString() === req.user.id) {
      return res.status(400).json({
        message: "You cannot request your own seat",
      });
    }

    const existingRequest = await Request.findOne({
      seatId: seat._id,
      requesterId: req.user.id,
    });

    if (existingRequest) {
      return res.status(400).json({
        message: "Request already sent",
      });
    }

    const request = new Request({
      seatId: seat._id,
      ownerId: seat.userId,
      requesterId: req.user.id,
    });

    await request.save();

    const io = req.app.get("io");
console.log("🔥 HOME REFRESH EMITTED");
io.emit("home_refresh");

    res.status(201).json({
      message: "Request sent successfully",
      request,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});


// =======================
// My Requests (Seat Owner)
// =======================
router.get("/my-requests", authMiddleware, async (req, res) => {
  try {
    const requests = await Request.find({
      ownerId: req.user.id,
      status: "pending",
    })
      .populate("requesterId", "name mobile")
      .populate("seatId");

    res.status(200).json(requests);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// Accept Request
router.put("/accept/:requestId", authMiddleware, async (req, res) => {
  try {
    const request = await Request.findById(req.params.requestId);

    if (!request) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    // Sirf seat owner accept kar sakta hai
    if (request.ownerId.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    request.status = "accepted";
    request.isSeen = false;
    await request.save();

    const io = req.app.get("io");

io.emit("home_refresh");

    res.status(200).json({
      message: "Request accepted successfully",
      request,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// Reject Request
router.put("/reject/:requestId", authMiddleware, async (req, res) => {
  try {
    const request = await Request.findById(req.params.requestId);

    if (!request) {
      return res.status(404).json({
        message: "Request not found",
      });
    }

    if (request.ownerId.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Not authorized",
      });
    }

    request.status = "rejected";
    
    await request.save();

    const io = req.app.get("io");

io.emit("home_refresh");

    res.status(200).json({
      message: "Request rejected successfully",
      request,
    });

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// =======================
// Sent Requests
// =======================
router.get("/sent", authMiddleware, async (req, res) => {
  try {
    const requests = await Request.find({
      requesterId: req.user.id,
    })
      .populate("seatId")
      .populate("ownerId", "name mobile");

    res.status(200).json(requests);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});


/// =======================
// Received Requests
// =======================
router.get("/received", authMiddleware, async (req, res) => {
  try {
    const requests = await Request.find({
      ownerId: req.user.id,
      status: "pending",
    })
      .populate("seatId")
      .populate("requesterId", "name mobile");

    res.status(200).json(requests);

  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});
router.put(
  "/mark-seen",
  authMiddleware,
  async (req, res) => {
    try {

      console.log("========== MARK SEEN ==========");
      console.log("USER ID =", req.user.id);

      const result = await Request.updateMany(
        {
          requesterId: req.user.id,
          status: {
            $in: ["accepted", "rejected"],
          },
        },
        {
          $set: {
            isSeen: true,
          },
        }
      );

      console.log("UPDATE RESULT =", result);

      const io = req.app.get("io");

io.emit("home_refresh");

      res.status(200).json({
        message: "Notifications marked as seen",
        result,
      });

    } catch (error) {
      console.log("MARK SEEN ERROR =", error);

      res.status(500).json({
        message: error.message,
      });
    }
  }
);
// router.put(
//   "/mark-seen",
//   authMiddleware,
//   async (req, res) => {
//     try {
//       await Request.updateMany(
//         {
//           requesterId: req.user.id,
//           status: {
//             $in: ["accepted", "rejected"],
//           },
//           isSeen: false,
//         },
//         {
//           $set: { isSeen: true },
//         }
//       );

//       res.status(200).json({
//         message: "Notifications marked as seen",
//       });

//     } catch (error) {
//       res.status(500).json({
//         message: error.message,
//       });
//     }
//   }
// );
module.exports = router;