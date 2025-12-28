import http from "http";
import app from "./app";
import { disconnectPrisma } from "./prisma";

const PORT = Number(process.env.PORT ?? 4000);

const server = http.createServer(app);

const start = async () => {
  server.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server listening on port ${PORT}`);
  });
};

const shutdown = async (signal: NodeJS.Signals) => {
  // eslint-disable-next-line no-console
  console.log(`Received ${signal}, shutting down...`);
  server.close(async () => {
    await disconnectPrisma();
    process.exit(0);
  });
};

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

void start();

