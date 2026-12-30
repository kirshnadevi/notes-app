require("dotenv").config();
const app = require("./src/app");
const logger = require("./src/config/logger");
const pool = require("./src/config/db");

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    const connection = await pool.getConnection();
    connection.release();
    logger.info("Connected to MySQL database successfully");

    app.listen(PORT, () => {
      logger.info({ port: PORT }, "Backend server is running");
    });
  } catch (err) {
    logger.error({ err }, "Failed to start backend server due to DB connection error");
    process.exit(1);
  }
}

startServer();
