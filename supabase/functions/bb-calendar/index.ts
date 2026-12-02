// Supabase Edge Function: bb-calendar
// Returns the family's B&B Google Calendar (iCal) to signed-in family members only.
// The secret iCal address lives in the BB_ICAL_URL secret, never in the public website code.
import { createClient } from "jsr:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "https://hub.mcgeefamily2025.com",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const auth = req.headers.get("Authorization") ?? "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return new Response("Sign in first", { status: 401, headers: cors });
  const { data: fam } = await sb.rpc("hub_my_family");
  if (!fam) return new Response("Not in a family", { status: 403, headers: cors });
  const url = Deno.env.get("BB_ICAL_URL");
  if (!url) return new Response("BB_ICAL_URL secret not set", { status: 500, headers: cors });
  const r = await fetch(url, { headers: { "User-Agent": "McGee-Family-Hub" } });
  if (!r.ok) return new Response(`Google returned ${r.status}`, { status: 502, headers: cors });
  return new Response(await r.text(), { headers: { ...cors, "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "private, max-age=300" } });
});
