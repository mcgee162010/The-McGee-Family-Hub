/* ==========================================================================
   SHARED CALENDARS — read-only B&B Google Calendar on the hub calendar.
   Browsers can't read Google's iCal feed directly, so a small Supabase Edge
   Function ("bb-calendar") fetches it with the calendar's SECRET iCal address
   (stored as a Supabase secret, never in this public code) and only answers
   signed-in family devices. Parsed events are cached on each device.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L;
  const FN = "bb-calendar", COLOR = "#2E7D7A", KEY = "bbcal", EVERY = 30 * 60000;
  const Ext = (H.Ext = { status: "idle", error: "", events: [], at: 0 });

  /* ---------- iCal parsing ---------- */
  const unfold = (t) => t.replace(/\r\n/g, "\n").replace(/\n[ \t]/g, "");
  const unesc = (v) => v.replace(/\\n/gi, "\n").replace(/\\([,;\\])/g, "$1");
  const prop = (line) => { const i = line.indexOf(":"); if (i < 0) return null; const head = line.slice(0, i).split(";"), params = {}; head.slice(1).forEach((p) => { const [k, v] = p.split("="); params[k.toUpperCase()] = (v || "").replace(/"/g, ""); }); return { name: head[0].toUpperCase(), params, value: line.slice(i + 1) }; };
  /* Wall-clock time in a named time zone → local Date */
  const inZone = (y, mo, d, h, mi, tz) => {
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    try {
      const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(new Date(guess)).map((x) => [x.type, x.value]));
      return new Date(guess - (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute) - guess));
    } catch (_) { return new Date(y, mo - 1, d, h, mi); }
  };
  const when = (p) => {
    if (!p) return null;
    const v = p.value.trim(), m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/); if (!m) return null;
    const [, y, mo, d, h, mi, , z] = m;
    if (!h || p.params.VALUE === "DATE") return { allDay: true, date: `${y}-${mo}-${d}` };
    const dt = z ? new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi)) : p.params.TZID ? inZone(+y, +mo, +d, +h, +mi, p.params.TZID) : new Date(+y, +mo - 1, +d, +h, +mi);
    return { allDay: false, date: U.iso(dt), time: `${U.pad(dt.getHours())}:${U.pad(dt.getMinutes())}` };
  };
  const DAYS = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
  const rrule = (v) => {
    const r = Object.fromEntries(v.split(";").map((x) => x.split("=")));
    const freq = (r.FREQ || "").toLowerCase(); if (!["daily", "weekly", "monthly", "yearly"].includes(freq)) return null;
    const out = { freq, interval: +r.INTERVAL || 1 };
    if (r.BYDAY && freq === "weekly") out.byDay = r.BYDAY.split(",").map((x) => DAYS[x.slice(-2)]).filter((x) => x != null);
    if (r.COUNT) out.count = +r.COUNT;
    if (r.UNTIL) { const u = when({ value: r.UNTIL, params: {} }); if (u) out.until = u.date; }
    return out;
  };
  Ext.parse = (text) => {
    const lines = unfold(text).split("\n"), evs = [], overrides = [];
    let cur = null;
    for (const raw of lines) {
      const line = raw.trimEnd();
      if (line === "BEGIN:VEVENT") { cur = { ex: [] }; continue; }
      if (line === "END:VEVENT") { if (cur) (cur.rid ? overrides : evs).push(cur); cur = null; continue; }
      if (!cur) continue;
      const p = prop(line); if (!p) continue;
      if (p.name === "UID") cur.uid = p.value;
      else if (p.name === "SUMMARY") cur.title = unesc(p.value);
      else if (p.name === "DESCRIPTION") cur.notes = unesc(p.value).slice(0, 600);
      else if (p.name === "LOCATION") cur.location = unesc(p.value);
      else if (p.name === "STATUS") cur.status = p.value.toUpperCase();
      else if (p.name === "DTSTART") cur.s = when(p);
      else if (p.name === "DTEND") cur.e = when(p);
      else if (p.name === "RRULE") cur.recur = rrule(p.value);
      else if (p.name === "EXDATE") p.value.split(",").forEach((x) => { const w = when({ value: x, params: p.params }); if (w) cur.ex.push(w.date); });
      else if (p.name === "RECURRENCE-ID") { const w = when(p); cur.rid = w && w.date; }
    }
    const toEvent = (v, id) => {
      if (!v.s || v.status === "CANCELLED") return null;
      let end = v.e ? v.e.date : v.s.date;
      if (v.s.allDay && v.e && v.e.date > v.s.date) end = U.iso(U.addDays(U.parse(v.e.date), -1)); // DTEND is exclusive for all-day
      return { id, kind: "event", source: "bb", readonly: true, title: v.title || "(No title)", date: v.s.date, end: end > v.s.date ? end : undefined,
        allDay: v.s.allDay, start: v.s.allDay ? "" : v.s.time, endTime: v.s.allDay || !v.e ? "" : v.e.time,
        who: ["family"], category: "family", color: COLOR, emoji: "📅", recur: v.recur || undefined, except: v.ex, notes: [v.location, v.notes].filter(Boolean).join("\n") };
    };
    const byUid = {};
    const out = evs.map((v, i) => { const e = toEvent(v, "bb_" + (v.uid || i).replace(/[^a-zA-Z0-9]/g, "").slice(0, 60)); if (e) byUid[v.uid] = e; return e; }).filter(Boolean);
    // Single changed occurrences of a repeating event: hide the original date, add the changed one
    overrides.forEach((v, i) => { const master = byUid[v.uid]; if (master) master.except = [...(master.except || []), v.rid]; const e = toEvent(v, `bb_${(v.uid || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 50)}_${v.rid}_${i}`); if (e) out.push(e); });
    return out;
  };

  /* ---------- fetch + cache ---------- */
  const cached = Store.local(KEY);
  if (cached && Array.isArray(cached.events)) Object.assign(Ext, { events: cached.events, at: cached.at, status: "cached" });
  let busy = false;
  Ext.refresh = async ({ quiet = true } = {}) => {
    const S = H.Sync; if (!S || !S.client || !S.family || busy) return;
    busy = true; Ext.status = "loading";
    try {
      const { data, error } = await S.client.functions.invoke(FN, { method: "GET" });
      if (error) throw error;
      const text = typeof data === "string" ? data : data instanceof Blob ? await data.text() : String(data || "");
      if (!/BEGIN:VCALENDAR/.test(text)) throw new Error("The calendar link didn’t return a calendar");
      Ext.events = Ext.parse(text); Ext.at = Date.now(); Ext.status = "ok"; Ext.error = "";
      Store.local(KEY, { at: Ext.at, events: Ext.events });
      H.render && H.render();
    } catch (e) {
      Ext.status = "error";
      Ext.error = /not found|404/i.test(String(e && (e.message || e.context && e.context.status))) ? "not set up yet" : (e && e.message) || "couldn’t load";
      if (!quiet) H.ui.toast(`B&B calendar: ${Ext.error}`);
      console.warn("B&B calendar:", e);
    } finally { busy = false; }
  };
  /* Only warn when there's nothing to show or the last good copy is over 2 hours old */
  Ext.warn = () => Ext.status === "error" && (!Ext.events.length || Date.now() - Ext.at > 2 * 3600000);
  document.addEventListener("hub:sync", (e) => { if (e.detail && e.detail.status === "live" && Date.now() - Ext.at > 5 * 60000) Ext.refresh(); });
  setInterval(() => { if (!document.hidden) Ext.refresh(); }, EVERY);
  document.addEventListener("visibilitychange", () => { if (!document.hidden && Date.now() - Ext.at > EVERY) Ext.refresh(); });

  /* ---------- show on every calendar view ---------- */
  const base = L.eventsIn;
  L.eventsIn = (fromStr, toStr, opts) => {
    const out = base(fromStr, toStr, opts);
    if (!Ext.events.length || Store.local("hideBB")) return out;
    Ext.events.forEach((e) => out.push(...L.occurrences(e, fromStr, toStr)));
    return out.sort((a, b) => (a.occ + (a.allDay ? "" : a.start || "")).localeCompare(b.occ + (b.allDay ? "" : b.start || "")));
  };
  Ext.get = (id) => Ext.events.find((e) => e.id === id);
})();
