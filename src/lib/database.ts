import Database from "better-sqlite3";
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
  reviews_json: string;
  report_json: string | null;
  error: string | null;
};

type DatabaseGlobal = typeof globalThis & {
  coffeeReviewDatabase?: Database.Database;
};

function openDatabase(): Database.Database {
  const configuredPath = process.env.DATABASE_PATH;
  if (configuredPath && !isAbsolute(configuredPath)) {
    throw new Error("DATABASE_PATH must be an absolute path.");
  }
  const databasePath =
    configuredPath ?? join(process.cwd(), "data", "coffee-insights.sqlite");

  mkdirSync(dirname(databasePath), { recursive: true });

  const globalDatabase = globalThis as DatabaseGlobal;
  if (!globalDatabase.coffeeReviewDatabase) {
    globalDatabase.coffeeReviewDatabase = new Database(databasePath);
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

function toBatch(row: BatchRow): BatchRecord {
  const reviewsValue: unknown = JSON.parse(row.reviews_json);
  const reviews = reviewInputSchema.array().parse(reviewsValue);
  const reportValue: unknown = row.report_json ? JSON.parse(row.report_json) : null;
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

export function createBatch(
  submission: BatchSubmission,
  createdBy: string,
): BatchRecord {
  const db = openDatabase();
  const id = randomUUID();
  const createdAt = new Date().toISOString();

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

  const batch = getBatch(id);
  if (!batch) {
    throw new Error("The new review batch could not be loaded.");
  }
  return batch;
}

export function getBatch(id: string): BatchRecord | null {
  const row = openDatabase()
    .prepare("SELECT * FROM batches WHERE id = ?")
    .get(id) as BatchRow | undefined;
  return row ? toBatch(row) : null;
}

export function listBatches(): BatchRecord[] {
  const rows = openDatabase()
    .prepare("SELECT * FROM batches ORDER BY created_at DESC")
    .all() as BatchRow[];
  return rows.map(toBatch);
}

export function setBatchStatus(
  id: string,
  status: BatchStatus,
  error: string | null = null,
): void {
  openDatabase()
    .prepare(`
      UPDATE batches
      SET status = ?, error = ?,
          analysis_started_at = CASE WHEN ? = 'failed' THEN NULL ELSE analysis_started_at END
      WHERE id = ?
    `)
    .run(status, error, status, id);
}

export function claimBatchAnalysis(id: string): boolean {
  const staleBefore = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const result = openDatabase()
    .prepare(`
      UPDATE batches
      SET status = 'processing', error = NULL, analysis_started_at = ?
      WHERE id = ? AND (
        status = 'failed' OR
        (status = 'processing' AND (
          analysis_started_at IS NULL OR analysis_started_at < ?
        ))
      )
    `)
    .run(new Date().toISOString(), id, staleBefore);
  return result.changes === 1;
}

export function saveBatchReport(id: string, report: ReviewReport): void {
  openDatabase()
    .prepare(`
      UPDATE batches
      SET status = 'complete', report_json = ?, error = NULL, analysis_started_at = NULL
      WHERE id = ?
    `)
    .run(JSON.stringify(report), id);
}
