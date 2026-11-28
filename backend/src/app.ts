import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import tasksRouter from "./routes/tasks/tasks";

export const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/", tasksRouter);
