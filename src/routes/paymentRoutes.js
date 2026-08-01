const crypto = require("crypto");
const User = require("../models/User");
const express = require("express");
const router = express.Router();

const razorpay = require("../config/razorpay");

// Create Razorpay Order
router.post("/create-order", async (req, res) => {
  try {
    const { plan } = req.body;

    let amount = 0;

    switch (plan) {
      case "monthly":
        amount = 9900; // ₹99
        break;

      case "quarterly":
        amount = 24900; // ₹249
        break;

      case "yearly":
        amount = 79900; // ₹799
        break;

      default:
        return res.status(400).json({
          message: "Invalid subscription plan",
        });
    }

    const options = {
      amount,
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);

    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID,
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

router.post("/verify-payment", async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      userId,
      plan,
    } = req.body;

    // Signature Verification
    const body = razorpay_order_id + "|" + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest("hex");

    if (expectedSignature !== razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Payment Verification Failed",
      });
    }

    // Premium Dates
    const startDate = new Date();

    let expiryDate = new Date(startDate);

    switch (plan) {
      case "monthly":
        expiryDate.setMonth(expiryDate.getMonth() + 1);
        break;

      case "quarterly":
        expiryDate.setMonth(expiryDate.getMonth() + 3);
        break;

      case "yearly":
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        break;

      default:
        return res.status(400).json({
          success: false,
          message: "Invalid Plan",
        });
    }

    // Update User
    await User.findByIdAndUpdate(userId, {
      subscription: "premium",
      subscriptionPlan: plan,
      subscriptionStartDate: startDate,
      subscriptionExpiryDate: expiryDate,
    });

    res.json({
      success: true,
      message: "Premium Activated Successfully",
      subscription: "premium",
      expiryDate,
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});

// ==========================================
// Admin - Activate Premium
// ==========================================
router.put("/activate-premium", async (req, res) => {
  try {
    const { mobile, plan } = req.body;

    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const startDate = new Date();
    const expiryDate = new Date(startDate);

    switch (plan) {
      case "monthly":
        expiryDate.setMonth(expiryDate.getMonth() + 1);
        break;

      case "quarterly":
        expiryDate.setMonth(expiryDate.getMonth() + 3);
        break;

      case "yearly":
        expiryDate.setFullYear(expiryDate.getFullYear() + 1);
        break;

      default:
        return res.status(400).json({
          success: false,
          message: "Invalid Plan",
        });
    }

    user.subscription = "premium";
    user.subscriptionPlan = plan;
    user.subscriptionStartDate = startDate;
    user.subscriptionExpiryDate = expiryDate;

    await user.save();

    res.json({
      success: true,
      message: "Premium Activated Successfully",
      user,
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});


// ==========================================
// Admin - Remove Premium
// ==========================================
router.put("/remove-premium", async (req, res) => {
  try {
    const { mobile } = req.body;

    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.subscription = "free";
    user.subscriptionPlan = "free";
    user.subscriptionStartDate = null;
    user.subscriptionExpiryDate = null;

    await user.save();

    res.json({
      success: true,
      message: "Premium Removed Successfully",
      user,
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});
module.exports = router;