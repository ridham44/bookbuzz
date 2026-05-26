const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const connectDB = require("./config/db");
const path = require("path");

dotenv.config();
connectDB();

const app = express();

app.use(express.json());

const sanitizeData = (obj) => {
  if (obj && typeof obj === 'object') {
    for (const key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) {
        if (obj[key] === 'null') {
          obj[key] = null;
        } else if (obj[key] === 'undefined') {
          obj[key] = undefined;
        } else if (typeof obj[key] === 'object') {
          sanitizeData(obj[key]);
        }
      }
    }
  }
};

app.use((req, res, next) => {
  if (req.body) sanitizeData(req.body);
  if (req.query) sanitizeData(req.query);
  next();
});

app.use(cors({ origin: "*" }));

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const routes = require("./routes");
app.use("/api", routes);

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({
      success: false,
      message:
        "Invalid JSON payload. Use valid JSON with double-quoted keys and no trailing commas.",
    });
  }

  return next(err);
});

module.exports = app;
