import express from 'express';

// Separado do server.js para os testes subirem o app sem abrir a porta fixa.
export const app = express();

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/api/hello', (_req, res) =>
  res.json({ message: 'Frontend conectado ao BFF de vitrine 🚀 — v2' }),
);
