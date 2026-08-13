import { app } from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';

const server = app.listen(env.PORT, () =>
  console.info(`IT Time Academy API http://localhost:${env.PORT} manzilida ishga tushdi.`),
);
async function shutdown(signal) {
  console.info(`${signal} qabul qilindi. Server xavfsiz yopilmoqda.`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
