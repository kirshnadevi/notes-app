const logger = require("../config/logger");

class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

function notFoundHandler(req, res, next) {
  next(new AppError("Route not found: " + req.method + " " + req.originalUrl, 404));
}

function errorHandler(err, req, res, next) {
  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : "Internal server error";

  logger.error(
    {
      err: {
        message: err.message,
        stack: err.stack,
        code: err.code
      },
      method: req.method,
      url: req.originalUrl,
      statusCode
    },
    "Unhandled or operational error caught by global handler"
  );

  res.status(statusCode).json({
    success: false,
    message
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler
};
