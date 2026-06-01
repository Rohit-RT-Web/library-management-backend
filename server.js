require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

// MongoDB connect karo
connectDB();

// Middleware
app.use(
  cors({
    origin: [
      process.env.FRONTEND_URL || "http://localhost:3000",
      "http://127.0.0.1:5500",
      "http://localhost:5500",
    ],
    credentials: true,
  }),
);
app.use(express.json());

// Routes
app.use("/api/auth", require("./routes/auth"));
app.use("/api/books", require("./routes/books"));
app.use("/api/members", require("./routes/members"));
app.use("/api/issues", require("./routes/issues"));

// Health check
app.get("/", (req, res) => {
  res.json({ message: "📚 Library API is running!", status: "OK" });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong!" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});

// First time admin setup - sirf ek baar chalega
async function createDefaultAdmin() {
  try {
    const User = require("./models/User");
    const existingAdmin = await User.findOne({
      email: process.env.ADMIN_EMAIL,
    });

    if (
      !existingAdmin &&
      process.env.ADMIN_EMAIL &&
      process.env.ADMIN_PASSWORD
    ) {
      await User.create({
        name: "Admin",
        email: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
        role: "admin",
      });
      console.log(`✅ Default admin created: ${process.env.ADMIN_EMAIL}`);
    }
  } catch (error) {
    console.error("Admin setup error:", error.message);
  }
}

// DB connect hone ke baad admin create karo
setTimeout(createDefaultAdmin, 2000);
