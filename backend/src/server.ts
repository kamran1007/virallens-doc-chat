import app from "./app.js";
import { env } from "./config/env.js";

import {
  connectDatabase,
  disconnectDatabase,
} from "./config/db.js";

async function startServer() {
  try {
    await connectDatabase();

    const server = app.listen(env.PORT, () => {
      console.log(
        `Server running on http://localhost:${env.PORT}`
      );

      console.log(
        `Health check: http://localhost:${env.PORT}/api/health`
      );
    });

    const shutdown = () => {
      server.close(async () => {
        await disconnectDatabase();
        process.exit(0);
      });
    };

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);
  } catch (error) {
    console.error("Server startup failed:", error);

    await disconnectDatabase();
    process.exit(1);
  }
}

void startServer();