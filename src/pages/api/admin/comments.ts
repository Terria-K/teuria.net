import type { APIRoute } from "astro";
import { getCfEnv } from "../../../utils/cf";

export const prerender = false;

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store"
    }
  });
}

function isAuthorized(request: Request, secret: string): boolean {
  const header = request.headers.get("Authorization") || "";
  const prefix = "Bearer ";
  if (!header.startsWith(prefix)) return false;
  const token = header.slice(prefix.length).trim();
  if (token.length !== secret.length) return false;
  let diff = 0;
  for (let i = 0; i < token.length; i++) {
    diff |= token.charCodeAt(i) ^ secret.charCodeAt(i);
  }
  return diff === 0;
}

async function ensureCommentTable(db: D1Database) {
  await db.batch([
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
}

export const GET: APIRoute = async ({ request }) => {
  const env = await getCfEnv();
  if (!env?.TeuriaDB || !env?.COMMISSIONS_TOKEN) {
    return json({ error: "Comments admin API not configured" }, 503);
  }
  if (!isAuthorized(request, env.COMMISSIONS_TOKEN)) {
    return json({ error: "Unauthorized" }, 401);
  }

  await ensureCommentTable(env.TeuriaDB);

  const { results } = await env.TeuriaDB.prepare(
    `SELECT id, artwork_id AS artworkId, author, body, up, down, created_at AS createdAt, deleted
     FROM artwork_comments
     ORDER BY created_at DESC
     LIMIT 300`
  ).all<Record<string, unknown>>();

  const comments = (results ?? []).map((r) => ({
    ...r,
    deleted: Boolean(r.deleted)
  }));

  return json({ comments });
};

export const PATCH: APIRoute = async ({ request }) => {
  const env = await getCfEnv();
  if (!env?.TeuriaDB || !env?.COMMISSIONS_TOKEN) {
    return json({ error: "Comments admin API not configured" }, 503);
  }
  if (!isAuthorized(request, env.COMMISSIONS_TOKEN)) {
    return json({ error: "Unauthorized" }, 401);
  }

  let payload: { id?: unknown; deleted?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const id = typeof payload.id === "string" ? payload.id.trim() : "";
  if (!id || id.length > 64 || typeof payload.deleted !== "boolean") {
    return json({ error: "Provide id and deleted boolean" }, 400);
  }

  await ensureCommentTable(env.TeuriaDB);

  await env.TeuriaDB.prepare("UPDATE artwork_comments SET deleted = ?1 WHERE id = ?2")
    .bind(payload.deleted ? 1 : 0, id)
    .run();

  const updated = await env.TeuriaDB.prepare("SELECT id, deleted FROM artwork_comments WHERE id = ?1")
    .bind(id)
    .first<{ id: string; deleted: number }>();

  if (!updated) return json({ error: "Comment not found" }, 404);
  return json({ id: updated.id, deleted: Boolean(updated.deleted) });
};

export const DELETE: APIRoute = async ({ request, url }) => {
  const env = await getCfEnv();
  if (!env?.TeuriaDB || !env?.COMMISSIONS_TOKEN) {
    return json({ error: "Comments admin API not configured" }, 503);
  }
  if (!isAuthorized(request, env.COMMISSIONS_TOKEN)) {
    return json({ error: "Unauthorized" }, 401);
  }

  const id = (url.searchParams.get("id") || "").trim();
  if (!id || id.length > 64) {
    return json({ error: "Invalid id" }, 400);
  }

  await ensureCommentTable(env.TeuriaDB);
  await env.TeuriaDB.prepare("DELETE FROM artwork_comments WHERE id = ?1").bind(id).run();
  return json({ deleted: id });
};
