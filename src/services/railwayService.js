const axios = require("axios");

const BASE_URL = process.env.RAILRADAR_BASE_URL;
const API_KEY = process.env.RAILRADAR_API_KEY;

// ======================
// Station Lookup
// ======================
const getStations = async () => {
  try {
    console.log("BASE_URL =", BASE_URL);

    const url = `${BASE_URL}/v1/lookup/stations`;
    console.log("Calling URL =", url);

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
    });

    return response.data;
  } catch (error) {
    console.log("Status =", error.response?.status);
    console.log("Response =", error.response?.data);

    console.error(
      "Railway Service Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};

// ======================
// Train Lookup
// ======================
const getTrains = async () => {
  try {
    console.log("BASE_URL =", BASE_URL);

    const url = `${BASE_URL}/v1/lookup/trains`;
    console.log("Calling URL =", url);

    const response = await axios.get(url, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
      },
    });

    return response.data;
  } catch (error) {
    console.log("Status =", error.response?.status);
    console.log("Response =", error.response?.data);

    console.error(
      "Train Lookup Error:",
      error.response?.data || error.message
    );

    throw error;
  }
};

// ======================
// Live Train Status
// ======================
const getLiveTrainStatus = async (trainNumber) => {
  try {
    const response = await axios.get(
      `${BASE_URL}/v1/trains/${trainNumber}/live`,
      {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
        },
      }
    );

    return response.data;
  } catch (error) {
    console.log("Status =", error.response?.status);
    console.log("Response =", error.response?.data);

    throw error;
  }
};
module.exports = {
  getStations,
  getTrains,
  getLiveTrainStatus,
};