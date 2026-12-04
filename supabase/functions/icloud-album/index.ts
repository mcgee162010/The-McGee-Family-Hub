// Supabase Edge Function: icloud-album
// Proxies a public iCloud Shared Album (CORS-free) and returns fresh image URLs.
// Deploy: supabase functions deploy icloud-album --no-verify-jwt

const DEFAULT_TOKEN = "041h5Y4tBor0fIzxl_GeiW1dw";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

async function icloudPost(host: string, token: string, path: string, body: unknown) {
  const res = await fetch(`https://${host}/${token}/sharedstreams/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Origin": "https://www.icloud.com",
      "User-Agent": "Mozilla/5.0",
    },
    body: JSON.stringify(body),
  });
  return res;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  try {
    const url = new URL(req.url);
    const token = (url.searchParams.get("token") || DEFAULT_TOKEN).replace(/[^a-zA-Z0-9_-]/g, "");
    let host = "p01-sharedstreams.icloud.com";

    let res = await icloudPost(host, token, "webstream", { streamCtag: null });
    if (res.status === 330) {
      host = res.headers.get("X-Apple-MMe-Host") || res.headers.get("x-apple-mme-host") || host;
      res = await icloudPost(host, token, "webstream", { streamCtag: null });
    }
    if (!res.ok) {
      return new Response(JSON.stringify({ error: `iCloud webstream ${res.status}` }), {
        status: 502,
        headers: { ...CORS, "Content-Type": "application/json" },
      });
    }

    const stream = await res.json();
    const photos = (stream.photos || []).filter((p: Record<string, unknown>) => p.mediaAssetType !== "video");
    const guids = photos.map((p: Record<string, unknown>) => p.photoGuid).filter(Boolean) as string[];

    const items: Record<string, { url_location: string; url_path: string }> = {};
    for (let i = 0; i < guids.length; i += 25) {
      const r2 = await icloudPost(host, token, "webasseturls", { photoGuids: guids.slice(i, i + 25) });
      if (r2.ok) {
        const d2 = await r2.json();
        Object.assign(items, d2.items || {});
      }
    }

    const out: { src: string; album: string }[] = [];
    for (const p of photos) {
      const derivs = Object.values((p.derivatives || {}) as Record<string, { fileSize?: string | number; checksum?: string }>);
      derivs.sort((a, b) => Number(b.fileSize || 0) - Number(a.fileSize || 0));
      const best = derivs[0]?.checksum;
      const info = best ? items[best] : null;
      if (info?.url_location && info?.url_path) {
        out.push({ src: `https://${info.url_location}${info.url_path}`, album: stream.streamName || "Family" });
      }
    }

    return new Response(JSON.stringify({ count: out.length, photos: out }), {
      headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "public, max-age=900" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  }
});
