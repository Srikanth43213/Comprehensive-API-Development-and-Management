import express from "express";
import dotenv from "dotenv";
dotenv.config();

import morgan from "morgan";
import helmet from "helmet";
import cors from "cors";
import rateLimit from "express-rate-limit";
import { AppDataSource } from "./data-source";
import authRoutes from "./routes/auth";
import usersRoutes from "./routes/users";
import { errorHandler } from "./middleware/errorHandler";
import logger from "./utils/logger";
import { setupSwagger } from "./docs/swagger";

const app = express();
const PORT = process.env.PORT || 4000;

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

app.use(
  rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 200
  })
);

app.use((req, res, next) => {
  const start = Date.now();
  res.once("finish", () => {
    const ms = Date.now() - start;
    logger.info(`${req.method} ${req.originalUrl} ${res.statusCode} - ${ms}ms`);
  });
  next();
});

app.get("/", (req, res) => res.json({ message: "Comprehensive API running" }));

app.use("/auth", authRoutes);
app.use("/users", usersRoutes);

setupSwagger(app);

app.use(errorHandler);

AppDataSource.initialize()
  .then(() => {
    app.listen(PORT, () => {
      logger.info(`Server listening on port ${PORT}`);
      logger.info(`Docs available at http://localhost:${PORT}/docs`);
    });
  })
  .catch((err) => {
    logger.error("Database initialization error: " + err);
  });
