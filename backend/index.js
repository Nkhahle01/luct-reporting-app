const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check route
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// Import and use routes
const reportsRoutes = require("./src/routes/reports");
const authRoutes = require("./src/routes/auth");
const coursesRoutes = require("./src/routes/courses");

app.use("/api/reports", reportsRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/courses", coursesRoutes);

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// Export app for testing
module.exports = app;
