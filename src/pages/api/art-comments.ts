import type { APIRoute } from "astro";
import { ulidFactory } from "ulid-workers";
import { getCfEnv } from "../../utils/cf";

export const prerender = false;

let initialized = false;

async function getDb(): Promise<D1Database | undefined> {
  return (await getCfEnv())?.TeuriaDB;
}

async function ensureTables(db: D1Database) {
  if (initialized) return;
  await db.batch([
    db.prepare(
      "CREATE TABLE IF NOT EXISTS artwork_votes (artwork_id TEXT PRIMARY KEY, up INTEGER NOT NULL DEFAULT 0, down INTEGER NOT NULL DEFAULT 0)"
    ),
    db.prepare(
      "CREATE TABLE IF NOT EXISTS artwork_comments (id TEXT PRIMARY KEY, artwork_id TEXT NOT NULL, author TEXT NOT NULL, body TEXT NOT NULL, up INTEGER NOT NULL DEFAULT 0, down INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, deleted INTEGER NOT NULL DEFAULT 0)"
    ),
    db.prepare(
      "CREATE INDEX IF NOT EXISTS idx_artwork_comments_artwork_id ON artwork_comments (artwork_id, created_at DESC)"
    )
  ]);

  const { results } = await db.prepare("PRAGMA table_info(artwork_comments)").all<{ name: string }>();
  const cols = new Set((results ?? []).map((r) => r.name));
  if (!cols.has("deleted")) {
    await db.prepare("ALTER TABLE artwork_comments ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0").run();
  }

  initialized = true;
}

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

function validVote(v: unknown): v is -1 | 0 | 1 {
  return v === -1 || v === 0 || v === 1;
}

export const GET: APIRoute = async ({ url }) => {
  const db = await getDb();
  if (!db) return json({ error: "D1 unavailable" }, 503);

  const artworkId = (url.searchParams.get("artworkId") || "").trim();
  if (!artworkId || artworkId.length > 120) {
    return json({ error: "Invalid artworkId" }, 400);
  }

  await ensureTables(db);

  const voteRow = await db
    .prepare("SELECT up, down FROM artwork_votes WHERE artwork_id = ?1")
    .bind(artworkId)
    .first<{ up: number; down: number }>();

  const { results } = await db
    .prepare(
      "SELECT id, artwork_id AS artworkId, author, body, up, down, created_at AS createdAt, deleted FROM artwork_comments WHERE artwork_id = ?1 ORDER BY created_at DESC LIMIT 200"
    )
    .bind(artworkId)
    .all<{
      id: string;
      artworkId: string;
      author: string;
      body: string;
      up: number;
      down: number;
      createdAt: number;
      deleted: number;
    }>();

  const comments = (results ?? []).map((row) => {
    const isDeleted = Boolean(row.deleted);
    return {
      id: row.id,
      artworkId: row.artworkId,
      author: isDeleted ? "PHAN-SITE ADMIN" : row.author,
      body: isDeleted ? "--DELETED BY ADMIN--" : row.body,
      up: row.up,
      down: row.down,
      createdAt: row.createdAt,
      deleted: isDeleted
    };
  });

  return json({
    votes: { up: voteRow?.up ?? 0, down: voteRow?.down ?? 0 },
    comments
  });
};

export const POST: APIRoute = async ({ request }) => {
  const db = await getDb();
  if (!db) return json({ error: "D1 unavailable" }, 503);

  let payload: { artworkId?: unknown; author?: unknown; body?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const artworkId = typeof payload.artworkId === "string" ? payload.artworkId.trim() : "";
  const authorRaw = typeof payload.author === "string" ? payload.author.trim() : "";
  const body = typeof payload.body === "string" ? payload.body.trim() : "";

  if (!artworkId || artworkId.length > 120) {
    return json({ error: "Invalid artworkId" }, 400);
  }
  if (!body || body.length > 300) {
    return json({ error: "Comment must be 1–300 characters." }, 400);
  }

  const author = (authorRaw || "Phantom").slice(0, 32);
  const ulid = ulidFactory();
  const id = ulid();
  const createdAt = Date.now();

  await ensureTables(db);

  await db
    .prepare(
      "INSERT INTO artwork_comments (id, artwork_id, author, body, up, down, created_at, deleted) VALUES (?1, ?2, ?3, ?4, 0, 0, ?5, 0)"
    )
    .bind(id, artworkId, author, body, createdAt)
    .run();

  return json(
    {
      comment: { id, artworkId, author, body, up: 0, down: 0, createdAt, deleted: false }
    },
    201
  );
};

export const PATCH: APIRoute = async ({ request }) => {
  const db = await getDb();
  if (!db) return json({ error: "D1 unavailable" }, 503);

  let payload: { target?: unknown; id?: unknown; prevVote?: unknown; nextVote?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const target = payload.target;
  const id = typeof payload.id === "string" ? payload.id.trim() : "";
  const prevVote = payload.prevVote;
  const nextVote = payload.nextVote;

  if ((target !== "artwork" && target !== "comment") || !id || id.length > 120) {
    return json({ error: "Invalid vote target" }, 400);
  }
  if (!validVote(prevVote) || !validVote(nextVote)) {
    return json({ error: "Invalid vote value" }, 400);
  }

  const upDelta = (nextVote === 1 ? 1 : 0) - (prevVote === 1 ? 1 : 0);
  const downDelta = (nextVote === -1 ? 1 : 0) - (prevVote === -1 ? 1 : 0);

  await ensureTables(db);

  if (target === "artwork") {
    await db
      .prepare(
        `INSERT INTO artwork_votes (artwork_id, up, down)
         VALUES (?1, MAX(0, ?2), MAX(0, ?3))
         ON CONFLICT(artwork_id) DO UPDATE SET
           up = MAX(0, up + ?2),
           down = MAX(0, down + ?3)`
      )
      .bind(id, upDelta, downDelta)
      .run();

    const row = await db
      .prepare("SELECT up, down FROM artwork_votes WHERE artwork_id = ?1")
      .bind(id)
      .first<{ up: number; down: number }>();

    return json({ up: row?.up ?? 0, down: row?.down ?? 0 });
  }

  await db
    .prepare(
      "UPDATE artwork_comments SET up = MAX(0, up + ?1), down = MAX(0, down + ?2) WHERE id = ?3 AND deleted = 0"
    )
    .bind(upDelta, downDelta, id)
    .run();

  const row = await db
    .prepare("SELECT up, down FROM artwork_comments WHERE id = ?1")
    .bind(id)
    .first<{ up: number; down: number }>();

  if (!row) return json({ error: "Comment not found" }, 404);
  return json({ up: row.up, down: row.down });
};
