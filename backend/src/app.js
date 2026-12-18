const express = require("express");
const cors = require("cors");
const pinoHttp = require("pino-http");
const logger = require("./config/logger");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(
  pinoHttp({
    logger,
    customLogLevel(req, res, err) {
      if (res.statusCode >= 500 || err) return "error";
      if (res.statusCode >= 400) return "warn";
      return "info";
    }
  })
);

app.get("/api/health", (req, res) => {
  req.log.info("Health check endpoint called");
  res.status(200).json({ status: "ok", service: "notes-app-backend" });
});

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
