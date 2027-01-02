import { migrate } from "drizzle-orm/better-sqlite3/migrator";
import { app } from "../src/app";
import { db, sqlite } from "../tasks/lib";

if (process.env.DATABASE_PATH !== ":memory:")
	throw new Error("Tests require an in-memory database");
migrate(db, { migrationsFolder: "./tasks/drizzle/tasks" });
app.set("trust proxy", "loopback");
const server = app.listen(0, "127.0.0.1", () => {
	const address = server.address();
	if (address && typeof address !== "string") process.send?.({ port: address.port });
});
process.on("message", (message) => {
	if (message === "stop")
		server.close(() => {
			sqlite.close();
			process.exit(0);
		});
});
