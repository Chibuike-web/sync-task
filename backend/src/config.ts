import dotenv from "dotenv";

dotenv.config();

if (!process.env.JWT_SECRET) {
	throw new Error("JWT_SECRET is not defined in .env");
}

if (!process.env.PORT) {
	throw new Error("PORT is not defined in .env");
}

export const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);
export const PORT = Number(process.env.PORT);
