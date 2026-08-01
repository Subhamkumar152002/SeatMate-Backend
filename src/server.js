const User = require("./models/User");
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");

require("dotenv").config();

const authRoutes = require("./routes/authRoutes");
const seatRoutes = require("./routes/seatRoutes");
const requestRoutes = require("./routes/requestRoutes");

const chatRoutes = require("./routes/chatRoutes");
const railwayRoutes = require("./routes/railwayRoutes");
const paymentRoutes = require("./routes/paymentRoutes");


console.log("requestRoutes =", requestRoutes);
console.log("chatRoutes =", chatRoutes);

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "*",
  },
});
app.set("io", io);

app.use(cors());
app.use(express.json());

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/seats", seatRoutes);
app.use("/api/requests", requestRoutes);
app.use("/api/chat", chatRoutes);
console.log("railwayRoutes =", railwayRoutes);
app.use("/api/railway", railwayRoutes);
app.use("/api/payment", paymentRoutes);

// ==============================
// Socket.io
// ==============================

io.on("connection", (socket) => {
  console.log("🟢 User Connected:", socket.id);


socket.on("join_room", (conversationId) => {
  socket.join(conversationId);

  console.log(
    `✅ ${socket.id} joined room ${conversationId}`
  );
});
socket.on("typing", ({ conversationId, userId }) => {
  socket.to(conversationId).emit("typing", {
    userId,
  });
});

socket.on("stop_typing", ({ conversationId, userId }) => {
  socket.to(conversationId).emit("stop_typing", {
    userId,
  });
});

socket.on("join_home", (userId) => {
  socket.join(`home_${userId}`);

  console.log(`🏠 ${socket.id} joined home_${userId}`);
});
socket.on("user_online", async (userId) => {
  try {
    socket.userId = userId;

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        $set: {
          isOnline: true,
        },
      },
      {
        new: true,
      }
    );

    console.log("UPDATED USER =", updatedUser);
    console.log(User.schema.obj);
    console.log("ONLINE EVENT FROM =", userId, socket.id);

    io.emit("user_status_changed", {
      userId,
      isOnline: true,
    });

  } catch (err) {
    console.log(err);
  }
});

// socket.on("disconnect", async (reason) => {
//   console.log("🔴 User Disconnected:", socket.id);
//   console.log("Reason =", reason);

//   if (socket.userId) {
//     await User.findByIdAndUpdate(socket.userId, {
//       isOnline: false,
//       lastSeen: new Date(),
//     });

//     io.emit("user_status_changed", {
//       userId: socket.userId,
//       isOnline: false,
//       lastSeen: new Date(),
//     });
//   }
// });

socket.on("disconnect", async (reason) => {
  console.log("🔴 User Disconnected:", socket.id);
  console.log("Reason =", reason);

  console.log("SOCKET USER =", socket.userId);

  if (socket.userId) {
    const updated = await User.findByIdAndUpdate(
      socket.userId,
      {
        isOnline: false,
        lastSeen: new Date(),
      },
      { new: true }
    );

    console.log("UPDATED USER =", updated);

    io.emit("user_status_changed", {
      userId: socket.userId,
      isOnline: false,
      lastSeen: new Date(),
    });
  }
});
});

// Test Route
app.get("/", (req, res) => {
  res.send("SeatMate Backend Running 🚀");
});

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB Connected ✅");

    const PORT = process.env.PORT || 5000;

    server.listen(PORT, () => {
      console.log(`Server is running on port ${PORT} 🚀`);
    });
  })
  .catch((err) => {
    console.log("MongoDB Error ❌");
    console.error(err);
  });