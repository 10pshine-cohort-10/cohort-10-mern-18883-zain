import "dotenv/config";
import cors from "cors";
import express from "express";
import pinoHttp from "pino-http";
import logger from "./config/logger";
import connectDB from "./config/database";
import { getJwtSecret } from "./config/jwt";
import errorHandler from "./middleware/errorHandler";
import authRoutes from "./routes/authRoutes";
import noteRoutes from "./routes/noteRoutes";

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

app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/notes", noteRoutes);

app.get("/", (req, res) => {
  res.send("Notes App API is running!");
});

app.use(errorHandler);

const startServer = async (): Promise<void> => {
  try {
    getJwtSecret();
    await connectDB();

    await new Promise<void>((resolve, reject) => {
      const server = app.listen(PORT);
      const onListening = (): void => {
        server.off("error", onError);
        logger.info(`Server running on port ${PORT}`);
        resolve();
      };
      const onError = (error: Error): void => {
        server.off("listening", onListening);
        reject(error);
      };

      server.once("listening", onListening);
      server.once("error", onError);
    });
  } catch (error: unknown) {
    logger.fatal({ err: error }, "Application startup failed");
    process.exit(1);
  }
};

startServer();
