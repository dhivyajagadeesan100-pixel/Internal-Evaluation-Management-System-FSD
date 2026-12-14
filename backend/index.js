
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const assignmentRoutes = require("./routes/assignmentRoutes");
const evaluationRoutes = require("./routes/evaluationRoutes");

require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Authentication routes
app.use("/api/auth", authRoutes);

app.use("/api/assignments", assignmentRoutes);
app.use("/api/evaluations", evaluationRoutes);
// Home API
app.get("/", (req, res) => {
    res.send("Internal Evaluation Management System API is running!");
});

// Health check API
app.get("/api/health", (req, res) => {
    const connected = mongoose.connection.readyState === 1;

    res.status(connected ? 200 : 503).json({
        success: connected,
        server: "running",
        database: connected ? "connected" : "disconnected"
    });
});

// Start server after database connection
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        app.listen(PORT, "0.0.0.0", () => {
            console.log(`Server running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
};

startServer();
