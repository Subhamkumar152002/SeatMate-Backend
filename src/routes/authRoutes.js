require("dotenv").config();


const authMiddleware = require("../middleware/authMiddleware");
const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Otp = require("../models/Otp");
const upload = require("../middleware/upload");

const router = express.Router();

// Send Register OTP
router.post("/send-register-otp", async (req, res) => {
  try {
    const { mobile } = req.body;

    if (!mobile) {
      return res.status(400).json({
        message: "Mobile number is required",
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ mobile });

    if (existingUser) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    // Delete old OTPs
    await Otp.deleteMany({
      mobile,
      purpose: "REGISTER",
    });

    // Generate 6 digit OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    console.log("REGISTER OTP =", otp);

    // Save OTP
    const otpData = new Otp({
      mobile,
      otp,
      purpose: "REGISTER",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    await otpData.save();

    res.status(200).json({
      message: "OTP sent successfully",
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
});

// Verify Register OTP
router.post("/verify-register-otp", async (req, res) => {
  try {
    const { mobile, otp } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({
        message: "Mobile and OTP are required",
      });
    }

    const otpData = await Otp.findOne({
      mobile,
      purpose: "REGISTER",
    });

    if (!otpData) {
      return res.status(400).json({
        message: "OTP not found. Please request a new OTP.",
      });
    }

    // Check expiry
    if (otpData.expiresAt < new Date()) {
      await Otp.deleteOne({ _id: otpData._id });

      return res.status(400).json({
        message: "OTP has expired",
      });
    }

    // Check attempts
    if (otpData.attempts >= 3) {
      return res.status(400).json({
        message: "Maximum attempts exceeded. Request a new OTP.",
      });
    }

    // Wrong OTP
    if (otpData.otp !== otp) {
      otpData.attempts += 1;
      await otpData.save();

      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    // OTP verified
    otpData.verified = true;
    await otpData.save();

    res.status(200).json({
      message: "OTP verified successfully",
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
});

// Send Forgot Password OTP
router.post("/send-forgot-otp", async (req, res) => {
  try {
    const { mobile } = req.body;

    if (!mobile) {
      return res.status(400).json({
        message: "Mobile number is required",
      });
    }

    // User must exist
    const existingUser = await User.findOne({ mobile });

    if (!existingUser) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Delete old OTP
    await Otp.deleteMany({
      mobile,
      purpose: "FORGOT_PASSWORD",
    });

    // Generate OTP
    const otp = Math.floor(
      100000 + Math.random() * 900000
    ).toString();

    console.log("FORGOT OTP =", otp);

    // Save OTP
    const otpData = new Otp({
      mobile,
      otp,
      purpose: "FORGOT_PASSWORD",
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
    });

    await otpData.save();

    res.status(200).json({
      message: "OTP sent successfully",
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
});
// Verify Forgot Password OTP
router.post("/verify-forgot-otp", async (req, res) => {
  try {
    const { mobile, otp } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({
        message: "Mobile and OTP are required",
      });
    }

    const otpData = await Otp.findOne({
      mobile,
      purpose: "FORGOT_PASSWORD",
    });

    if (!otpData) {
      return res.status(400).json({
        message: "OTP not found. Please request a new OTP.",
      });
    }

    // Check expiry
    if (otpData.expiresAt < new Date()) {
      await Otp.deleteOne({ _id: otpData._id });

      return res.status(400).json({
        message: "OTP has expired",
      });
    }

    // Check attempts
    if (otpData.attempts >= 3) {
      return res.status(400).json({
        message: "Maximum attempts exceeded. Request a new OTP.",
      });
    }

    // Wrong OTP
    if (otpData.otp !== otp) {
      otpData.attempts += 1;
      await otpData.save();

      return res.status(400).json({
        message: "Invalid OTP",
      });
    }

    // OTP verified
    otpData.verified = true;
    await otpData.save();

    res.status(200).json({
      message: "OTP verified successfully",
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
});

// Reset Password
router.post("/reset-password", async (req, res) => {
  try {
    const { mobile, newPassword } = req.body;

    if (!mobile || !newPassword) {
      return res.status(400).json({
        message: "Mobile and new password are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    // ============================================
// Firebase OTP (Production)
// Development Mode: OTP check disabled
// Enable this block when Firebase OTP is enabled
// ============================================

// const otpData = await Otp.findOne({
//   mobile,
//   purpose: "FORGOT_PASSWORD",
//   verified: true,
// });

// if (!otpData) {
//   return res.status(400).json({
//     message: "Please verify OTP first",
//   });
// }

    // Find user
    const user = await User.findOne({ mobile });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;

    await user.save();

    // Delete OTP
// await Otp.deleteMany({
//   mobile,
//   purpose: "FORGOT_PASSWORD",
// });

    res.status(200).json({
      message: "Password reset successful",
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
});

// Register User
router.post("/register", async (req, res) => {
    try {
        const { name, mobile, password } = req.body;

        // ============================================
// Firebase OTP (Production)
// Development Mode: OTP check disabled
// Enable this block when Firebase OTP is enabled
// ============================================

// const otpData = await Otp.findOne({
//   mobile,
//   purpose: "REGISTER",
//   verified: true,
// });

// if (!otpData) {
//   return res.status(400).json({
//     message: "Please verify your mobile number first",
//   });
// }

        const existingUser = await User.findOne({ mobile });

        if (existingUser) {
            return res.status(400).json({
                message: "User already exists",
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = new User({
            name,
            mobile,
            password: hashedPassword,
        });

        await user.save();

       // Delete OTP after successful registration
// await Otp.deleteMany({
//   mobile,
//   purpose: "REGISTER",
// });

        res.status(201).json({
            message: "User registered successfully",
            user,
        });
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
});
console.log("JWT_SECRET =", process.env.JWT_SECRET);

// Login User
router.post("/login", async (req, res) => {
    try {
        const { mobile, password } = req.body;

        const user = await User.findOne({ mobile });

        if (!user) {
            return res.status(400).json({
                message: "User not found",
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid password",
            });
        }

        const token = jwt.sign(
  { id: user._id },
  process.env.JWT_SECRET,
  { expiresIn: "7d" }
);

res.status(200).json({
  message: "Login successful",
  token,
  user: {
    _id: user._id,
    name: user.name,
    mobile: user.mobile,
    email: user.email,
    profilePhoto: user.profilePhoto,

    subscription: user.subscription,
    subscriptionPlan: user.subscriptionPlan,
    subscriptionStartDate: user.subscriptionStartDate,
    subscriptionExpiryDate: user.subscriptionExpiryDate,
  },
});
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
});
// Get Current User
router.get("/me", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).select("-password");

        res.status(200).json(user);
    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
});

// Update Current User
router.put("/me", authMiddleware, async (req, res) => {
    try {
        const { name, email } = req.body;

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }

        if (name) user.name = name;
        if (email !== undefined) user.email = email;

        await user.save();

        res.status(200).json({
            message: "Profile updated successfully",
            user,
        });

    } catch (error) {
        res.status(500).json({
            message: error.message,
        });
    }
});

router.put(
  "/profile-photo",
  authMiddleware,
  upload.single("profilePhoto"),
  async (req, res) => {
    try {
      const user = await User.findById(req.user.id);

      if (!user) {
        return res.status(404).json({
          message: "User not found",
        });
      }

      user.profilePhoto = req.file.path;

      await user.save();

      res.json({
        message: "Profile photo updated",
        profilePhoto: user.profilePhoto,
      });
    } catch (error) {
      console.log(error);

      res.status(500).json({
        message: error.message,
      });
    }
  }
);

router.put("/change-password", authMiddleware, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }
    if (currentPassword === newPassword) {
  return res.status(400).json({
    message: "New password must be different from current password",
  });
}

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(
      currentPassword,
      user.password
    );

    if (!isMatch) {
      return res.status(400).json({
        message: "Current password is incorrect",
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    user.password = hashedPassword;

    await user.save();

    res.status(200).json({
      message: "Password updated successfully",
    });

  } catch (error) {
    console.log(error);

    res.status(500).json({
      message: error.message,
    });
  }
});



router.put("/logout", authMiddleware, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user.id, {
      isOnline: false,
      lastSeen: new Date(),
    });

    req.app.get("io").emit("user_status_changed", {
      userId: req.user.id,
      isOnline: false,
      lastSeen: new Date(),
    });

    res.json({
      message: "Logout successful",
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({
      message: "Server Error",
    });
  }
});
module.exports = router;