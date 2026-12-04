// Supabase Edge Function: icloud-album
// Proxies a public iCloud Shared Album (CORS-free) and returns fresh image URLs.

const DEFAULT_TOKEN = "041h5Y4tBor0fIzxl_GeiW1dw";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

async function icloudPost(host: string, token: string, path: string, body: unknown) {
  return fetch(`https://${host}/${token}/sharedstreams/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Origin": "https://www.icloud.com",
      "User-Agent": "Mozilla/5.0",
    },
    body: JSON.stringify(body),
  });
}

async function fetchLegacyStream(token: string) {
  let host = "p01-sharedstreams.icloud.com";
  let res = await icloudPost(host, token, "webstream", { streamCtag: null });
  if (res.status === 330) {
    host = res.headers.get("X-Apple-MMe-Host") || res.headers.get("x-apple-mme-host") || host;
    res = await icloudPost(host, token, "webstream", { streamCtag: null });
  }
  if (!res.ok) return null;
  const stream = await res.json();
  const photos = (stream.photos || []).filter((p: Record<string, unknown>) => p.mediaAssetType !== "video");
  const guids = photos.map((p: Record<string, unknown>) => p.photoGuid).filter(Boolean) as string[];
  const items: Record<string, { url_location: string; url_path: string }> = {};
  for (let i = 0; i < guids.length; i += 25) {
    const r2 = await icloudPost(host, token, "webasseturls", { photoGuids: guids.slice(i, i + 25) });
    if (r2.ok) Object.assign(items, (await r2.json()).items || {});
  }
  const out: { src: string; album: string }[] = [];
  for (const p of photos) {
    const derivs = Object.values((p.derivatives || {}) as Record<string, { fileSize?: string | number; checksum?: string }>);
    derivs.sort((a, b) => Number(b.fileSize || 0) - Number(a.fileSize || 0));
    const info = derivs[0]?.checksum ? items[derivs[0].checksum] : null;
    if (info?.url_location && info?.url_path) {
      out.push({ src: `https://${info.url_location}${info.url_path}`, album: stream.streamName || "Family" });
    }
  }
  return out;
}

function extractUrlsFromRecords(records: Record<string, unknown>[], album: string) {
  const out: { src: string; album: string }[] = [];
  for (const r of records) {
    const fields = (r.fields || {}) as Record<string, { type?: string; value?: { downloadURL?: string; size?: number } }>;
    // Skip videos
    const itemType = (fields.itemType as { value?: string } | undefined)?.value || "";
    if (itemType.includes("movie") || itemType.includes("video")) continue;
    // Pick largest image asset field (resJPEGFullRes, resJPEGMedRes, resJPEGThumbRes, resOriginalRes, etc.)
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
  const qHdr = { ...hdr, "X-Apple-CloudKit-Request-Anonymous-Public-Access-Token": anonToken };

  // Query records in the shared zone (try records/query and changes/zone)
  const qUrl = `${part}/database/1/com.apple.photos.cloud/production/shared/records/query?ckAnonymousPublicAccessToken=${encodeURIComponent(anonToken)}`;
  const qRes = await fetch(qUrl, {
    method: "POST",
    headers: qHdr,
    body: JSON.stringify({ zoneID: zone, query: { recordType: "CPLAsset" }, resultsLimit: 200 }),
  });
  const qJson = await qRes.json().catch(() => ({}));
  if (qRes.ok && Array.isArray(qJson.records)) {
    const photos = extractUrlsFromRecords(qJson.records, albumTitle);
    if (photos.length) return { ok: true, photos };
  }

  // Fallback: changes/zone
  const cUrl = `${part}/database/1/com.apple.photos.cloud/production/shared/changes/zone?ckAnonymousPublicAccessToken=${encodeURIComponent(anonToken)}`;
  const cRes = await fetch(cUrl, {
    method: "POST",
    headers: qHdr,
    body: JSON.stringify({ zones: [{ zoneID: zone }] }),
  });
  const cJson = await cRes.json().catch(() => ({}));
  const recs = (cJson.zones || []).flatMap((z: { records?: Record<string, unknown>[] }) => z.records || []);
  const photos = extractUrlsFromRecords(recs, albumTitle);
  if (photos.length) return { ok: true, photos };

  return { ok: false, step: "query", qStatus: qRes.status, qJson, cStatus: cRes.status, cJsonPreview: JSON.stringify(cJson).slice(0, 600) };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const url = new URL(req.url);
    const token = (url.searchParams.get("token") || DEFAULT_TOKEN).replace(/[^a-zA-Z0-9_-]/g, "");

    const legacy = await fetchLegacyStream(token);
    if (legacy && legacy.length) {
      return new Response(JSON.stringify({ count: legacy.length, photos: legacy }), {
        headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "public, max-age=900" },
      });
    }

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
