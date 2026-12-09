// Supabase Edge Function: steps-ingest
// The iPhone Shortcut posts step counts here directly (no Safari, no sign-in needed).
//
//   POST /functions/v1/steps-ingest
//   Header:  x-steps-key: <that person's private key>
//   Body:    2026-12-08~10239|2026-12-09~2408      (same text the old #stepsdays link used)
//            A date may appear more than once (e.g. Watch list + iPhone list); the HIGHER count wins.
//            That makes the Watch primary and the iPhone a backup without ever adding them together.
//            or JSON: { "days": [{ "date": "2026-12-09", "steps": 2408 }] }
//
// Secrets (set once; never in the public repo):
//   STEPS_KEYS     JSON map of private key -> person id, e.g. {"k_abc…":"ben","k_def…":"brittney"}
//   HUB_FAMILY_ID  optional; if missing and there is exactly one family, that family is used
//
// Safety: a key can only write that one person's steps; dates must be within the last 14 days
// (Phoenix time) and not in the future; zero-step days are ignored. The latest sync REPLACES a
// day's count, so a correction (e.g. after fixing double-counting) always lands. A locked phone
// returns no Health data rather than a low number, so it can't wipe out a good day.
import { createClient } from "jsr:@supabase/supabase-js@2";

const TZ = "America/Phoenix";
const MAX_DAYS_BACK = 14;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/** Accepts 2026-12-09, 12/9/26, 12/9/2026, "Dec 9, 2026", "Dec 9, 2026 at 12:00 AM". Returns YYYY-MM-DD or null. */
function parseDay(raw: string): string | null {
  const s = String(raw || "").trim().replace(/\s+at\s+.*$/i, "");
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return isoOf(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
  if (m) return isoOf(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[1], +m[2]);
  m = s.match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/);
  if (m && MONTHS[m[1].toLowerCase()]) return isoOf(+m[3], MONTHS[m[1].toLowerCase()], +m[2]);
  return null;
}

function todayIso(): string {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return p; // en-CA formats as YYYY-MM-DD
}
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);

/** Reads either the DATE~COUNT|… text or { days: [...] } JSON. */
function readDays(text: string): { date: string; steps: number }[] {
  const t = text.trim();
  if (t.startsWith("{") || t.startsWith("[")) {
    try {
      const j = JSON.parse(t);
      const arr = Array.isArray(j) ? j : j.days || [];
      return arr.map((d: any) => ({ date: parseDay(d.date) ?? "", steps: Math.round(Number(d.steps ?? d.n ?? d.count) || 0) }));
    } catch { /* fall through to text */ }
  }
  return t.split(/[|\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
    const [d, n] = x.split(/[~=]/);
    return { date: parseDay(d) ?? "", steps: Math.round(parseFloat(String(n || "").replace(/[^\d.]/g, "")) || 0) };
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ ok: false, error: "Use POST" }, 405);

  let keys: Record<string, string> = {};
  try { keys = JSON.parse(Deno.env.get("STEPS_KEYS") || "{}"); } catch { return json({ ok: false, error: "STEPS_KEYS secret is not valid JSON" }, 500); }
  const who = keys[req.headers.get("x-steps-key") || ""];
  if (!who) return json({ ok: false, error: "Unknown or missing x-steps-key" }, 401);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

  let family = Deno.env.get("HUB_FAMILY_ID") || "";
  if (!family) {
    const { data, error } = await sb.from("hub_families").select("id").limit(2);
    if (error) return json({ ok: false, error: error.message }, 500);
    if (!data || data.length !== 1) return json({ ok: false, error: "Set the HUB_FAMILY_ID secret" }, 500);
    family = data[0].id;
  }

  const today = todayIso();
  const best = new Map<string, number>(); // one count per day: the highest source (never summed)
  const raw = readDays(await req.text());
  for (const d of raw) {
    if (!d.date || d.steps <= 0 || d.date > today || daysBetween(d.date, today) > MAX_DAYS_BACK) continue;
    best.set(d.date, Math.max(best.get(d.date) || 0, Math.min(100000, d.steps)));
  }
  const days = [...best].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, steps]) => ({ date, steps }));
  if (!days.length) return json({ ok: false, error: "No usable days in the request (check the date format)" }, 400);

  // Write only the days whose count changed
  const ids = days.map((d) => `steps_${who}_${d.date}`);
  const { data: existing, error: readErr } = await sb.from("hub_records").select("id,data,deleted").eq("family_id", family).in("id", ids);
  if (readErr) return json({ ok: false, error: readErr.message }, 500);
  const have = new Map((existing || []).filter((r) => !r.deleted).map((r) => [r.id, Number((r.data as any)?.n) || 0]));

  const now = Date.now();
  const rows = days
    .filter((d) => d.steps !== have.get(`steps_${who}_${d.date}`))
    .map((d, i) => ({
      family_id: family,
      id: `steps_${who}_${d.date}`,
      kind: "steps",
      deleted: false,
      updated_at: now + i, // distinct timestamps so every device picks each one up
      data: { who, date: d.date, n: d.steps, src: "watch", at: now, dev: "iPhone" },
    }));

  // Heartbeat: every successful run is recorded, even when no counts changed,
  // so the hub's "⌚ Synced" time reflects the last run, not the last change.
  rows.push({
    family_id: family, id: `stepsync_${who}`, kind: "stepsync", deleted: false, updated_at: now + rows.length,
    data: { who, at: now, entries: raw.length, days: days.length, changed: rows.length },
  } as any);
  const { error } = await sb.from("hub_records").upsert(rows, { onConflict: "family_id,id" });
  if (error) return json({ ok: false, error: error.message }, 500);
  rows.pop(); // keep the reply's "saved" list to step days only
  // entries = raw date~steps pairs sent (Watch + iPhone lists ≈ 2× the days); received = distinct days
  return json({ ok: true, who, entries: raw.length, received: days.length, saved: rows.map((r) => ({ date: r.data.date, steps: r.data.n })), unchanged: days.length - rows.length });
});
