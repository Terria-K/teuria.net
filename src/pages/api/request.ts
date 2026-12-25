import type { APIRoute } from "astro";
import { ulidFactory } from "ulid-workers";
import { getCfEnv } from "../../utils/cf";

export const prerender = false;

const ALLOWED_CATEGORIES = new Set(["Art", "Website", "Modding", "Software"]);

let schemaReady = false;

async function ensureCommissionSchema(db: D1Database) {
  if (schemaReady) return;
  const { results } = await db.prepare("PRAGMA table_info(commissions)").all<{ name: string }>();
  const cols = new Set((results ?? []).map((r) => r.name));

  const alters: string[] = [];
  if (!cols.has("category")) alters.push("ALTER TABLE commissions ADD COLUMN category TEXT NOT NULL DEFAULT 'Art'");
  if (!cols.has("additional_description")) alters.push("ALTER TABLE commissions ADD COLUMN additional_description TEXT NOT NULL DEFAULT ''");
  if (!cols.has("tags")) alters.push("ALTER TABLE commissions ADD COLUMN tags TEXT NOT NULL DEFAULT ''");
  if (!cols.has("specs")) alters.push("ALTER TABLE commissions ADD COLUMN specs TEXT NOT NULL DEFAULT ''");
  if (!cols.has("created_at")) alters.push("ALTER TABLE commissions ADD COLUMN created_at INTEGER");

  for (const sql of alters) {
    await db.prepare(sql).run();
  }
  schemaReady = true;
}

export const POST: APIRoute = async ({ request }) => {
  const env = await getCfEnv();
  if (!env?.commission || !env?.TeuriaDB || !env?.TURNSTILE_KEY || !env?.SPICA) {
    return exit("In Development", false);
  }

  const commission = env.commission;
  const TeuriaDB = env.TeuriaDB;
  const enabled = await commission.get("enabled");
  if (enabled !== "true") {
    return exit("The commission request is currently closed, please come back later.", false);
  }

  const key = env.TURNSTILE_KEY;
  const formData = await request.formData();
  const token = formData.get("cf-turnstile-response");
  const ip = request.headers.get("CF-Connecting-IP");

  const result = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    body: JSON.stringify({
      secret: key,
      response: token,
      remoteip: ip
    }),
    method: "POST",
    headers: { "Content-Type": "application/json" }
  });

  const outcome = (await result.json()) satisfies { success: boolean };
  if (!outcome.success) {
    return exit("Captcha token is not valid!", false);
  }

  const rawCategory = getStr(formData, "category");
  const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : "Art";

  const platform = getStr(formData, "platform");
  const contactName = getStr(formData, "contactname");
  const title = getStr(formData, "title");
  const description = getStr(formData, "description");
  const additionalDesc = getStr(formData, "additionalDescription");
  const reference = getStr(formData, "reference");
  const payment = getStr(formData, "payment");
  const rawTags = getStr(formData, "tags");

  const tags = rawTags
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 8);

  if (contactName === "") {
    return exit(
      platform === "Discord"
        ? "Please provide your Discord username or Discord ID."
        : "Please provide your contact email.",
      false
    );
  }

  if (platform === "Email") {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(contactName)) {
      return exit("Invalid email format.", false);
    }
  } else {
    const discordRegex = /^[\w.]+$/;
    if (!discordRegex.test(contactName)) {
      return exit("Discord username should only contain letters, numbers, underscores, and periods.", false);
    }
  }

  if (title === "") {
    return exit("Please provide a title for your request.", false);
  }

  if (description === "") {
    return exit("Please provide the details of your request.", false);
  }

  let sizeSummary = "";
  let specsObj: Record<string, string | number> = {};

  if (category === "Art") {
    const size = getStr(formData, "size") || "Landscape";
    if (size === "Custom") {
      const width = Number(formData.get("width"));
      const height = Number(formData.get("height"));
      if (!Number.isFinite(width) || width < 512 || width > 2500) {
        return exit("The width must be between 512 and 2500 pixels.", false);
      }
      if (!Number.isFinite(height) || height < 512 || height > 2500) {
        return exit("The height must be between 512 and 2500 pixels.", false);
      }
      const w = Math.round(width);
      const h = Math.round(height);
      sizeSummary = `${w}x${h}`;
      specsObj = { mode: "Custom", width: w, height: h };
    } else {
      sizeSummary = size;
      specsObj = { mode: size };
    }
  } else if (category === "Website") {
    const scope = getStr(formData, "webScope") || "Unspecified Scope";
    const stack = getStr(formData, "webStack") || "Any Stack";
    sizeSummary = `Scope: ${scope} | Stack: ${stack}`;
    specsObj = { scope, stack };
  } else if (category === "Modding") {
    const game = getStr(formData, "modGame");
    const modType = getStr(formData, "modType") || "General Mod";
    if (!game) {
      return exit("Please specify the target game or engine for modding.", false);
    }
    sizeSummary = `Game: ${game} | Type: ${modType}`;
    specsObj = { game, type: modType };
  } else {
    const softPlatform = getStr(formData, "softPlatform") || "Desktop";
    const softLang = getStr(formData, "softLang") || "Any";
    sizeSummary = `Platform: ${softPlatform} | Lang: ${softLang}`;
    specsObj = { platform: softPlatform, language: softLang };
  }

  await ensureCommissionSchema(TeuriaDB);

  const ulid = ulidFactory();
  const createdAt = Date.now();

  await TeuriaDB.prepare(
    `INSERT INTO commissions
      (id, title, description, contact, platform, payment, reference, size, category, additional_description, tags, specs, created_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13)`
  )
    .bind(
      ulid(),
      title,
      description,
      contactName,
      platform,
      payment,
      reference,
      sizeSummary,
      category,
      additionalDesc,
      tags.join(","),
      JSON.stringify(specsObj),
      createdAt
    )
    .run();

  const discordPayload = {
    username: "Calling Card Terminal",
    avatar_url: "https://i.imgur.com/4M34hi2.png",
    embeds: [
      {
        title: `[${category}] ${title}`,
        color: category === "Art" ? 0x29c5ff : 0xff7100,
        description: description.slice(0, 1000),
        fields: [
          { name: "Category", value: category, inline: true },
          { name: "Payment", value: payment, inline: true },
          { name: "Contact", value: `${platform}: ${contactName}`, inline: true },
          { name: "Specs", value: sizeSummary, inline: false },
          ...(tags.length > 0 ? [{ name: "Tags", value: tags.map((t) => `#${t}`).join(" "), inline: false }] : []),
          ...(additionalDesc ? [{ name: "Extra Notes", value: additionalDesc.slice(0, 500), inline: false }] : []),
          ...(reference ? [{ name: "References", value: reference.slice(0, 500), inline: false }] : [])
        ]
      }
    ]
  };

  const discordUrl = "https://discord.com/api/webhooks/" + env.SPICA;
  const res = await fetch(discordUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(discordPayload)
  });

  if (res.ok) {
    return exit("Calling Card transmitted! Contact Teuria via Discord or Email for updates.", true);
  }

  return exit("Something went wrong sending your request. Please try again later.", false);
};

function getStr(formData: FormData, key: string): string {
  const val = formData.get(key);
  return typeof val === "string" ? val.trim() : "";
}

function exit(message: string, success: boolean) {
  return new Response(
    `<span class="${success ? "text-cosmic" : "text-solar"}">${message}</span>`,
    { status: success ? 200 : 400 }
  );
}
