import type Database from "better-sqlite3";
import { neon } from "@neondatabase/serverless";
import { mkdirSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { randomUUID } from "node:crypto";
import { reportSchema, reviewInputSchema } from "@/lib/domain";
import type {
  BatchRecord,
  BatchStatus,
  BatchSubmission,
  ReviewReport,
} from "@/lib/domain";

type BatchRow = {
  id: string;
  title: string;
  product: string | null;
  source: string | null;
  created_by: string;
  created_at: string;
  status: BatchStatus;
  analysis_started_at: string | null;
  reviews_json: unknown;
  report_json: unknown;
  error: string | null;
};

type DatabaseGlobal = typeof globalThis & {
  coffeeReviewDatabase?: Database.Database;
  coffeeReviewNeonSchemaPromise?: Promise<void>;
};

function parseJson(value: unknown): unknown {
  return typeof value === "string" ? JSON.parse(value) : value;
}

function toBatch(row: BatchRow): BatchRecord {
  const reviews = reviewInputSchema.array().parse(parseJson(row.reviews_json));
  const reportValue = row.report_json ? parseJson(row.report_json) : null;
  const report = reportValue === null ? null : reportSchema.parse(reportValue);

  return {
    id: row.id,
    title: row.title,
    product: row.product,
    source: row.source,
    createdBy: row.created_by,
    createdAt: row.created_at,
    status: row.status,
    reviews,
    report,
    error: row.error,
  };
}

async function openSqliteDatabase(): Promise<Database.Database> {
  const configuredPath = process.env.DATABASE_PATH;
  if (configuredPath && !isAbsolute(configuredPath)) {
    throw new Error("DATABASE_PATH must be an absolute path.");
  }
  const databasePath =
    configuredPath ?? join(process.cwd(), "data", "coffee-insights.sqlite");

  mkdirSync(dirname(databasePath), { recursive: true });

  const globalDatabase = globalThis as DatabaseGlobal;
  if (!globalDatabase.coffeeReviewDatabase) {
    const { default: SqliteDatabase } = await import("better-sqlite3");
    globalDatabase.coffeeReviewDatabase = new SqliteDatabase(databasePath);
    globalDatabase.coffeeReviewDatabase.pragma("journal_mode = WAL");
    globalDatabase.coffeeReviewDatabase.exec(`
      CREATE TABLE IF NOT EXISTS batches (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        product TEXT,
        source TEXT,
        created_by TEXT NOT NULL,
        created_at TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('processing', 'complete', 'failed')),
        analysis_started_at TEXT,
        reviews_json TEXT NOT NULL,
        report_json TEXT,
        error TEXT
      );
      CREATE INDEX IF NOT EXISTS batches_created_at_idx ON batches(created_at DESC);
    `);
    const columns = globalDatabase.coffeeReviewDatabase
      .prepare("PRAGMA table_info(batches)")
      .all() as Array<{ name: string }>;
    if (!columns.some((column) => column.name === "analysis_started_at")) {
      globalDatabase.coffeeReviewDatabase.exec(
        "ALTER TABLE batches ADD COLUMN analysis_started_at TEXT",
      );
    }
  }

  return globalDatabase.coffeeReviewDatabase;
}

function neonSql() {
  const connectionString =
    process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not configured.");
  }
  return neon(connectionString);
}

function usesNeon(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);
}

async function ensureNeonSchema(): Promise<void> {
  const globalDatabase = globalThis as DatabaseGlobal;
  if (!globalDatabase.coffeeReviewNeonSchemaPromise) {
    globalDatabase.coffeeReviewNeonSchemaPromise = (async () => {
      const sql = neonSql();
      await sql`
        CREATE TABLE IF NOT EXISTS batches (
          id TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          product TEXT,
          source TEXT,
          created_by TEXT NOT NULL,
          created_at TEXT NOT NULL,
          status TEXT NOT NULL CHECK (status IN ('processing', 'complete', 'failed')),
          analysis_started_at TEXT,
          reviews_json JSONB NOT NULL,
          report_json JSONB,
          error TEXT
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS batches_created_at_idx
        ON batches(created_at DESC)
      `;
    })();
  }
  await globalDatabase.coffeeReviewNeonSchemaPromise;
}

export async function createBatch(
  submission: BatchSubmission,
  createdBy: string,
): Promise<BatchRecord> {
  const id = randomUUID();
  const createdAt = new Date().toISOString();

  if (usesNeon()) {
    await ensureNeonSchema();
    const sql = neonSql();
    await sql`
      INSERT INTO batches (
        id, title, product, source, created_by, created_at, status, reviews_json
      )
      VALUES (
        ${id}, ${submission.title}, ${submission.product || null},
        ${submission.source || null}, ${createdBy}, ${createdAt},
        'processing', ${JSON.stringify(submission.reviews)}::jsonb
      )
    `;
  } else {
    const db = await openSqliteDatabase();
    db.prepare(`
      INSERT INTO batches (id, title, product, source, created_by, created_at, status, reviews_json)
      VALUES (@id, @title, @product, @source, @createdBy, @createdAt, 'processing', @reviews)
    `).run({
      id,
      title: submission.title,
      product: submission.product || null,
      source: submission.source || null,
      createdBy,
      createdAt,
      reviews: JSON.stringify(submission.reviews),
    });
  }

  const batch = await getBatch(id);
  if (!batch) {
    throw new Error("The new review batch could not be loaded.");
  }
  return batch;
}

export async function getBatch(id: string): Promise<BatchRecord | null> {
  if (usesNeon()) {
    await ensureNeonSchema();
    const sql = neonSql();
    const rows = await sql`
      SELECT * FROM batches WHERE id = ${id}
    `;
    const row = rows[0] as BatchRow | undefined;
    return row ? toBatch(row) : null;
  }

  const db = await openSqliteDatabase();
  const row = db
    .prepare("SELECT * FROM batches WHERE id = ?")
    .get(id) as BatchRow | undefined;
  return row ? toBatch(row) : null;
}

export async function listBatches(): Promise<BatchRecord[]> {
  if (usesNeon()) {
    await ensureNeonSchema();
    const sql = neonSql();
    const rows = await sql`
      SELECT * FROM batches ORDER BY created_at DESC
    `;
    return (rows as BatchRow[]).map(toBatch);
  }

  const db = await openSqliteDatabase();
  const rows = db
    .prepare("SELECT * FROM batches ORDER BY created_at DESC")
    .all() as BatchRow[];
  return rows.map(toBatch);
}

export async function setBatchStatus(
  id: string,
  status: BatchStatus,
  error: string | null = null,
): Promise<void> {
  if (usesNeon()) {
    await ensureNeonSchema();
    const sql = neonSql();
    await sql`
      UPDATE batches
      SET status = ${status},
          error = ${error},
          analysis_started_at = CASE
            WHEN ${status} = 'failed' THEN NULL
            ELSE analysis_started_at
          END
      WHERE id = ${id}
    `;
    return;
  }

  const db = await openSqliteDatabase();
  db.prepare(`
    UPDATE batches
    SET status = ?, error = ?,
        analysis_started_at = CASE WHEN ? = 'failed' THEN NULL ELSE analysis_started_at END
    WHERE id = ?
  `).run(status, error, status, id);
}

export async function claimBatchAnalysis(id: string): Promise<boolean> {
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const startedAt = new Date().toISOString();

  if (usesNeon()) {
    await ensureNeonSchema();
    const sql = neonSql();
    const rows = await sql`
      UPDATE batches
      SET status = 'processing', error = NULL, analysis_started_at = ${startedAt}
      WHERE id = ${id} AND (
        status = 'failed' OR
        (status = 'processing' AND (
          analysis_started_at IS NULL OR analysis_started_at < ${staleBefore}
        ))
      )
      RETURNING id
    `;
    return rows.length === 1;
  }

  const db = await openSqliteDatabase();
  const result = db.prepare(`
    UPDATE batches
    SET status = 'processing', error = NULL, analysis_started_at = ?
    WHERE id = ? AND (
      status = 'failed' OR
      (status = 'processing' AND (
        analysis_started_at IS NULL OR analysis_started_at < ?
      ))
    )
  `).run(startedAt, id, staleBefore);
  return result.changes === 1;
}

export async function saveBatchReport(
  id: string,
  report: ReviewReport,
): Promise<void> {
  const reportJson = JSON.stringify(report);
  if (usesNeon()) {
    await ensureNeonSchema();
    const sql = neonSql();
    await sql`
      UPDATE batches
      SET status = 'complete', report_json = ${reportJson}::jsonb,
          error = NULL, analysis_started_at = NULL
      WHERE id = ${id}
    `;
    return;
  }

  const db = await openSqliteDatabase();
  db.prepare(`
    UPDATE batches
    SET status = 'complete', report_json = ?, error = NULL, analysis_started_at = NULL
    WHERE id = ?
  `).run(reportJson, id);
}
