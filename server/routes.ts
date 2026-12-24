import crypto from 'node:crypto';
import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { db, recordAuditLog } from './db.ts';
import type { ApplicationRow, ApplicationStatus } from './db.ts';
import {
  createApplicationSchema,
  loginSchema,
  setupAdminSchema,
  changePasswordSchema,
  updateApplicationSchema,
  protocolParamSchema,
} from './validation.ts';
import {
  getEnvAdminConfig,
  getAdminCount,
  hashPassword,
  verifyPassword,
  createSession,
  revokeSessionByToken,
  requireAdminAuth,
  verifyAdminCredentials,
  extractBearerToken,
} from './auth.ts';
import type { AuthenticatedRequest } from './auth.ts';

const STATUS_LABELS: Record<ApplicationStatus, string> = {
  pending: 'Cadastro recebido — Aguardando aprovação da liderança',
  approved: 'Candidatura aprovada pela liderança',
  rejected: 'Candidatura não aprovada',
};

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateProtocol(): string {
  const year = new Date().getFullYear();
  const bytes = crypto.randomBytes(6);
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `VBC-${year}-${suffix}`;
}

function createUniqueProtocol(): string {
  const checkStmt = db.prepare('SELECT 1 FROM applications WHERE protocol = ?');
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = generateProtocol();
    if (!checkStmt.get(candidate)) {
      return candidate;
    }
  }
  return `VBC-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function formatApplication(row: ApplicationRow) {
  return {
    id: row.id,
    protocol: row.protocol,
    fullName: row.full_name,
    username: row.username,
    age: row.age,
    city: row.city,
    previousClan: row.previous_clan === 1,
    previousClanName: row.previous_clan_name,
    reason: row.reason,
    recommendedBy: row.recommended_by,
    knowsMember: row.knows_member === 1,
    knowsMemberDetails: row.knows_member_details,
    acceptedCodeRead: row.accepted_code_read === 1,
    acceptedTerms: row.accepted_terms === 1,
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    adminNotes: row.admin_notes,
    reviewedBy: row.reviewed_by,
    reviewedAt: row.reviewed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function maskFullName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '***';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts
    .slice(1)
    .map((p) => `${p[0].toUpperCase()}.`)
    .join(' ')}`;
}

function csvCell(value: unknown): string {
  const raw = String(value ?? '');
  const trimmed = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${trimmed.replace(/"/g, '""')}"`;
}

// Lightweight in-memory sliding window rate limiter
function createRateLimiter(maxRequests: number, windowMs: number, message: string) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction): void => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;
    const recent = (hits.get(key) || []).filter((ts) => ts > cutoff);

    if (recent.length >= maxRequests) {
      res.status(429).json({ error: message });
      return;
    }

    recent.push(now);
    hits.set(key, recent);

    if (hits.size > 5000) {
      for (const [k, timestamps] of hits.entries()) {
        const filtered = timestamps.filter((ts) => ts > cutoff);
        if (filtered.length === 0) {
          hits.delete(k);
        } else {
          hits.set(k, filtered);
        }
      }
    }

    next();
  };
}

const submitLimiter = createRateLimiter(
  15,
  15 * 60 * 1000,
  'Muitas tentativas de cadastro recentes. Aguarde alguns minutos e tente novamente.',
);
const loginLimiter = createRateLimiter(
  12,
  15 * 60 * 1000,
  'Demasiadas tentativas de autenticação. Aguarde 15 minutos antes de tentar novamente.',
);
const setupLimiter = createRateLimiter(
  6,
  15 * 60 * 1000,
  'Demasiadas tentativas de configuração. Aguarde alguns minutos.',
);
const lookupLimiter = createRateLimiter(
  40,
  15 * 60 * 1000,
  'Muitas consultas seguidas. Aguarde alguns instantes.',
);

export const apiRouter = Router();

apiRouter.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Public candidate submission
apiRouter.post('/applications', submitLimiter, (req: Request, res: Response) => {
  const parsed = createApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message || 'Dados inválidos.';
    res.status(400).json({
      error: firstError,
      fieldErrors: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  const data = parsed.data;
  const protocol = createUniqueProtocol();
  const now = new Date().toISOString();

  const insertStmt = db.prepare(`
    INSERT INTO applications (
      protocol, full_name, username, age, city,
      previous_clan, previous_clan_name, reason, recommended_by,
      knows_member, knows_member_details,
      accepted_code_read, accepted_terms,
      status, admin_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, 'pending', '', ?, ?)
  `);

  const info = insertStmt.run(
    protocol,
    data.fullName,
    data.username,
    data.age,
    data.city,
    data.previousClan ? 1 : 0,
    data.previousClan ? data.previousClanName : '',
    data.reason,
    data.recommendedBy,
    data.knowsMember ? 1 : 0,
    data.knowsMember ? data.knowsMemberDetails : '',
    now,
    now,
  );

  const created = db
    .prepare('SELECT * FROM applications WHERE id = ?')
    .get(info.lastInsertRowid) as ApplicationRow;

  res.status(201).json({
    application: formatApplication(created),
  });
});

// Public sanitized status lookup by protocol (never leaks private personal info)
apiRouter.get('/applications/status/:protocol', lookupLimiter, (req: Request, res: Response) => {
  const parsed = protocolParamSchema.safeParse(req.params.protocol);
  if (!parsed.success) {
    res.status(400).json({ error: 'Número de candidatura inválido. Exemplo: VBC-2026-AB12CD' });
    return;
  }

  const row = db
    .prepare(
      'SELECT protocol, full_name, status, created_at, reviewed_at FROM applications WHERE protocol = ?',
    )
    .get(parsed.data) as
    | {
        protocol: string;
        full_name: string;
        status: ApplicationStatus;
        created_at: string;
        reviewed_at: string | null;
      }
    | undefined;

  if (!row) {
    res.status(404).json({ error: 'Nenhuma candidatura encontrada com este protocolo.' });
    return;
  }

  res.json({
    protocol: row.protocol,
    candidateLabel: maskFullName(row.full_name),
    status: row.status,
    statusLabel: STATUS_LABELS[row.status],
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at,
  });
});

// Admin Auth Status (tells UI whether first-run setup or login should be shown)
apiRouter.get('/admin/auth/status', (req: AuthenticatedRequest, res: Response) => {
  const envConfigured = getEnvAdminConfig() !== null;
  const adminCount = getAdminCount();
  const needsSetup = !envConfigured && adminCount === 0;

  const token = extractBearerToken(req);
  let authenticated = false;
  let admin: { id: number; username: string; displayName: string; isEnvManaged: boolean } | null =
    null;

  if (token) {
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const row = db
      .prepare(
        `SELECT a.id, a.username, a.display_name, s.expires_at
         FROM sessions s
         INNER JOIN admins a ON a.id = s.admin_id
         WHERE s.token_hash = ?`,
      )
      .get(tokenHash) as
      | { id: number; username: string; display_name: string; expires_at: string }
      | undefined;

    if (row && row.expires_at > new Date().toISOString()) {
      authenticated = true;
      const envCfg = getEnvAdminConfig();
      admin = {
        id: row.id,
        username: row.username,
        displayName: row.display_name,
        isEnvManaged: Boolean(
          envCfg && envCfg.username.toLowerCase() === row.username.toLowerCase(),
        ),
      };
    }
  }

  res.json({
    needsSetup,
    envConfigured,
    authenticated,
    admin,
  });
});

// One-time atomic first-run administrator setup (locks permanently after claim or when env password is set)
apiRouter.post('/admin/auth/setup', setupLimiter, (req: Request, res: Response) => {
  if (getEnvAdminConfig() !== null) {
    res.status(409).json({
      error: 'A autenticação administrativa já está configurada através das variáveis de ambiente do servidor.',
    });
    return;
  }

  const parsed = setupAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const { username, displayName, password } = parsed.data;
  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);

  const claimTx = db.transaction(() => {
    const countRow = db.prepare('SELECT COUNT(*) as total FROM admins').get() as { total: number };
    if (countRow.total > 0) {
      return null;
    }
    const result = db
      .prepare(
        `INSERT INTO admins (username, password_hash, display_name, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(username, passwordHash, displayName, now, now);
    return Number(result.lastInsertRowid);
  });

  const adminId = claimTx();
  if (adminId === null) {
    res.status(409).json({
      error: 'A conta administrativa inicial já foi configurada. Utilize o formulário de login.',
    });
    return;
  }

  recordAuditLog(username, 'admin_setup', null, 'Conta administrativa inicial criada.');
  const session = createSession(adminId);

  res.status(201).json({
    token: session.token,
    expiresAt: session.expiresAt,
    admin: {
      id: adminId,
      username,
      displayName,
      isEnvManaged: false,
    },
  });
});

// Admin Login
apiRouter.post('/admin/auth/login', loginLimiter, (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Credenciais inválidas.' });
    return;
  }

  const admin = verifyAdminCredentials(parsed.data.username, parsed.data.password);
  if (!admin) {
    res.status(401).json({ error: 'Utilizador ou palavra-passe incorretos.' });
    return;
  }

  const session = createSession(admin.id);
  const envCfg = getEnvAdminConfig();
  recordAuditLog(admin.username, 'admin_login', null, 'Sessão administrativa iniciada.');

  res.json({
    token: session.token,
    expiresAt: session.expiresAt,
    admin: {
      id: admin.id,
      username: admin.username,
      displayName: admin.display_name,
      isEnvManaged: Boolean(
        envCfg && envCfg.username.toLowerCase() === admin.username.toLowerCase(),
      ),
    },
  });
});

// Protected Admin Routes
apiRouter.use('/admin', requireAdminAuth);

apiRouter.post('/admin/auth/logout', (req: AuthenticatedRequest, res: Response) => {
  if (req.sessionToken) {
    revokeSessionByToken(req.sessionToken);
  }
  if (req.admin) {
    recordAuditLog(req.admin.username, 'admin_logout', null, 'Sessão encerrada com segurança.');
  }
  res.json({ ok: true });
});

apiRouter.get('/admin/auth/me', (req: AuthenticatedRequest, res: Response) => {
  res.json({ admin: req.admin });
});

apiRouter.post('/admin/auth/password', (req: AuthenticatedRequest, res: Response) => {
  if (!req.admin) {
    res.status(401).json({ error: 'Não autenticado.' });
    return;
  }
  if (req.admin.isEnvManaged) {
    res.status(400).json({
      error:
        'Esta palavra-passe é gerida pela variável de ambiente ADMIN_PASSWORD do servidor. Atualize-a nas configurações de hospedagem.',
    });
    return;
  }

  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const currentAdmin = db
    .prepare('SELECT id, password_hash FROM admins WHERE id = ?')
    .get(req.admin.id) as { id: number; password_hash: string } | undefined;

  if (!currentAdmin || !verifyPassword(parsed.data.currentPassword, currentAdmin.password_hash)) {
    res.status(401).json({ error: 'A palavra-passe atual está incorreta.' });
    return;
  }

  const now = new Date().toISOString();
  db.prepare('UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?').run(
    hashPassword(parsed.data.newPassword),
    now,
    req.admin.id,
  );

  // Invalidate all other sessions except current
  if (req.sessionToken) {
    const keepHash = crypto.createHash('sha256').update(req.sessionToken).digest('hex');
    db.prepare('DELETE FROM sessions WHERE admin_id = ? AND token_hash != ?').run(
      req.admin.id,
      keepHash,
    );
  }

  recordAuditLog(req.admin.username, 'password_changed', null, 'Palavra-passe atualizada.');
  res.json({ ok: true });
});

apiRouter.get('/admin/stats', (_req: AuthenticatedRequest, res: Response) => {
  const counts = db
    .prepare(
      `SELECT
         COUNT(*) as total,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
         SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) as approved,
         SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
         SUM(CASE WHEN previous_clan = 1 THEN 1 ELSE 0 END) as fromPreviousClan,
         SUM(CASE WHEN knows_member = 1 THEN 1 ELSE 0 END) as knowsMember
       FROM applications`,
    )
    .get() as {
    total: number;
    pending: number | null;
    approved: number | null;
    rejected: number | null;
    fromPreviousClan: number | null;
    knowsMember: number | null;
  };

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayRow = db
    .prepare('SELECT COUNT(*) as today FROM applications WHERE created_at LIKE ?')
    .get(`${todayPrefix}%`) as { today: number };

  res.json({
    total: counts.total,
    pending: counts.pending ?? 0,
    approved: counts.approved ?? 0,
    rejected: counts.rejected ?? 0,
    today: todayRow.today,
    fromPreviousClan: counts.fromPreviousClan ?? 0,
    knowsMember: counts.knowsMember ?? 0,
  });
});

apiRouter.get('/admin/applications/export/csv', (req: AuthenticatedRequest, res: Response) => {
  const statusParam = typeof req.query.status === 'string' ? req.query.status : 'all';
  const whereClause =
    statusParam === 'pending' || statusParam === 'approved' || statusParam === 'rejected'
      ? 'WHERE status = ?'
      : '';
  const rows = (
    whereClause
      ? db.prepare(`SELECT * FROM applications ${whereClause} ORDER BY created_at DESC`).all(statusParam)
      : db.prepare('SELECT * FROM applications ORDER BY created_at DESC').all()
  ) as ApplicationRow[];

  const header = [
    'Protocolo',
    'Estado',
    'Nome Completo',
    'Username',
    'Idade',
    'Cidade',
    'Clã Anterior',
    'Qual Clã',
    'Motivação',
    'Recomendado Por',
    'Conhece Membro',
    'Membros Conhecidos',
    'Observações Administrativas',
    'Analisado Por',
    'Data de Submissão',
    'Data de Revisão',
  ].map(csvCell);

  const lines = [header.join(',')];
  for (const row of rows) {
    lines.push(
      [
        row.protocol,
        row.status,
        row.full_name,
        row.username,
        row.age,
        row.city,
        row.previous_clan === 1 ? 'Sim' : 'Não',
        row.previous_clan_name,
        row.reason,
        row.recommended_by,
        row.knows_member === 1 ? 'Sim' : 'Não',
        row.knows_member_details,
        row.admin_notes,
        row.reviewed_by || '',
        row.created_at,
        row.reviewed_at || '',
      ]
        .map(csvCell)
        .join(','),
    );
  }

  if (req.admin) {
    recordAuditLog(
      req.admin.username,
      'export_csv',
      null,
      `Exportação de ${rows.length} registo(s) (filtro: ${statusParam}).`,
    );
  }

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="vanderbilt-candidaturas.csv"');
  res.send(`\uFEFF${lines.join('\n')}`);
});

apiRouter.get('/admin/applications', (req: AuthenticatedRequest, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 100) : '';
  const status = typeof req.query.status === 'string' ? req.query.status.trim() : 'all';
  const page = Math.max(1, Number.parseInt(String(req.query.page || '1'), 10) || 1);
  const limit = Math.max(1, Math.min(100, Number.parseInt(String(req.query.limit || '50'), 10) || 50));
  const offset = (page - 1) * limit;

  const conditions: string[] = [];
  const params: Array<string | number> = [];

  if (status === 'pending' || status === 'approved' || status === 'rejected') {
    conditions.push('status = ?');
    params.push(status);
  }

  if (search.length > 0) {
    const pattern = `%${search}%`;
    conditions.push('(full_name LIKE ? OR username LIKE ? OR protocol LIKE ? OR city LIKE ?)');
    params.push(pattern, pattern, pattern, pattern);
  }

  const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM applications ${whereSql}`)
    .get(...params) as { total: number };

  const rows = db
    .prepare(
      `SELECT * FROM applications ${whereSql} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    )
    .all(...params, limit, offset) as ApplicationRow[];

  res.json({
    applications: rows.map(formatApplication),
    total: totalRow.total,
    page,
    limit,
  });
});

apiRouter.get('/admin/applications/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  if (!Number.isFinite(id) || id <= 0) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }

  const row = db.prepare('SELECT * FROM applications WHERE id = ?').get(id) as
    | ApplicationRow
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Candidatura não encontrada.' });
    return;
  }

  res.json({ application: formatApplication(row) });
});

apiRouter.patch('/admin/applications/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  if (!Number.isFinite(id) || id <= 0) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }

  const parsed = updateApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos.' });
    return;
  }

  const existing = db.prepare('SELECT * FROM applications WHERE id = ?').get(id) as
    | ApplicationRow
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Candidatura não encontrada.' });
    return;
  }

  const nextStatus = parsed.data.status ?? existing.status;
  const nextNotes =
    parsed.data.adminNotes !== undefined ? parsed.data.adminNotes : existing.admin_notes;
  const statusChanged = nextStatus !== existing.status;
  const now = new Date().toISOString();
  const reviewedBy = statusChanged ? req.admin?.username || null : existing.reviewed_by;
  const reviewedAt = statusChanged ? now : existing.reviewed_at;

  db.prepare(
    `UPDATE applications
     SET status = ?, admin_notes = ?, reviewed_by = ?, reviewed_at = ?, updated_at = ?
     WHERE id = ?`,
  ).run(nextStatus, nextNotes, reviewedBy, reviewedAt, now, id);

  if (req.admin) {
    recordAuditLog(
      req.admin.username,
      statusChanged ? `status_${nextStatus}` : 'notes_updated',
      existing.protocol,
      statusChanged ? `Estado alterado de ${existing.status} para ${nextStatus}.` : 'Observações atualizadas.',
    );
  }

  const updated = db.prepare('SELECT * FROM applications WHERE id = ?').get(id) as ApplicationRow;
  res.json({ application: formatApplication(updated) });
});

apiRouter.delete('/admin/applications/:id', (req: AuthenticatedRequest, res: Response) => {
  const id = Number.parseInt(String(req.params.id), 10);
  if (!Number.isFinite(id) || id <= 0) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }

  const existing = db
    .prepare('SELECT protocol FROM applications WHERE id = ?')
    .get(id) as { protocol: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Candidatura não encontrada.' });
    return;
  }

  db.prepare('DELETE FROM applications WHERE id = ?').run(id);
  if (req.admin) {
    recordAuditLog(req.admin.username, 'application_deleted', existing.protocol, 'Candidatura removida.');
  }

  res.json({ ok: true });
});
