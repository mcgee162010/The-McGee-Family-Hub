// Supabase Edge Function: icloud-album
// Proxies a public iCloud Shared Album (CORS-free) and returns fresh image URLs.

const DEFAULT_TOKEN = "041h5Y4tBor0fIzxl_GeiW1dw";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

function extractUrlsFromRecords(records: Record<string, unknown>[], album: string) {
  const out: { src: string; album: string }[] = [];
  for (const r of records) {
    const fields = (r.fields || {}) as Record<string, { type?: string; value?: { downloadURL?: string; size?: number } }>;
    const itemType = (fields.itemType as { value?: string } | undefined)?.value || "";
    if (itemType.includes("movie") || itemType.includes("video")) continue;
    let bestUrl = "";
    let bestSize = -1;
    for (const [k, f] of Object.entries(fields)) {
      if (f?.type === "ASSETID" && f.value?.downloadURL) {
        if (/thumb|mini/i.test(k) && bestUrl) continue;
        const sz = Number(f.value.size || 0);
        if (sz > bestSize || !bestUrl) {
          bestSize = sz;
          bestUrl = f.value.downloadURL;
        }
      }
    }
    if (bestUrl) out.push({ src: bestUrl, album });
  }
  return out;
}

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

  const part = (first.anonymousPublicAccess.databasePartition || "https://api.apple-cloudkit.com").replace(/:443$/, "");
  const anonToken = first.anonymousPublicAccess.token;
  const albumTitle = first.share?.fields?.["cloudkit.title"]?.value || "Family";
  const zone = first.zoneID;

  // Try passing anonToken as ckAPIToken, ckSession, and Authorization
  const attempts = [
    { name: "ckAPIToken", url: `${part}/database/1/com.apple.photos.cloud/production/shared/records/query?ckAPIToken=${encodeURIComponent(anonToken)}`, h: hdr },
    { name: "ckSession", url: `${part}/database/1/com.apple.photos.cloud/production/shared/records/query?ckSession=${encodeURIComponent(anonToken)}`, h: hdr },
    { name: "bearer", url: `${part}/database/1/com.apple.photos.cloud/production/shared/records/query`, h: { ...hdr, Authorization: `Bearer ${anonToken}` } },
    { name: "anonHdr", url: `${part}/database/1/com.apple.photos.cloud/production/shared/records/query`, h: { ...hdr, "X-Apple-CloudKit-AnonymousPublicAccessToken": anonToken } },
  ];

  const diag: unknown[] = [];
  for (const a of attempts) {
    const r = await fetch(a.url, {
      method: "POST",
      headers: a.h,
      body: JSON.stringify({ zoneID: zone, query: { recordType: "CPLAsset" }, resultsLimit: 200 }),
    });
    const j = await r.json().catch(() => ({}));
    if (r.ok && Array.isArray(j.records)) {
      const photos = extractUrlsFromRecords(j.records, albumTitle);
      if (photos.length) return { ok: true, photos };
    }
    diag.push({ name: a.name, status: r.status, j });
  }

  return { ok: false, step: "auth-attempts", diag };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const url = new URL(req.url);
    const token = (url.searchParams.get("token") || DEFAULT_TOKEN).replace(/[^a-zA-Z0-9_-]/g, "");
    const modern = await fetchModernSharedAlbum(token);
    if (modern.ok && modern.photos) {
      return new Response(JSON.stringify({ count: modern.photos.length, photos: modern.photos }), {
        headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "public, max-age=900" },
      });
    }
    return new Response(JSON.stringify({ error: "Modern album query", modern }), {
      status: 502,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
