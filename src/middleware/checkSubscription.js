const User = require("../models/User");

const checkSubscription = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (
      user.subscription === "premium" &&
      user.subscriptionExpiryDate &&
      new Date() > user.subscriptionExpiryDate
    ) {
      user.subscription = "free";
      user.subscriptionPlan = "free";
      user.subscriptionStartDate = null;
      user.subscriptionExpiryDate = null;

      await user.save();

      console.log("✅ Subscription expired:", user.mobile);
    }

    next();
  } catch (error) {
    console.log(error);
    next();
  }
};

module.exports = checkSubscription;