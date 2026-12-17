const { Pool } = require("pg");
const config = require("./config");

// PostgreSQL connection pool
const pool = new Pool({
  ...config.db,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// Test database connection
const testConnection = async () => {
  try {
    const result = await pool.query(
      "SELECT current_database() AS database"
    );

    console.log("PostgreSQL connected successfully!");
    console.log("Database:", result.rows[0].database);
    console.log("Port:", config.db.port);

  } catch (error) {
    console.error(
      "PostgreSQL connection failed:",
      error.message
    );
  }
};

pool.on("error", (error) => {
  console.error("PostgreSQL pool error:", error.message);
});

module.exports = { pool, testConnection };