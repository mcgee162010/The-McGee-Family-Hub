// Supabase Edge Function: icloud-album
// Proxies a public iCloud Shared Album (CORS-free) and returns fresh image URLs.

const DEFAULT_TOKEN = "041h5Y4tBor0fIzxl_GeiW1dw";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

async function fetchModernSharedAlbum(token: string) {
  const ckBase = "https://api.apple-cloudkit.com/database/1/com.apple.photos.cloud/production";
  const hdr = { "Content-Type": "application/json", "Origin": "https://photos.icloud.com" };

  const resolveRes = await fetch(`${ckBase}/public/records/resolve`, {
    method: "POST", headers: hdr, body: JSON.stringify({ shortGUIDs: [{ value: token }] }),
  });
  const resolveJson = await resolveRes.json().catch(() => ({}));
  const first = (resolveJson.results || [])[0];
  if (!first?.zoneID || !first?.anonymousPublicAccess?.token) {
    return { ok: false, step: "resolve", resolveStatus: resolveRes.status, resolveJson };
  }

  // Extract CloudKit API token & anonymousPublicAccess usage from photos3 main.js
  const jsRes = await fetch("https://photos.icloud.com/applications/photos3/2642Build18/en-us/main.js", {
    headers: { "User-Agent": "Mozilla/5.0" },
  });
  const js = await jsRes.text();
  const apiTokens = [...new Set([...js.matchAll(/[0-9a-f]{64}/g)].map((m) => m[0]))].slice(0, 6);
  const anonSnips = [...js.matchAll(/anonymousPublicAccess|ckAnonymous|PublicSharing|X-Apple-CloudKit/gi)]
    .slice(0, 10)
    .map((m) => js.slice(Math.max(0, m.index! - 40), m.index! + 80));

  const part = (first.anonymousPublicAccess.databasePartition || "https://api.apple-cloudkit.com").replace(/:443$/, "");
  const anonToken = first.anonymousPublicAccess.token;
  const zone = first.zoneID;
  const diag: unknown[] = [];

  for (const apiToken of apiTokens) {
    for (const qParam of ["ckWebAuthToken", "ckAnonymousPublicAccessToken"]) {
      const u = `${part}/database/1/com.apple.photos.cloud/production/shared/records/query?ckAPIToken=${apiToken}&${qParam}=${encodeURIComponent(anonToken)}`;
      const r = await fetch(u, {
        method: "POST",
        headers: hdr,
        body: JSON.stringify({ zoneID: zone, query: { recordType: "CPLAsset" }, resultsLimit: 200 }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok) return { ok: true, apiToken, qParam, j };
      diag.push({ apiToken: apiToken.slice(0, 8), qParam, status: r.status, j });
    }
  }

  return { ok: false, step: "probe", apiTokens, anonSnips, diag };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const url = new URL(req.url);
    const token = (url.searchParams.get("token") || DEFAULT_TOKEN).replace(/[^a-zA-Z0-9_-]/g, "");
    const modern = await fetchModernSharedAlbum(token);
    return new Response(JSON.stringify(modern), {
      status: modern.ok ? 200 : 502,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
