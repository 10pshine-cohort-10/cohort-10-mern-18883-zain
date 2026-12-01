
import express from "express";
import dotenv from "dotenv";
import pinoHttp from "pino-http";
import logger from "./config/logger";
import connectDB from "./config/database";
import authRoutes from "./routes/authRoutes";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 5000;

app.use(
  pinoHttp({
    logger,
    redact: {
      paths: ["req.headers.cookie", "req.headers.authorization"],
      censor: "[REDACTED]",
    },
  })
);

app.use(express.json());
app.use("/api/auth", authRoutes);

app.get("/", (req, res) => {
  res.send("Notes App API is running!");
});

const startServer = async (): Promise<void> => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
    });
  } catch {
    logger.fatal("Application startup failed");
    process.exit(1);
  }
};

startServer();
