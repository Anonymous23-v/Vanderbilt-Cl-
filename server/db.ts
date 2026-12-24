import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export interface ApplicationRow {
  id: number;
  protocol: string;
  full_name: string;
  username: string;
  age: number;
  city: string;
  previous_clan: number;
  previous_clan_name: string;
  reason: string;
  recommended_by: string;
  knows_member: number;
  knows_member_details: string;
  accepted_code_read: number;
  accepted_terms: number;
  status: ApplicationStatus;
  admin_notes: string;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminRow {
  id: number;
  username: string;
  password_hash: string;
  display_name: string;
  created_at: string;
  updated_at: string;
}

const rawDbPath = process.env.DATABASE_PATH?.trim() || './data/vanderbilt.sqlite';
const resolvedDbPath = path.isAbsolute(rawDbPath)
  ? rawDbPath
  : path.resolve(process.cwd(), rawDbPath);

const dbDir = path.dirname(resolvedDbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new Database(resolvedDbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('busy_timeout = 5000');

export function initDatabase(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      admin_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS applications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      protocol TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      username TEXT NOT NULL,
      age INTEGER NOT NULL CHECK(age >= 13 AND age <= 120),
      city TEXT NOT NULL,
      previous_clan INTEGER NOT NULL DEFAULT 0 CHECK(previous_clan IN (0, 1)),
      previous_clan_name TEXT NOT NULL DEFAULT '',
      reason TEXT NOT NULL,
      recommended_by TEXT NOT NULL DEFAULT '',
      knows_member INTEGER NOT NULL DEFAULT 0 CHECK(knows_member IN (0, 1)),
      knows_member_details TEXT NOT NULL DEFAULT '',
      accepted_code_read INTEGER NOT NULL CHECK(accepted_code_read = 1),
      accepted_terms INTEGER NOT NULL CHECK(accepted_terms = 1),
      status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'rejected')),
      admin_notes TEXT NOT NULL DEFAULT '',
      reviewed_by TEXT,
      reviewed_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_username TEXT NOT NULL,
      action TEXT NOT NULL,
      target_protocol TEXT,
      details TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);
    CREATE INDEX IF NOT EXISTS idx_applications_created_at ON applications(created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_applications_username ON applications(username);
    CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON sessions(expires_at);
  `);
}

export function getDatabasePath(): string {
  return resolvedDbPath;
}

export function recordAuditLog(
  adminUsername: string,
  action: string,
  targetProtocol: string | null,
  details: string,
): void {
  const stmt = db.prepare(`
    INSERT INTO audit_logs (admin_username, action, target_protocol, details, created_at)
    VALUES (?, ?, ?, ?, ?)
  `);
  stmt.run(adminUsername, action, targetProtocol, details.slice(0, 500), new Date().toISOString());
}

export function pruneExpiredSessions(): void {
  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(new Date().toISOString());
}
