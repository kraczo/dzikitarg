#!/usr/bin/env node
process.chdir(new URL('.', import.meta.url).pathname);
process.env.DOTENV_CONFIG_PATH = new URL('./.env', import.meta.url).pathname;
await import('dotenv/config');
const { buildServer } = await import('./build/server/index.js');
const app = await buildServer();
await app.listen({ port: Number(process.env.PORT), host: '127.0.0.1' });
