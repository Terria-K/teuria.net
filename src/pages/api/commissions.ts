import type { APIRoute } from "astro";
import { getCfEnv } from "../../utils/cf";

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

async function ensureColumns(db: D1Database) {
  const { results } = await db.prepare("PRAGMA table_info(commissions)").all<{ name: string }>();
  const cols = new Set((results ?? []).map((r) => r.name));
  if (!cols.has("category")) await db.prepare("ALTER TABLE commissions ADD COLUMN category TEXT NOT NULL DEFAULT 'Art'").run();
  if (!cols.has("additional_description")) await db.prepare("ALTER TABLE commissions ADD COLUMN additional_description TEXT NOT NULL DEFAULT ''").run();
  if (!cols.has("tags")) await db.prepare("ALTER TABLE commissions ADD COLUMN tags TEXT NOT NULL DEFAULT ''").run();
  if (!cols.has("specs")) await db.prepare("ALTER TABLE commissions ADD COLUMN specs TEXT NOT NULL DEFAULT ''").run();
  if (!cols.has("created_at")) await db.prepare("ALTER TABLE commissions ADD COLUMN created_at INTEGER").run();
  if (!cols.has("finished")) await db.prepare("ALTER TABLE commissions ADD COLUMN finished INTEGER NOT NULL DEFAULT 0").run();
  if (!cols.has("paid")) await db.prepare("ALTER TABLE commissions ADD COLUMN paid INTEGER NOT NULL DEFAULT 0").run();
}

export const GET: APIRoute = async ({ request }) => {
  const env = await getCfEnv();
  if (!env?.TeuriaDB || !env?.COMMISSIONS_TOKEN) {
    return json({ error: "Commissions API not configured" }, 503);
  }
  if (!isAuthorized(request, env.COMMISSIONS_TOKEN)) {
    return json({ error: "Unauthorized" }, 401);
  }

  await ensureColumns(env.TeuriaDB);

  const { results } = await env.TeuriaDB.prepare(
    `SELECT id, title, description, contact, platform, payment, reference, size,
            category, additional_description AS additionalDescription, tags, specs,
            created_at AS createdAt, finished, paid
     FROM commissions
     ORDER BY COALESCE(created_at, 0) DESC, id DESC
     LIMIT 200`
  ).all<Record<string, unknown>>();

  const commissions = (results ?? []).map((row) => ({
    ...row,
    finished: Boolean(row.finished),
    paid: Boolean(row.paid)
  }));

  return json({ commissions });
};

export const PATCH: APIRoute = async ({ request }) => {
  const env = await getCfEnv();
  if (!env?.TeuriaDB || !env?.COMMISSIONS_TOKEN) {
    return json({ error: "Commissions API not configured" }, 503);
  }
  if (!isAuthorized(request, env.COMMISSIONS_TOKEN)) {
    return json({ error: "Unauthorized" }, 401);
  }

  let payload: { id?: unknown; finished?: unknown; paid?: unknown };
  try {
    payload = await request.json();
  } catch {
    return json({ error: "Invalid JSON" }, 400);
  }

  const id = typeof payload.id === "string" ? payload.id.trim() : "";
  if (!id || id.length > 64) {
    return json({ error: "Invalid id" }, 400);
  }

  const hasFinished = typeof payload.finished === "boolean";
  const hasPaid = typeof payload.paid === "boolean";
  if (!hasFinished && !hasPaid) {
    return json({ error: "Provide finished and/or paid boolean fields" }, 400);
  }

  await ensureColumns(env.TeuriaDB);

  const updates: string[] = [];
  const params: (number | string)[] = [];

  if (hasFinished) {
    params.push(payload.finished ? 1 : 0);
    updates.push(`finished = ?${params.length}`);
  }
  if (hasPaid) {
    params.push(payload.paid ? 1 : 0);
    updates.push(`paid = ?${params.length}`);
  }
  params.push(id);

  await env.TeuriaDB.prepare(`UPDATE commissions SET ${updates.join(", ")} WHERE id = ?${params.length}`)
    .bind(...params)
    .run();

  const updated = await env.TeuriaDB.prepare("SELECT id, finished, paid FROM commissions WHERE id = ?1")
    .bind(id)
    .first<{ id: string; finished: number; paid: number }>();

  if (!updated) {
    return json({ error: "Commission not found" }, 404);
  }

  return json({
    id: updated.id,
    finished: Boolean(updated.finished),
    paid: Boolean(updated.paid)
  });
};

export const DELETE: APIRoute = async ({ request, url }) => {
  const env = await getCfEnv();
  if (!env?.TeuriaDB || !env?.COMMISSIONS_TOKEN) {
    return json({ error: "Commissions API not configured" }, 503);
  }
  if (!isAuthorized(request, env.COMMISSIONS_TOKEN)) {
    return json({ error: "Unauthorized" }, 401);
  }

  const id = (url.searchParams.get("id") || "").trim();
  if (!id || id.length > 64) {
    return json({ error: "Invalid id" }, 400);
  }

  await env.TeuriaDB.prepare("DELETE FROM commissions WHERE id = ?1").bind(id).run();
  return json({ deleted: id });
};
