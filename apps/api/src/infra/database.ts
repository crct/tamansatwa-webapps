import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from '../db/schema.js';
import { getEnv } from './env.js';

export type DrizzleDb = BetterSQLite3Database<typeof schema>;

export interface DatabaseBundle {
  sqlite: Database.Database;
  db: DrizzleDb;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const DEFAULT_MIGRATIONS_DIR = path.resolve(__dirname, '../../drizzle');

export function createSqliteBundle(dbPath: string): DatabaseBundle {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(path.resolve(dbPath));
    fs.mkdirSync(dir, { recursive: true });
  }
  const sqlite = new Database(dbPath);
  sqlite.pragma('foreign_keys = ON');
  if (dbPath !== ':memory:') {
    sqlite.pragma('journal_mode = WAL');
  }
  try {
    const cols = sqlite.prepare("PRAGMA table_info('users')").all() as Array<{ name: string }>;
    if (cols.length > 0) {
      for (const col of ['avatar_url', 'address', 'location_note', 'bio', 'lat', 'lng', 'favorites_json', 'cart_json', 'preferences_json']) {
        if (!cols.some((c) => c.name === col)) {
          sqlite.exec(`ALTER TABLE users ADD COLUMN ${col} TEXT;`);
        }
      }
    }
    const bannerCols = sqlite.prepare("PRAGMA table_info('banners')").all() as Array<{ name: string }>;
    if (bannerCols.length > 0 && !bannerCols.some((c) => c.name === 'popup_frequency')) {
      sqlite.exec("ALTER TABLE banners ADD COLUMN popup_frequency TEXT NOT NULL DEFAULT '[\"every_visit\"]';");
    }
    const listingCols = sqlite.prepare("PRAGMA table_info('listings')").all() as Array<{ name: string }>;
    if (listingCols.length > 0 && !listingCols.some((c) => c.name === 'rejection_reason')) {
      sqlite.exec('ALTER TABLE listings ADD COLUMN rejection_reason TEXT;');
    }
    if (listingCols.length > 0 && !listingCols.some((c) => c.name === 'user_dismissed_at')) {
      sqlite.exec('ALTER TABLE listings ADD COLUMN user_dismissed_at TEXT;');
    }
  } catch {
    // Ignore when users/banners table has not been migrated yet
  }
  const db = drizzle(sqlite, { schema });
  return { sqlite, db };
}

export function runMigrations(
  sqlite: Database.Database,
  migrationsDir: string = DEFAULT_MIGRATIONS_DIR
): string[] {
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS __migrations (
      name TEXT PRIMARY KEY,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = sqlite.prepare('SELECT name FROM __migrations').all() as Array<{ name: string }>;
  const applied = new Set(appliedRows.map((r) => r.name));

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  const newlyApplied: string[] = [];
  const insertStmt = sqlite.prepare('INSERT INTO __migrations (name, applied_at) VALUES (?, ?)');

  for (const file of files) {
    if (applied.has(file)) {
      continue;
    }
    const sqlContent = fs.readFileSync(path.join(migrationsDir, file), 'utf-8');
    const tx = sqlite.transaction(() => {
      sqlite.exec(sqlContent);
      insertStmt.run(file, new Date().toISOString());
    });
    tx();
    newlyApplied.push(file);
  }

  return newlyApplied;
}

let activeBundle: DatabaseBundle | null = null;

export function getDatabaseBundle(): DatabaseBundle {
  if (!activeBundle) {
    const env = getEnv();
    activeBundle = createSqliteBundle(env.DATABASE_PATH);
  }
  return activeBundle;
}

export function setDatabaseBundle(bundle: DatabaseBundle | null): void {
  activeBundle = bundle;
}

export function closeDatabaseBundle(): void {
  if (activeBundle) {
    activeBundle.sqlite.close();
    activeBundle = null;
  }
}
