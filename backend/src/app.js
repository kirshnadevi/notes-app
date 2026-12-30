// backend/src/app.js
const express = require("express");
const cors = require("cors");
const pinoHttp = require("pino-http");
const logger = require("./config/logger");
const authRoutes = require("./routes/authRoutes");
const notesRoutes = require("./routes/notesRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");


const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));
const path = require("path");
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));

app.use(pinoHttp({ logger }));

app.get("/api/health", (req, res) => {
  res.status(200).json({ status: "ok", service: "notes-app-backend" });
});

app.use("/api/auth", authRoutes);
app.use("/api/notes", notesRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
