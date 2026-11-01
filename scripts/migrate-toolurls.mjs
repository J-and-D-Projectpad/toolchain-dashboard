// One-off admin migration: rewrite stale "/Tools/" tool URLs to "/tc/" in DocPouch
// config documents (type:0, subType:0) — the same documents the tools' self-heal fixes
// on load, but applied immediately for ALL tools from the server side.
//
// Usage (DRY RUN by default — only reports what would change):
//   DOCPOUCH_URL=https://docpouch.pantek.app ADMIN_PASSWORD=*** node migrate-toolurls.mjs
//
// Apply the changes:
//   DRY_RUN=false ADMIN_PASSWORD=*** node migrate-toolurls.mjs
//
// Optional: also scan EVERY document (not just config docs) for toolUrl/url fields:
//   SCAN_ALL=true DRY_RUN=false ADMIN_PASSWORD=*** node migrate-toolurls.mjs
//
// Requires Node 18+ (global fetch).

import process from "node:process";

const DOCPOUCH_URL = (
  process.env.DOCPOUCH_URL || "https://docpouch.pantek.app"
).replace(/\/$/, "");
const ADMIN_NAME = process.env.ADMIN_NAME || "admin";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const DRY_RUN = (process.env.DRY_RUN || "true").toLowerCase() !== "false";
const SCAN_ALL = (process.env.SCAN_ALL || "false").toLowerCase() === "true";

if (!ADMIN_PASSWORD) {
  console.error("ERROR: ADMIN_PASSWORD environment variable is required.");
  process.exit(1);
}

async function request(path, method, body, token) {
  const res = await fetch(`${DOCPOUCH_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = null;
  }
  if (!res.ok) {
    throw new Error(
      `HTTP ${res.status} on ${method} ${path}: ${text.slice(0, 300)}`,
    );
  }
  return json;
}

// Rewrite only the "/Tools/" path segment to "/tc/". Case-insensitive, trailing-slash safe.
function rewriteUrl(url) {
  if (typeof url !== "string") return url;
  if (!/\/tools\//i.test(url)) return url;
  return url.replace(/\/tools\//i, "/tc/");
}

function asDocArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.documents)) return payload.documents;
  if (payload && Array.isArray(payload.data)) return payload.data;
  return [];
}

async function main() {
  console.log(`DocPouch : ${DOCPOUCH_URL}`);
  console.log(`Mode     : ${DRY_RUN ? "DRY RUN (no writes)" : "WRITE"}`);
  console.log(
    `Scope    : ${SCAN_ALL ? "ALL documents" : "config documents (type:0, subType:0)"}`,
  );

  const login = await request(
    "/users/login",
    "POST",
    { name: ADMIN_NAME, password: ADMIN_PASSWORD },
    null,
  );
  const token = login && login.token;
  if (!token) {
    console.error("Login failed: no token in response.", login);
    process.exit(1);
  }
  console.log(`Logged in as "${ADMIN_NAME}".`);

  const query = SCAN_ALL ? {} : { type: 0, subType: 0 };
  const fetched = await request("/docs/fetch/", "POST", query, token);
  const docs = asDocArray(fetched);
  console.log(`Fetched ${docs.length} document(s).`);

  let changed = 0;
  for (const doc of docs) {
    const content = doc.content || {};
    const toolUrl = content.toolUrl;
    const url = content.url;
    const newToolUrl = rewriteUrl(toolUrl);
    const newUrl = rewriteUrl(url);
    const needs = newToolUrl !== toolUrl || newUrl !== url;
    if (!needs) continue;
    changed++;
    const parts = [`- ${doc._id}`];
    if (newToolUrl !== toolUrl)
      parts.push(`toolUrl: ${toolUrl} -> ${newToolUrl}`);
    if (newUrl !== url) parts.push(`url: ${url} -> ${newUrl}`);
    console.log(parts.join("  "));

    if (!DRY_RUN) {
      const updated = {
        ...doc,
        content: {
          ...content,
          ...(newToolUrl !== toolUrl ? { toolUrl: newToolUrl } : {}),
          ...(newUrl !== url ? { url: newUrl } : {}),
        },
      };
      await request(`/docs/update/${doc._id}`, "PATCH", updated, token);
    }
  }

  console.log(
    DRY_RUN
      ? `DRY RUN complete. ${changed} document(s) would be updated. Re-run with DRY_RUN=false to apply.`
      : `Done. ${changed} document(s) updated.`,
  );
}

main().catch((e) => {
  console.error("Migration failed:", e.message);
  process.exit(1);
});
