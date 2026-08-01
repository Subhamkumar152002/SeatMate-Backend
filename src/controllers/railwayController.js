const railwayService = require("../services/railwayService");

// =====================
// Station Lookup
// =====================
const getStations = async (req, res) => {
  try {
    const search = (req.query.search || "").toUpperCase();

    const stations = await railwayService.getStations();

    let formatted = Object.entries(stations.data).map(([code, name]) => ({
      code,
      name,
    }));

    if (search) {
      formatted = formatted.filter(
        (station) =>
          station.name.startsWith(search) ||
          station.code.startsWith(search)
      );
    }

    res.json(formatted.slice(0, 20));
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch stations",
      error: error.message,
    });
  }
};

// =====================
// Train Lookup
// =====================
const getTrains = async (req, res) => {
  try {
    const search = (req.query.search || "").toUpperCase();

    const trains = await railwayService.getTrains();

    let formatted = Object.entries(trains.data).map(([number, name]) => ({
      number,
      name,
    }));

    if (search) {
      formatted = formatted.filter(
        (train) =>
          train.number.startsWith(search) ||
          train.name.toUpperCase().includes(search)
      );
    }

    res.json(formatted.slice(0, 20));
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch trains",
      error: error.message,
    });
  }
};

// =====================
// Live Train Status
// =====================
const getLiveTrainStatus = async (req, res) => {
  try {
    const { number } = req.params;

    const liveData =
      await railwayService.getLiveTrainStatus(number);

    res.json(liveData);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch live train status",
      error: error.response?.data || error.message,
    });
  }
};

module.exports = {
  getStations,
  getTrains,
  getLiveTrainStatus,
};