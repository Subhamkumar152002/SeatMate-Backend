const express = require("express");

const router = express.Router();

const {
  getStations,
  getTrains,
} = require("../controllers/railwayController");

// Station Lookup
router.get("/stations", getStations);

// Train Lookup
router.get("/trains", getTrains);

module.exports = router;