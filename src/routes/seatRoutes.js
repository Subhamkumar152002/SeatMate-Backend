
const express = require("express");
const Seat = require("../models/Seat");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Create Seat
router.post("/create", authMiddleware, async (req, res) => {
  try {

    console.log(req.body);
  const {
  trainNumber,
  departureStation,
  arrivalStation,
  seatNumber,
  travelDate,
  offerAmount,
} = req.body;


   const seat = new Seat({
  trainNumber,
  departureStation,
  arrivalStation,
  seatNumber,
  travelDate,
  offerAmount,
  userId: req.user.id,
});

    await seat.save();

    res.status(201).json({
      message: "Seat offer created successfully",
      seat,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// Search Seats (Improved)
router.get("/search", async (req, res) => {
  try {
    let { departureStation, arrivalStation } = req.query;

    departureStation = departureStation?.trim();
    arrivalStation = arrivalStation?.trim();

    const seats = await Seat.find({
      departureStation: {
        $regex: departureStation,
        $options: "i",
      },
      arrivalStation: {
        $regex: arrivalStation,
        $options: "i",
      },
    });

    res.status(200).json(seats);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});
// My Seats
router.get("/my-seats", authMiddleware, async (req, res) => {
  try {
    const seats = await Seat.find({
      userId: req.user.id,
    });

    res.status(200).json(seats);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// Get Single Seat
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.id);

    if (!seat) {
      return res.status(404).json({
        message: "Seat not found",
      });
    }

    if (seat.userId.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Unauthorized",
      });
    }

    res.status(200).json({
      seat,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

// Update Seat
router.put("/:id", authMiddleware, async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.id);

    if (!seat) {
      return res.status(404).json({
        message: "Seat not found",
      });
    }

    if (seat.userId.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Unauthorized",
      });
    }

    const updatedSeat = await Seat.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true }
    );

    res.status(200).json({
      message: "Seat updated successfully",
      seat: updatedSeat,
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});



// Delete Seat
router.delete("/:id", authMiddleware, async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.id);

    if (!seat) {
      return res.status(404).json({
        message: "Seat not found",
      });
    }

    if (seat.userId.toString() !== req.user.id) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    await Seat.findByIdAndDelete(req.params.id);

    res.status(200).json({
      message: "Seat deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
});

module.exports = router;
