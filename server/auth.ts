import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';
import { db, pruneExpiredSessions } from './db.ts';
import type { AdminRow } from './db.ts';

const SCRYPT_KEYLEN = 64;
const SESSION_TTL_HOURS = Math.max(
  1,
  Math.min(168, Number.parseInt(process.env.SESSION_TTL_HOURS || '24', 10) || 24),
);

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) {
    return false;
  }
  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function getEnvAdminConfig(): { username: string; password: string } | null {
  const password = process.env.ADMIN_PASSWORD;
  if (!password || password.trim().length === 0) {
    return null;
  }
  const username = (process.env.ADMIN_USERNAME || 'vanderbilt_admin').trim();
  return { username, password };
}

export function syncEnvAdminAccount(): void {
  const envConfig = getEnvAdminConfig();
  if (!envConfig) {
    return;
  }
  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT id, password_hash FROM admins WHERE username = ?')
    .get(envConfig.username) as { id: number; password_hash: string } | undefined;

  if (!existing) {
    db.prepare(
      `INSERT INTO admins (username, password_hash, display_name, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?)`,
    ).run(envConfig.username, hashPassword(envConfig.password), 'Liderança Vanderbilt', now, now);
    return;
  }

  // Always keep env-configured admin password authoritative across restarts
  if (!verifyPassword(envConfig.password, existing.password_hash)) {
    db.prepare('UPDATE admins SET password_hash = ?, updated_at = ? WHERE id = ?').run(
      hashPassword(envConfig.password),
      now,
      existing.id,
    );
    db.prepare('DELETE FROM sessions WHERE admin_id = ?').run(existing.id);
  }
}

export function getAdminCount(): number {
  const row = db.prepare('SELECT COUNT(*) as total FROM admins').get() as { total: number };
  return row.total;
}

export function createSession(adminId: number): { token: string; expiresAt: string } {
  pruneExpiredSessions();
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000).toISOString();

  db.prepare(
    `INSERT INTO sessions (token_hash, admin_id, expires_at, created_at)
     VALUES (?, ?, ?, ?)`,
  ).run(tokenHash, adminId, expiresAt, now.toISOString());

  return { token, expiresAt };
}

export function revokeSessionByToken(token: string): void {
  const tokenHash = hashSessionToken(token);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length >= 16 ? token : null;
}

export interface AuthenticatedAdmin {
  id: number;
  username: string;
  displayName: string;
  isEnvManaged: boolean;
}

export interface AuthenticatedRequest extends Request {
  admin?: AuthenticatedAdmin;
  sessionToken?: string;
}

export function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Sessão não autenticada. Faça login para continuar.' });
    return;
  }

  const tokenHash = hashSessionToken(token);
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

  if (!row || row.expires_at <= new Date().toISOString()) {
    if (row) {
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
    }
    res.status(401).json({ error: 'A sessão expirou. Inicie sessão novamente.' });
    return;
  }

  const envConfig = getEnvAdminConfig();
  const isEnvManaged = Boolean(
    envConfig && envConfig.username.toLowerCase() === row.username.toLowerCase(),
  );

  req.admin = {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    isEnvManaged,
  };
  req.sessionToken = token;
  next();
}

export function verifyAdminCredentials(username: string, password: string): AdminRow | null {
  const envConfig = getEnvAdminConfig();
  if (envConfig && envConfig.username.toLowerCase() === username.toLowerCase()) {
    const envMatches = (() => {
      const a = Buffer.from(password);
      const b = Buffer.from(envConfig.password);
      if (a.length !== b.length) return false;
      return crypto.timingSafeEqual(a, b);
    })();
    if (!envMatches) {
      return null;
    }
    syncEnvAdminAccount();
  }

  const admin = db
    .prepare(
      'SELECT id, username, password_hash, display_name, created_at, updated_at FROM admins WHERE username = ?',
    )
    .get(username) as AdminRow | undefined;

  if (!admin) {
    // Perform dummy scrypt verification to reduce username enumeration timing side-channel
    verifyPassword(password, `scrypt$${'00'.repeat(16)}$${'00'.repeat(SCRYPT_KEYLEN)}`);
    return null;
  }

  if (!verifyPassword(password, admin.password_hash)) {
    return null;
  }
  return admin;
}
