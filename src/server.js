import 'dotenv/config';
import { app } from './app.js';
import { prisma } from './lib/prisma.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is not set. Add it to .env (see .env.example).');
  process.exit(1);
}

const port = process.env.PORT ?? 3000;
const server = app.listen(port, () => console.log(`API on http://localhost:${port}`));

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  server.close();
});
