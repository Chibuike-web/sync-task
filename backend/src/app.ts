import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import tasksRouter from "./routes/tasks/tasks";

export const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use("/", tasksRouter);

const handleRequestError: ErrorRequestHandler = (error, _req, res, next) => {
	if (res.headersSent) return next(error);
	if (error.type === "entity.parse.failed")
		return res.status(400).json({ status: "failed", error: "Invalid request body." });
	if (error.type === "entity.too.large")
		return res.status(413).json({ status: "failed", error: "Request body is too large." });
	console.error(error);
	return res
		.status(500)
		.json({ status: "failed", error: "Could not complete the request. Please try again." });
};
app.use(handleRequestError);
