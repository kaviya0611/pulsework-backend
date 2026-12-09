import express from "express";
import mongoose from "mongoose";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import logger from "./middleware/logger.js";
import aiRoutes from "./routes/temp.js";
import aiLimiter from "./middleware/aiLimiter.js";

dotenv.config();

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());


const middleware = (req, res, next) => {
  console.log("URL METHOD ", req.url);
  console.log("URL  :", req.originalUrl);
  next();
};

app.use(middleware);
app.use(logger);

app.get("/", (req, res) => {
  res.send("PulseWorks API is running");
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
//app.use("/api/ai", temp);
app.use("/api/ai",aiRoutes)
app.use("/api/ai", aiLimiter);

// Handle Multer and other errors
app.use((err, req, res, next) => {
  console.error(err);

  res.status(400).json({
    message: err.message || "Something went wrong",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from .env");
    }

    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing from .env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected Successfully!");

    app.listen(PORT, "0.0.0.0", () => {
  console.log(`PulseWorks API running on port ${PORT}`);
   });
  } catch (error) {
    console.error("MongoDB Connection Failed:");
    console.error(error);
    process.exit(1);
  }
};

startServer();
