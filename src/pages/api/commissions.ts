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
            created_at AS createdAt
     FROM commissions
     ORDER BY COALESCE(created_at, 0) DESC, id DESC
     LIMIT 200`
  ).all();

  return json({ commissions: results ?? [] });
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
