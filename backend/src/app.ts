import express from "express";
import cors from "cors";
import helmet from "helmet";
import authRouter from "./routes/auth";
import photosRouter from "./routes/photos";

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRouter);
app.use("/api/photos", photosRouter);

export default app;

