const jwt = require("jsonwebtoken");
const { AppError } = require("./errorHandler");

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return next(new AppError("Authentication token is required", 401));
  }

  const token = authHeader.slice(7).trim();
  const secret = process.env.JWT_SECRET || "dev_jwt_secret";

  try {
    const payload = jwt.verify(token, secret);
    req.user = { id: payload.id, name: payload.name, email: payload.email };
    return next();
  } catch (err) {
    return next(new AppError("Invalid or expired authentication token", 401));
  }
}

module.exports = authenticate;
