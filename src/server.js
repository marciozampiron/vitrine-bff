import { app } from './app.js';

const port = Number(process.env.PORT || 3001);
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`BFF ouvindo na porta ${port}`);
});

// Como PID 1 no container, o node ignora SIGTERM se nao houver handler, e o
// Kubernetes so mata o processo apos o timeout, atrasando cada rollout.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => server.close(() => process.exit(0)));
}
