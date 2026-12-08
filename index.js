const express = require("express");
const cors = require("cors");
const path = require("path");
const config = require("./utils/config");
const { testConnection } = require("./utils/connection");
const supplierRoutes = require("./routes/supplierRoutes");

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use("/api/suppliers", supplierRoutes);

app.listen(config.port, async () => {
  console.log(`Server is running on http://localhost:${config.port}`);
  await testConnection();
});