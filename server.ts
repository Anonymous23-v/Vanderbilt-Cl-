import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { initDatabase, pruneExpiredSessions } from './server/db.ts';
import { syncEnvAdminAccount } from './server/auth.ts';
import { apiRouter } from './server/routes.ts';

async function startServer(): Promise<void> {
  initDatabase();
  syncEnvAdminAccount();
  pruneExpiredSessions();

  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const PORT = Number.parseInt(process.env.PORT || '3000', 10) || 3000;

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  app.use(express.json({ limit: '200kb' }));

  app.use('/api', apiRouter);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexPath = path.join(distDir, 'index.html');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Rota não encontrada.' });
        return;
      }
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(503).send('Aplicação ainda não compilada. Execute npm run build.');
      }
    });
  }

  // Global error handler
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (
      err &&
      typeof err === 'object' &&
      'type' in err &&
      (err as { type?: string }).type === 'entity.parse.failed'
    ) {
      res.status(400).json({ error: 'Corpo JSON inválido.' });
      return;
    }
    console.error('Erro interno do servidor:', err);
    res.status(500).json({ error: 'Ocorreu um erro interno. Tente novamente.' });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VANDERBILT CLÃ server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar o servidor VANDERBILT CLÃ:', err);
  process.exit(1);
});
