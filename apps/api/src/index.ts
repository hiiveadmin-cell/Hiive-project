import { createApp } from './app.js';
import { env } from './config/env.js';

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.log(`HiiVE API listening on http://localhost:${env.PORT} (DEMO_MODE=${env.DEMO_MODE})`);
});

// Graceful shutdown for zero-downtime ECS/Kubernetes rolling deploys
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    console.log(`Received ${signal}, draining connections...`);
    server.close(() => {
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
}
