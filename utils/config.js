const path = require("path");

require("dotenv").config({
  path: path.join(__dirname, "../.env.local"),
});

const config = {
  port: Number(process.env.PORT) || 5000,

  db: process.env.DATABASE_URL ? {connectionString: process.env.DATABASE_URL} : {
    host: process.env.PGHOST || "127.0.0.1",
    port: Number(process.env.PGPORT) || 5433,
    user: process.env.PGUSER || "postgres",
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE || "supplier_management",
  },
};

module.exports = config;