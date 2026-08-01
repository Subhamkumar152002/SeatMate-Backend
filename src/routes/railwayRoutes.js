const express = require("express");

const router = express.Router();

const {
  getStations,
  getTrains,
  getLiveTrainStatus,
} = require("../controllers/railwayController");

// Station Lookup
router.get("/stations", getStations);

// Train Lookup
router.get("/trains", getTrains);

// Live Train Status
router.get("/live-train/:number", getLiveTrainStatus);

module.exports = router;