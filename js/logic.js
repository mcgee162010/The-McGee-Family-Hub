/* ==========================================================================
   McGee Family Hub — domain logic
   Holidays, recurring events, Levi's annual calendar, chores, grocery, weather.
   Pure functions where possible so they can be tested outside the browser.
   ========================================================================== */
(function () {
  "use strict";
  const H = (window.H = window.H || {});
  const U = H.U, Store = H.Store;
  const L = (H.L = {});

  /* ---------- wall-clock time (DST-proof): minutes since epoch in "local wall time" ---------- */
  const W = (L.W = (dateStr, hhmm = "00:00") => { const [y, m, d] = dateStr.split("-").map(Number); const [h, mi] = hhmm.split(":").map(Number); return Date.UTC(y, m - 1, d, h, mi); });
  L.Wd = (d) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes());
  L.fromW = (w) => { const x = new Date(w); return new Date(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate(), x.getUTCHours(), x.getUTCMinutes()); };
  const DAY = 864e5, WEEK = 7 * DAY;
  const isoW = (w) => { const x = new Date(w); return `${x.getUTCFullYear()}-${U.pad(x.getUTCMonth() + 1)}-${U.pad(x.getUTCDate())}`; };
  const dowW = (w) => new Date(w).getUTCDay();

  /* ---------- US holidays & observances ---------- */
  const nthDow = (y, m, dow, n) => { const d = new Date(y, m, 1); const off = (dow - d.getDay() + 7) % 7; return new Date(y, m, 1 + off + (n - 1) * 7); };
  const lastDow = (y, m, dow) => { const d = new Date(y, m + 1, 0); return new Date(y, m, d.getDate() - ((d.getDay() - dow + 7) % 7)); };
  L.easter = (y) => {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, month - 1, day);
  };
  const holidayCache = {};
  L.holidays = (y) => {
    if (holidayCache[y]) return holidayCache[y];
    const D = (m, d) => new Date(y, m, d);
    const list = [
      [D(0, 1), "New Year’s Day", "🎆", true], [nthDow(y, 0, 1, 3), "Martin Luther King Jr. Day", "✊", true],
      [D(1, 14), "Valentine’s Day", "💝", false], [nthDow(y, 1, 1, 3), "Presidents’ Day", "🇺🇸", true],
      [D(2, 17), "St. Patrick’s Day", "☘️", false], [L.easter(y), "Easter", "🐣", false],
      [nthDow(y, 4, 0, 2), "Mother’s Day", "💐", false], [lastDow(y, 4, 1), "Memorial Day", "🇺🇸", true],
      [nthDow(y, 5, 0, 3), "Father’s Day", "👔", false], [D(5, 19), "Juneteenth", "✊🏾", true],
      [D(6, 4), "Independence Day", "🎇", true], [nthDow(y, 8, 1, 1), "Labor Day", "🛠️", true],
      [nthDow(y, 9, 1, 2), "Columbus Day", "⛵", false], [D(9, 31), "Halloween", "🎃", false],
      [D(10, 11), "Veterans Day", "🎖️", true], [nthDow(y, 10, 4, 4), "Thanksgiving", "🦃", true],
      [D(11, 24), "Christmas Eve", "🎄", false], [D(11, 25), "Christmas Day", "🎄", true], [D(11, 31), "New Year’s Eve", "🥂", false],
    ].map(([d, name, emoji, federal]) => ({ date: U.iso(d), name, emoji, federal, type: "holiday" }));
    return (holidayCache[y] = list);
  };

  /* ---------- people dates: birthdays + anniversaries ---------- */
  L.peopleDates = (y) => {
    const out = [];
    H.members().forEach((m) => {
      if (!m.birthday) return;
      const [by, bm, bd] = m.birthday.split("-").map(Number);
      const age = y - by;
      if (age < 0) return;
      out.push({ date: `${y}-${U.pad(bm)}-${U.pad(bd)}`, name: age === 0 ? `${m.name} was born` : `${m.name}’s birthday${age > 0 && age < 120 ? ` (${age})` : ""}`, emoji: "🎂", who: m.id, type: "birthday" });
    });
    const s = Store.settings();
    (s.anniversaries || []).forEach((a) => {
      if (!a.date) return;
      const [ay, am, ad] = a.date.split("-").map(Number);
      const n = y - ay;
      if (n < 0) return;
      out.push({ date: `${y}-${U.pad(am)}-${U.pad(ad)}`, name: n === 0 ? a.name : `${a.name} (${n} yr${n === 1 ? "" : "s"})`, emoji: a.emoji || "💍", type: "anniversary" });
    });
    return out;
  };

  /* ---------- events with recurrence ---------- */
  /* event: {title,date,end?(date),start?(HH:MM),endTime?,allDay,who:[],category,color?,recur:{freq,interval,byDay[],until,count},except:[dates],notes,reminder} */
  L.CATS = {
    family: { label: "Family", emoji: "🏡", color: "#3E5E4A" },
    school: { label: "School", emoji: "🎒", color: "#D5A13A" },
    work: { label: "Work", emoji: "💼", color: "#4E7A93" },
    appt: { label: "Appointment", emoji: "🩺", color: "#B5523F" },
    activity: { label: "Activity", emoji: "⚽", color: "#7FA6B8" },
    faith: { label: "Faith", emoji: "⛪", color: "#8A6FB0" },
    meal: { label: "Meal prep", emoji: "🥗", color: "#B9785A" },
    fitness: { label: "Workout", emoji: "💪", color: "#4F8A5B" },
    chore: { label: "Chores", emoji: "🧺", color: "#8F8577" },
    milestone: { label: "Milestone", emoji: "⭐", color: "#C18A2E" },
    travel: { label: "Trip", emoji: "✈️", color: "#5A8FA8" },
  };
  L.eventColor = (e) => e.color || (e.who && e.who.length === 1 && e.who[0] !== "family" ? H.color(e.who[0]) : (L.CATS[e.category] || L.CATS.family).color);

  L.occurrences = (e, fromStr, toStr) => {
    const out = [];
    const from = U.parse(fromStr), to = U.parse(toStr);
    const start = U.parse(e.date);
    const spanDays = e.end ? Math.max(0, U.daysBetween(start, U.parse(e.end))) : 0;
    const r = e.recur || { freq: "none" };
    const until = r.until ? U.parse(r.until) : null;
    const except = new Set(e.except || []);
    const push = (d) => {
      const iso = U.iso(d);
      if (except.has(iso)) return;
      const endD = U.addDays(d, spanDays);
      if (endD < from || d > to) return;
      out.push(Object.assign({}, e, { occ: iso, occEnd: U.iso(endD), key: e.id + "@" + iso }));
    };
    if (!r.freq || r.freq === "none") { push(start); return out; }
    const iv = Math.max(1, +r.interval || 1);
    let n = 0;
    const max = r.count ? +r.count : Infinity;
    const limit = until && until < to ? until : to;
    if (r.freq === "daily") {
      let d = new Date(start);
      if (from > d) { const skip = Math.floor(U.daysBetween(d, from) / iv) * iv; d = U.addDays(d, Math.max(0, skip - iv)); n = Math.floor(U.daysBetween(start, d) / iv); }
      for (; d <= limit && n < max; d = U.addDays(d, iv), n++) push(d);
    } else if (r.freq === "weekly") {
      const days = r.byDay && r.byDay.length ? r.byDay.map(Number) : [start.getDay()];
      let wk = U.startOfWeek(start, 0);
      if (from > wk) { const weeks = Math.floor(U.daysBetween(wk, from) / 7); const skip = Math.floor(weeks / iv) * iv; wk = U.addDays(wk, Math.max(0, skip - iv) * 7); }
      for (; wk <= limit && n < max; wk = U.addDays(wk, 7 * iv)) {
        for (const dd of days.slice().sort()) {
          const d = U.addDays(wk, dd);
          if (d < start || d > limit) continue;
          if (n >= max) break;
          push(d); n++;
        }
      }
    } else if (r.freq === "monthly") {
      const dom = start.getDate();
      for (let k = 0; n < max; k += iv) {
        const d = new Date(start.getFullYear(), start.getMonth() + k, dom);
        if (d.getDate() !== dom) continue;
        if (d > limit) break;
        push(d); n++;
      }
    } else if (r.freq === "yearly") {
      for (let k = 0; n < max; k += iv) {
        const d = new Date(start.getFullYear() + k, start.getMonth(), start.getDate());
        if (d > limit) break;
        if (d.getMonth() === start.getMonth()) { push(d); n++; }
      }
    }
    return out;
  };
  L.eventsIn = (fromStr, toStr, { runs = true } = {}) => {
    const out = [];
    Store.all("event").forEach((e) => out.push(...L.occurrences(e, fromStr, toStr)));
    if (runs && L.schoolRun) for (let d = U.parse(fromStr); d <= U.parse(toStr); d = U.addDays(d, 1)) out.push(...L.schoolRun(d));
    return out.sort((a, b) => (a.occ + (a.allDay ? "" : a.start || "")).localeCompare(b.occ + (b.allDay ? "" : b.start || "")));
  };

  /* ==========================================================================
     LEVI’S ANNUAL CALENDAR
     Config lives in the "levi-plan" record (synced, never in public code).
     Sides: "home" = with Mom (Brittney) at our house, "dad" = at Dad’s.
     ========================================================================== */
  const plan = (L.plan = () => Store.get("levi-plan"));
  L.sideLabel = (side) => (side === "home" ? "Home" : "Dad’s");
  L.sideEmoji = (side) => (side === "home" ? "🏡" : "🚙");

  /* ---------- school days (from the school calendar in the plan record) ---------- */
  const nsCache = new Map();
  const noSchool = (p) => {
    const k = p.updatedAt || 0; if (nsCache.has(k)) return nsCache.get(k);
    const set = new Set();
    ((p.school || {}).noSchool || []).forEach((r) => { const [a, b] = Array.isArray(r) ? r : [r, r]; for (let d = U.parse(a); d <= U.parse(b); d = U.addDays(d, 1)) set.add(U.iso(d)); });
    nsCache.set(k, set); return set;
  };
  L.isSchoolDay = (iso, p = plan()) => {
    const d = U.parse(iso), dow = d.getDay();
    if (dow === 0 || dow === 6) return false;
    const sc = p && p.school, years = (sc && sc.years) || [];
    const known = years.length && iso >= U.iso(U.addDays(U.parse(years[0].start), -75)) && iso <= U.iso(U.addDays(U.parse(years[years.length - 1].end), 75));
    if (!known) return !(d.getMonth() === 5 || d.getMonth() === 6) && !(d.getMonth() === 7 && d.getDate() < 5);
    if (!years.some((y) => iso >= y.start && iso <= y.end)) return false;
    return !noSchool(p).has(iso);
  };
  L.releaseTime = (iso, p = plan()) => { const sc = p.school || {}; if (sc.weeklyEarly && U.parse(iso).getDay() === sc.weeklyEarly.dow) return sc.weeklyEarly.time; if ((sc.short || {})[iso]) return sc.short[iso]; return p.release || "15:15"; };
  L.schoolNote = (iso, p = plan()) => {
    if (!p || !p.school) return null;
    const d = U.parse(iso); if (d.getDay() === 0 || d.getDay() === 6) return null;
    const sc = p.school, years = sc.years || [];
    if (!years.some((y) => iso >= y.start && iso <= y.end)) return null;
    if (noSchool(p).has(iso)) return { kind: "none", label: "No school" };
    if (sc.weeklyEarly && d.getDay() === sc.weeklyEarly.dow) return { kind: "short", label: "Early release " + U.fmtHM(sc.weeklyEarly.time) };
    const t = (sc.short || {})[iso];
    if (t) return { kind: "short", label: "Half day " + U.fmtHM(t) };
    return null;
  };

  /* ---------- school run: drop-off / pickup on mornings & afternoons Levi is with us ---------- */
  const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  const fromMin = (m) => U.pad(Math.floor(((m % 1440) + 1440) % 1440 / 60)) + ":" + U.pad(((m % 60) + 60) % 60);
  L.isAbsent = (iso, p = plan()) => (p.absences || []).some(([a, b]) => iso >= a && iso <= (b || a));
  L.schoolRun = (date) => {
    const p = plan(); if (!p || p.enabled === false || p.schoolRun === false) return [];
    const iso = U.iso(date), sc = p.school || {};
    if (!(sc.years || []).some((y) => iso >= y.start && iso <= y.end) || !L.isSchoolDay(iso, p) || L.isAbsent(iso, p)) return [];
    const drive = +p.drive || 45, drop = p.dropoff || "08:00", leave = p.leave || fromMin(toMin(drop) - drive);
    const pick = L.releaseTime(iso, p), leaveP = fromMin(toMin(pick) - drive), early = pick !== (p.release || "15:15");
    const base = { allDay: false, category: "school", virtual: true, date: iso, occ: iso, occEnd: iso, end: "" };
    const out = [];
    if (L.sideAt(W(iso, leave)).side === "home") {
      const who = p.dropBy || "brittney";
      out.push(Object.assign({}, base, { id: "run_drop_" + iso, key: "run_drop_" + iso, title: "School drop-off", emoji: "🎒", start: leave, endTime: drop, who: [who, "levi"], color: H.color(who), notes: `Leave ${U.fmtHM(leave)} · drop-off ${U.fmtHM(drop)} (${drive} min drive)` }));
    }
    if (L.sideAt(W(iso, pick)).side === "home") {
      const who = p.pickBy || "brittney";
      out.push(Object.assign({}, base, { id: "run_pick_" + iso, key: "run_pick_" + iso, title: early ? `Early pickup · ${U.fmtHM(pick)}` : "School pickup", emoji: early ? "⏰" : "🚗", start: leaveP, endTime: pick, who: [who, "levi"], color: H.color(who), notes: `Leave ${U.fmtHM(leaveP)} · pickup ${U.fmtHM(pick)}` }));
    }
    return out;
  };

  /* Annual rules. Kid-friendly names, no legal wording. side: "home" | "dad". */
  const even = (y) => y % 2 === 0;
  L.yearRules = (y, p) => {
    const R = [], drop = p.dropoff || "08:00"; /* exchange at school drop-off */
    const add = (key, name, emoji, s, e, side, pri) => { if (e > s) R.push({ key, name, emoji, s, e, side, pri, year: y }); };
    const release = (iso, fallback) => (L.isSchoolDay(iso, p) ? W(iso, L.releaseTime(iso, p)) : W(iso, fallback));
    const firstSchool = (iso) => { let d = U.parse(iso); for (let i = 0; i < 12; i++, d = U.addDays(d, 1)) if (L.isSchoolDay(U.iso(d), p)) return W(U.iso(d), drop); return W(iso, "09:00"); };
    const monOr9 = (sun) => { const m = U.iso(U.addDays(sun, 1)); return L.isSchoolDay(m, p) ? W(m, drop) : W(m, "09:00"); };
    const brk = (p.breaks || {})[y] || {};
    if (brk.spring) add("spring", "Spring Break", "🌷", release(brk.spring[0], "17:00"), firstSchool(brk.spring[1]), even(y) ? "home" : "dad", 1);
    if (brk.fall) add("fall", "Fall Break", "🍂", release(brk.fall[0], "17:00"), firstSchool(brk.fall[1]), even(y) ? "dad" : "home", 1);
    if (brk.winter) {
      const s = release(brk.winter[0], "15:00"), mid = W(U.iso(U.addDays(U.parse(brk.winter[0]), 7)), "09:00");
      add("winter1", "Winter Break · Week 1", "❄️", s, mid, even(y) ? "home" : "dad", 1);
      add("winter2", "Winter Break · Week 2", "⛄", mid, firstSchool(brk.winter[1]), even(y) ? "dad" : "home", 1);
    }
    const easter = L.easter(y), eFri = U.iso(U.addDays(easter, -2));
    const eS = release(eFri, "17:00"), eE = firstSchool(U.iso(U.addDays(easter, 1)));
    const spring = R.find((r) => r.key === "spring");
    if (!(spring && eS < spring.e && eE > spring.s)) add("easter", "Easter weekend", "🐣", eS, eE, even(y) ? "dad" : "home", 2);
    const md = nthDow(y, 4, 0, 2), fd = nthDow(y, 5, 0, 3);
    add("mothers", "Mother’s Day weekend", "💐", release(U.iso(U.addDays(md, -2)), "17:00"), monOr9(md), "home", 2);
    add("fathers", "Father’s Day weekend", "👔", release(U.iso(U.addDays(fd, -2)), "17:00"), monOr9(fd), "dad", 2);
    const o31 = `${y}-10-31`, n1 = `${y}-11-01`;
    add("halloween", "Halloween", "🎃", L.isSchoolDay(o31, p) ? W(o31, L.releaseTime(o31, p)) : W(o31, "15:00"), L.isSchoolDay(o31, p) && L.isSchoolDay(n1, p) ? W(n1, drop) : W(n1, "09:00"), even(y) ? "home" : "dad", 3);
    const tg = nthDow(y, 10, 4, 4);
    add("thanksgiving", "Thanksgiving", "🦃", W(U.iso(tg), "09:00"), W(U.iso(U.addDays(tg, 1)), "09:00"), even(y) ? "dad" : "home", 3);
    add("xmaseve", "Christmas Eve", "🎄", W(`${y}-12-23`, "09:00"), W(`${y}-12-24`, "20:00"), even(y) ? "dad" : "home", 3);
    add("xmas", "Christmas Day", "🎁", W(`${y}-12-24`, "20:00"), W(`${y}-12-26`, "09:00"), even(y) ? "home" : "dad", 3);
    const kid = p.kidName || "Levi";
    if (p.kidBirthday) { const [km, kd] = p.kidBirthday.split("-").map(Number); const bday = new Date(y, km - 1, kd);
    add("bday1", `${kid}’s birthday eve`, "🎈", W(U.iso(U.addDays(bday, -1)), "09:00"), W(U.iso(bday), "09:00"), even(y) ? "dad" : "home", 3);
    add("bday2", `${kid}’s birthday`, "🎂", W(U.iso(bday), "09:00"), W(U.iso(U.addDays(bday, 1)), "09:00"), even(y) ? "home" : "dad", 3); }
    const pb = (md2, key, name, emoji, side) => { if (!md2) return; const [m, d] = md2.split("-").map(Number); const s0 = new Date(y, m - 1, d); add(key, name, emoji, W(U.iso(s0), "09:00"), W(U.iso(U.addDays(s0, 1)), "09:00"), side, 3); };
    pb(p.momBirthday, "mombday", "Mom’s birthday", "💐", "home");
    pb(p.dadBirthday, "dadbday", "Dad’s birthday", "🎉", "dad");
    return R;
  };
  /* Parsed explicit period: exact agreed handoffs for a date range (overrides everything inside it). */
  const exOf = (p) => p.explicit ? { from: W(p.explicit.from, "00:00"), to: W(...p.explicit.to.split("T")), hs: p.explicit.handoffs.map(([t, s]) => [W(...t.split("T")), s]) } : null;
  const ruleCache = new Map();
  L.rulesFor = (y) => {
    const p = plan(); if (!p) return [];
    const key = y + ":" + (p.updatedAt || 0);
    if (!ruleCache.has(key)) {
      const rules = L.yearRules(y, p);
      // Special plans (one-off changes both parents agreed to) beat every annual rule
      (p.swaps || []).forEach((sw) => { const s = W(...sw.s.split("T")), e = W(...sw.e.split("T")); if (new Date(s).getUTCFullYear() === y) rules.push({ key: "swap_" + sw.id, name: sw.name || "Special plan", emoji: sw.emoji || "✨", s, e, side: sw.side, pri: 9, year: y, swap: true }); });
      ruleCache.set(key, rules);
    }
    return ruleCache.get(key);
  };
  const rotationAt = (w, anchorW, anchorSide) => {
    const k = Math.floor((w - anchorW) / WEEK);
    return (((k % 2) + 2) % 2 === 0) ? anchorSide : anchorSide === "home" ? "dad" : "home";
  };
  const rotFor = (p, ex, w) => (p.rotationBefore && ex && w < ex.from ? p.rotationBefore : p.rotation);
  /* Which side is Levi on at wall-time w? → {side, rule?} */
  L.sideAt = (w) => {
    const p = plan(); if (!p) return null;
    const ex = exOf(p);
    if (ex && w >= ex.from && w < ex.to) {
      let side = ex.hs[0][1] === "home" ? "dad" : "home";
      for (const [t, s] of ex.hs) { if (t <= w) side = s; else break; }
      return { side, explicit: true };
    }
    const y = new Date(w).getUTCFullYear();
    let best = null;
    for (const yy of [y - 1, y]) for (const r of L.rulesFor(yy)) if (r.s <= w && w < r.e && (!best || r.pri >= best.pri)) best = r;
    if (best) return { side: best.side, rule: best };
    const rot = rotFor(p, ex, w);
    return { side: rotationAt(w, W(...rot.anchor.split("T")), rot.anchorSide) };
  };
  /* Every moment Levi changes houses between two wall-times. */
  L.handoffs = (aW, bW) => {
    const p = plan(); if (!p) return [];
    const pts = new Set();
    [p.rotation, p.rotationBefore].filter(Boolean).forEach((rot) => { const anchorW = W(...rot.anchor.split("T")); for (let t = anchorW + Math.ceil((aW - anchorW) / WEEK) * WEEK; t < bW; t += WEEK) pts.add(t); });
    const ex = exOf(p);
    if (ex) { ex.hs.forEach(([t]) => pts.add(t)); pts.add(ex.from); pts.add(ex.to); }
    const y1 = new Date(aW).getUTCFullYear(), y2 = new Date(bW).getUTCFullYear();
    for (let y = y1 - 1; y <= y2; y++) L.rulesFor(y).forEach((r) => { pts.add(r.s); pts.add(r.e); });
    const out = [];
    [...pts].filter((t) => t >= aW && t < bW).sort((x, y) => x - y).forEach((t) => {
      const before = L.sideAt(t - 60000), after = L.sideAt(t);
      if (before && after && before.side !== after.side) out.push({ w: t, at: L.fromW(t), to: after.side, from: before.side, rule: after.rule || null });
    });
    /* A swap that reverses itself within 6 hours (e.g. a 3 PM exchange followed by a 5 PM holiday start
       that sends him straight back) isn't a real trip. Drop both. */
    for (let i = 0; i < out.length - 1; i++) {
      if (out[i + 1].w - out[i].w < 6 * 36e5 && out[i + 1].to === out[i].from) { out.splice(i, 2); i = Math.max(-1, i - 2); }
    }
    return out;
  };
  /* Where Levi is right now (respects the 6-hour rule above). */
  L.sideNow = (now = new Date()) => {
    const p = plan(); if (!p || p.enabled === false) return null;
    const d0 = L.Wd(new Date(now.getFullYear(), now.getMonth(), now.getDate())), w = L.Wd(now);
    let side = L.sideAt(d0).side;
    L.handoffs(d0, w + 6 * 36e5).forEach((h) => { if (h.w <= w) side = h.to; });
    return side;
  };
  /* Everything the UI needs for one calendar day. */
  L.levi = (date) => {
    const p = plan(); if (!p || p.enabled === false) return null;
    const d0 = L.Wd(new Date(date.getFullYear(), date.getMonth(), date.getDate()));
    const start = L.sideAt(d0);
    const hs = L.handoffs(d0, d0 + DAY);
    const end = hs.length ? hs[hs.length - 1].to : start.side;
    const y = date.getFullYear();
    const labels = [];
    for (const yy of [y - 1, y]) L.rulesFor(yy).forEach((r) => { if (r.s < d0 + DAY && r.e > d0 && !labels.find((x) => x.key === r.key && x.year === r.year)) labels.push(r); });
    return { start: start.side, end, handoffs: hs, labels, rule: start.rule || null };
  };
  /* Next handoff from "now". */
  L.nextHandoff = (from = new Date()) => { const w = L.Wd(from); const d0 = L.Wd(new Date(from.getFullYear(), from.getMonth(), from.getDate())); return L.handoffs(d0, w + 60 * DAY).find((h) => h.w > w) || null; };
  /* Holiday rows for the annual table (y) */
  L.annual = (y) => {
    const p = plan(); if (!p) return [];
    const rows = L.yearRules(y, p).map((r) => ({ ...r, from: L.fromW(r.s), to: L.fromW(r.e) }));
    return rows.sort((a, b) => a.s - b.s);
  };
  L.missingBreaks = (y) => { const p = plan(); if (!p) return []; const b = (p.breaks || {})[y] || {}; return ["spring", "fall", "winter"].filter((k) => !b[k]); };

  /* ==========================================================================
     CHORES
     chore: {title, emoji, who, freq: daily|weekly|monthly|asneeded, days:[0-6], dom, stars, notes, kid}
     done:  {chore, period, by, at, note}
     ========================================================================== */
  L.FREQ = { daily: "Daily", weekly: "Weekly", monthly: "Monthly", asneeded: "As needed" };
  L.period = (chore, d = U.today()) => {
    if (chore.freq === "daily") return U.iso(d);
    if (chore.freq === "weekly") return "w" + U.iso(U.monday(d));
    if (chore.freq === "monthly") return "m" + U.iso(d).slice(0, 7);
    return null;
  };
  L.isDueOn = (c, d) => {
    if (c.paused) return false;
    if (c.freq === "daily") return !(c.days && c.days.length) || c.days.includes(d.getDay());
    if (c.freq === "weekly") return c.days && c.days.length ? c.days.includes(d.getDay()) : true; // no day picked = any day this week
    if (c.freq === "monthly") { const dom = Math.min(c.dom || 1, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()); return d.getDate() === dom; }
    return false;
  };
  L.dueDate = (c, d = U.today()) => {
    if (c.freq === "daily") return d;
    if (c.freq === "weekly") { const m = U.monday(d); const days = c.days && c.days.length ? c.days : [0]; const idx = days.map((x) => (x + 6) % 7).sort((a, b) => a - b); const next = idx.find((i) => U.addDays(m, i) >= d); return U.addDays(m, next ?? idx[idx.length - 1]); }
    if (c.freq === "monthly") return new Date(d.getFullYear(), d.getMonth(), Math.min(c.dom || 1, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    return null;
  };
  L.doneRec = (c, d = U.today()) => { const per = L.period(c, d); if (!per) return null; return Store.all("done", (x) => x.chore === c.id && x.period === per)[0] || null; };
  L.lastDone = (c) => Store.all("done", (x) => x.chore === c.id).sort((a, b) => b.at - a.at)[0] || null;
  L.choresFor = (who, d = U.today()) => Store.all("chore", (c) => !c.paused && (who === "all" || c.who === who)).sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.title.localeCompare(b.title));
  L.anyDay = (c) => c.freq === "weekly" && !(c.days && c.days.length);
  L.todayChores = (d = U.today()) => Store.all("chore", (c) => !c.paused && c.freq !== "asneeded" && (c.freq === "daily" ? L.isDueOn(c, d) : true))
    .filter((c) => c.freq === "daily" || L.anyDay(c) || U.sameDay(L.dueDate(c, d), d) || !L.doneRec(c, d) && L.dueDate(c, d) <= d)
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
  /* Weekly stats: completions per person + completion % for chores due so far this week */
  L.weekStats = (d = U.today()) => {
    const m = U.monday(d), days = U.daysBetween(m, d) + 1;
    const startMs = m.getTime(), endMs = U.addDays(m, 7).getTime();
    const dones = Store.all("done", (x) => x.at >= startMs && x.at < endMs);
    const byPerson = {}; H.members().forEach((p) => (byPerson[p.id] = 0));
    dones.forEach((x) => { byPerson[x.by] = (byPerson[x.by] || 0) + 1; });
    let expected = 0, done = 0;
    Store.all("chore", (c) => !c.paused && c.freq !== "asneeded").forEach((c) => {
      if (c.freq === "daily") for (let i = 0; i < days; i++) { const dd = U.addDays(m, i); if (L.isDueOn(c, dd)) { expected++; if (Store.all("done", (x) => x.chore === c.id && x.period === U.iso(dd)).length) done++; } }
      else if (c.freq === "weekly") { expected++; if (L.doneRec(c, d)) done++; }
      else if (c.freq === "monthly") { const due = L.dueDate(c, d); if (due >= m && due < U.addDays(m, 7)) { expected++; if (L.doneRec(c, d)) done++; } }
    });
    return { byPerson, total: dones.length, expected, done, pct: expected ? Math.round((done / expected) * 100) : 0 };
  };
  L.stars = (who) => {
    const choreStars = Store.all("done", (x) => x.by === who).reduce((s, x) => s + (x.stars || 0), 0);
    const bonusStars = Store.all("bonusstar", (x) => x.who === who).reduce((s, x) => s + (x.stars || 0), 0);
    const earned = choreStars + bonusStars;
    const spent = Store.all("redeem", (x) => x.who === who).reduce((s, x) => s + (x.cost || 0), 0);
    return { earned, choreStars, bonusStars, spent, balance: earned - spent };
  };
  L.kidStreak = (who) => {
    const days = new Set(Store.all("done", (x) => x.by === who && (x.stars || 0) > 0).map((x) => {
      const m = String(x.period || "").match(/^x?(\d{4}-\d{2}-\d{2})$/);
      return m ? m[1] : U.iso(new Date(x.at));
    }));
    let cur = U.today(), streak = 0;
    if (!days.has(U.iso(cur))) cur = U.addDays(cur, -1);
    while (days.has(U.iso(cur))) { streak++; cur = U.addDays(cur, -1); }
    return streak;
  };
  L.kidBadges = (who) => {
    const st = L.stars(who);
    const streak = L.kidStreak(who);
    const bonusCount = Store.all("bonusstar", (x) => x.who === who).length;
    const workoutCount = Store.all("workout", (w) => w.who === who).length;
    const moodCount = Store.all("mood", (m) => m.who === who).length;
    const bestGame = Math.max(+((Store.get("starcatch_" + who) || {}).best || 0), +(Store.local("starCatchBest") || 0));
    return [
      { id: "first_star", emoji: "🌟", title: "First Star", desc: "Earn your very first star", unlocked: st.earned >= 1, progress: st.earned >= 1 ? "Unlocked!" : "1 star to go" },
      { id: "stars_10", emoji: "🍪", title: "10-Star Club", desc: "Earn 10 stars", unlocked: st.earned >= 10, progress: st.earned >= 10 ? "Unlocked!" : `${10 - st.earned} ⭐ to go` },
      { id: "stars_25", emoji: "🚀", title: "Rising Star", desc: "Earn 25 stars", unlocked: st.earned >= 25, progress: st.earned >= 25 ? "Unlocked!" : `${25 - st.earned} ⭐ to go` },
      { id: "stars_50", emoji: "🏆", title: "Superstar", desc: "Earn 50 stars", unlocked: st.earned >= 50, progress: st.earned >= 50 ? "Unlocked!" : `${50 - st.earned} ⭐ to go` },
      { id: "stars_100", emoji: "👑", title: "Star Legend", desc: "Earn 100 stars", unlocked: st.earned >= 100, progress: st.earned >= 100 ? "Unlocked!" : `${100 - st.earned} ⭐ to go` },
      { id: "stars_250", emoji: "💎", title: "Mega Legend", desc: "Earn 250 stars", unlocked: st.earned >= 250, progress: st.earned >= 250 ? "Unlocked!" : `${250 - st.earned} ⭐ to go` },
      { id: "streak_3", emoji: "🔥", title: "3-Day Streak", desc: "Do chores 3 days in a row", unlocked: streak >= 3, progress: streak >= 3 ? "Unlocked!" : `${streak}/3 days` },
      { id: "streak_7", emoji: "⚡", title: "7-Day Streak", desc: "Do chores 7 days in a row", unlocked: streak >= 7, progress: streak >= 7 ? "Unlocked!" : `${streak}/7 days` },
      { id: "helper", emoji: "💛", title: "Extra Helper", desc: "Earn a bonus star from Mom or Dad", unlocked: bonusCount >= 1, progress: bonusCount >= 1 ? "Unlocked!" : "Help out!" },
      { id: "workouts_3", emoji: "💪", title: "Active Kid", desc: "Log 3 workouts", unlocked: workoutCount >= 3, progress: workoutCount >= 3 ? "Unlocked!" : `${workoutCount}/3 workouts` },
      { id: "mood_5", emoji: "😊", title: "Feelings Pro", desc: "Share 5 mood check-ins", unlocked: moodCount >= 5, progress: moodCount >= 5 ? "Unlocked!" : `${moodCount}/5 check-ins` },
      { id: "game_15", emoji: "🎯", title: "Star Catcher", desc: "Score 15+ in Star Catch", unlocked: bestGame >= 15, progress: bestGame >= 15 ? "Unlocked!" : `Best: ${bestGame}/15` },
    ];
  };

  /* ==========================================================================
     MEALS + GROCERY
     ========================================================================== */
  L.SLOTS = [["breakfast", "Breakfast", "🍳"], ["lunch", "Lunch", "🥗"], ["school", "School lunch", "🎒"], ["dinner", "Dinner", "🍽️"], ["snack", "Snacks", "🍎"]];
  L.AISLES = [
    ["produce", "Produce", "🥬"], ["meat", "Meat & Seafood", "🥩"], ["dairy", "Dairy & Eggs", "🥚"], ["bakery", "Bakery", "🥖"],
    ["pantry", "Pantry", "🥫"], ["frozen", "Frozen", "🧊"], ["snacks", "Snacks", "🍿"], ["beverages", "Beverages", "🧃"],
    ["household", "Household", "🧻"], ["baby", "Baby Supplies", "🍼"], ["other", "Other", "🛒"],
  ];
  L.aisle = (k) => L.AISLES.find((a) => a[0] === k) || L.AISLES[L.AISLES.length - 1];
  L.planFor = (dateStr) => Store.all("plan", (p) => p.date === dateStr);
  /* Keep "leftovers for lunch" tied to the dinner they came from. Call after a dinner is changed, moved or
     removed: the next-day leftover lunch follows the dinner's recipe and date, and goes away with it.
     Only leftover lunches are touched; a lunch someone picked on purpose is never replaced. */
  L.syncLeftovers = (oldDinner, newDinner) => {
    const nextDay = (iso) => U.iso(U.addDays(U.parse(iso), 1));
    const findLeft = (d) => d && d.recipe && L.planFor(nextDay(d.date)).find((x) => x.slot === "lunch" && x.leftover && x.recipe === d.recipe);
    const left = findLeft(oldDinner);
    if (!left) return null;
    if (!newDinner || !newDinner.recipe || newDinner.slot !== "dinner") { Store.del(left.id); return "removed"; }
    const nd = nextDay(newDinner.date), blocker = L.planFor(nd).find((x) => x.slot === "lunch" && x.id !== left.id);
    if (blocker && !blocker.leftover) { Store.del(left.id); return "removed"; }     // next day already has a chosen lunch
    if (blocker) Store.del(blocker.id);
    Store.patch(left.id, { date: nd, recipe: newDinner.recipe });
    return "updated";
  };
  /* ---------- Ate out: a past dinner that was replaced by eating out ----------
     plan.ateOut = { at, wasted: <recipe id that was planned>, bought: true|false }
     bought = that dinner's groceries were in the Fry's order, so the food was paid for and not cooked. */
  L.OUT_ID = "recipe_m_out";
  L.isOut = (p) => !!p && (p.recipe === L.OUT_ID || !!p.ateOut);
  /* Groceries bought but not cooked: the recipe this past dinner was ordered for, if it never got made.
     Covers "ate out" and "swapped to something else after ordering". Not waste if that recipe was cooked
     on another day of the same shopping week, or the family said they used the groceries anyway. */
  L.skippedRecipe = (p) => {
    if (!p || p.slot !== "dinner" || p.leftover || p.groceriesUsed || p.date >= U.iso(U.today())) return null;
    const trip = L.tripRec(L.trip(U.parse(p.date)).start);
    let orig = p.ateOut && p.ateOut.bought ? p.ateOut.wasted : null;
    if (!orig && trip && trip.recipes && trip.recipes[p.id] && trip.recipes[p.id] !== p.recipe) orig = trip.recipes[p.id];
    if (!orig || orig === p.recipe || orig === L.OUT_ID) return null;
    if (trip && L.tripMeals(trip.start).some((x) => x.id !== p.id && x.recipe === orig && x.date < U.iso(U.today()))) return null;
    return orig;
  };
  L.outStats = (fromIso, toIso) => {
    const dinners = Store.all("plan", (p) => p.slot === "dinner" && !p.leftover && p.date >= fromIso && p.date <= toIso && Store.get(p.recipe));
    const out = dinners.filter(L.isOut), skipped = dinners.filter((p) => L.skippedRecipe(p));
    const skippedOut = skipped.filter(L.isOut).length;
    return { dinners: dinners.length, out: out.length, skipped: skipped.length, skippedOut, swapped: skipped.length - skippedOut,
      pct: dinners.length ? Math.round((out.length / dinners.length) * 100) : 0,
      wastedRecipes: skipped.map(L.skippedRecipe) };
  };
  /* ---------- Theme nights: Taco Tuesday, Friday Pizza Night ----------
     A theme shows (calendar, Meals) only when that night's planned dinner actually fits it,
     so a week that's already been shopped for never claims a theme it can't cook. */
  L.THEMES = [
    { dow: 2, key: "taco", name: "Taco Tuesday", emoji: "🌮", re: /taco/i, prefer: "recipe_m_tacos" },
    { dow: 5, key: "pizza", name: "Pizza Night", emoji: "🍕", re: /pizza/i, prefer: "recipe_m_pizza" },
  ];
  L.themeNight = (d) => L.THEMES.find((t) => t.dow === d.getDay()) || null;
  L.themeFor = (iso) => {
    const t = L.themeNight(U.parse(iso)); if (!t) return null;
    const p = L.planFor(iso).find((x) => x.slot === "dinner" && !x.leftover), r = p && Store.get(p.recipe);
    return r && t.re.test(r.name) ? t : null;
  };
  L.planWeek = (monday) => { const out = {}; for (let i = 0; i < 7; i++) { const k = U.iso(U.addDays(monday, i)); out[k] = L.planFor(k); } return out; };
  const SING = { cups: "cup", heads: "head", pints: "pint", jars: "jar", crowns: "crown", bunches: "bunch", bags: "bag", scoops: "scoop", cans: "can", loaves: "loaf", packets: "packet", packs: "pack", boxes: "box", tubs: "tub", slices: "slice" };
  const PLUR = Object.fromEntries(Object.entries(SING).map(([p, s]) => [s, p]));
  L.unitNorm = (u) => (u ? (PLUR[u] || u).toLowerCase() : "");
  L.qtyText = (q, u) => { if (q == null || q === "") return u || ""; u = L.unitNorm(u); if (+q <= 1 && SING[u]) u = SING[u]; return U.frac(+q) + (u ? " " + u : ""); };
  /* Combine every ingredient from plans in [monday, monday+7) → [{name, qty, unit, cat, meals[]}] */
  /* Who eats each meal. Levi counts when he's with us at mealtime (not school-day lunches). Babies don't count. */
  const MEAL_T = { breakfast: "06:30", lunch: "12:00", school: "07:30", snack: "15:30", dinner: "17:30" };
  L.needsSchoolLunch = (iso) => {
    const p = plan(), kid = p && p.enabled !== false ? p.kid : null;
    if (!kid) return false;
    const s = L.sideAt(W(iso, MEAL_T.school));
    return !!(s && s.side === "home" && L.isSchoolDay(iso, p) && !L.isAbsent(iso, p));
  };
  L.diners = (iso, slot) => {
    const p = plan(), kid = p && p.enabled !== false ? p.kid : null;
    if (slot === "school") return L.needsSchoolLunch(iso) ? [kid] : [];
    return H.members().filter((m) => !m.baby).filter((m) => {
      if (m.id !== kid) return true;
      const s = L.sideAt(W(iso, MEAL_T[slot] || "12:00"));
      if (!s || s.side !== "home") return false;
      if (slot === "lunch" && L.isSchoolDay(iso, p) && !L.isAbsent(iso, p)) return false;
      return true;
    }).map((m) => m.id);
  };
  /* Servings to cook for a plan. Dinners include tomorrow's leftover lunch. null = legacy (use recipe as written). */
  L.servings = (p) => {
    if (!p || p.leftover) return 0;
    if (!p.auto) return typeof p.servings === "number" ? p.servings : null;
    let n = L.diners(p.date, p.slot).length;
    if (p.slot === "dinner") {
      const nd = U.iso(U.addDays(U.parse(p.date), 1));
      L.planFor(nd).forEach((x) => { if (x.leftover && x.recipe === p.recipe) n += L.diners(nd, x.slot).length; });
    }
    return n;
  };
  L.leftoverServings = (p) => (p && p.leftover ? L.diners(p.date, p.slot).length : 0);
  /* Meals & Grocery weeks follow the pickup: shop day (default Wednesday) → the day before the next shop day.
     One order feeds exactly those 7 days. The rest of the hub (calendar, chores, fitness) stays Sunday → Saturday. */
  L.shopDay = () => Store.settings().shopDay ?? 3;
  L.tripStart = (d = U.today()) => { const sd = L.shopDay(); const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() - sd + 7) % 7)); return x; };
  L.shopDate = (d = U.today()) => L.tripStart(d);
  /* A week covers pickup day → the day before the next pickup. Ordering records a "trip" so every screen knows what's stocked. */
  L.trip = (d = U.today()) => { const s = L.tripStart(d); return { start: U.iso(s), end: U.iso(U.addDays(s, 6)), startD: s }; };
  L.tripRec = (startIso) => Store.get("trip_" + startIso);
  L.tripMeals = (startIso) => { const out = []; for (let i = 0; i < 7; i++) { const k = U.iso(U.addDays(U.parse(startIso), i)); L.planFor(k).forEach((p) => { if (!p.leftover && p.recipe && Store.get(p.recipe)) out.push(p); }); } return out; };
  /* Meals added after the order was placed aren't in it. */
  L.inOrder = (p) => {
    const t = L.tripRec(L.trip(U.parse(p.date)).start); if (!t) return false;
    if (t.recipes) return t.recipes[p.id] === p.recipe;            // exact snapshot taken when ordered
    return !p.createdAt || p.createdAt <= (t.at || 0);
  };
  L.snapshot = (startIso) => Object.fromEntries(L.tripMeals(startIso).map((p) => [p.id, p.recipe]));
  L.groceryStatus = (d = U.today()) => {
    const cur = L.trip(d), rec = L.tripRec(cur.start), next = U.iso(U.addDays(cur.startD, 7)), nextRec = L.tripRec(next);
    const missing = rec ? L.tripMeals(cur.start).filter((p) => p.date >= U.iso(d) && !L.inOrder(p)) : [];
    const stockedThrough = nextRec ? U.iso(U.addDays(U.parse(next), 6)) : rec ? cur.end : null;
    return { ...cur, rec, next, nextRec, missing, stockedThrough, daysToNext: U.daysBetween(d, U.parse(next)), shopToday: d.getDay() === L.shopDay() && !rec };
  };
  /* Store package sizes, so "7 cups spinach" becomes "2 × 5 oz tub". */
  L.BUY = {
    "eggs|": [12, "dozen"], "spinach|cups": [5, "5 oz tub"], "spring mix|cups": [10, "10 oz clamshell"], "berries|cups": [3, "1 lb clamshell"],
    "plain greek yogurt|cups": [4, "32 oz tub"], "cottage cheese|cups": [3, "24 oz tub"], "shredded cheese|cups": [2, "8 oz bag"], "mozzarella, shredded|cups": [2, "8 oz bag"],
    "unsweetened almond milk|cups": [8, "½ gal carton"], "frozen berries|cups": [6, "3 lb bag"], "feta|cups": [1, "6 oz tub"], "parmesan|cups": [1.5, "5 oz tub"],
    "almonds|cups": [3, "1 lb bag"], "walnuts|cups": [2, "8 oz bag"], "old-fashioned oats|cups": [10, "18 oz canister"], "quinoa (dry)|cups": [2, "12 oz bag"],
    "chia seeds|tbsp": [24, "12 oz bag"], "pumpkin seeds|tbsp": [16, "8 oz bag"], "peanut butter|tbsp": [30, "16 oz jar"], "protein powder|scoops": [30, "2 lb tub"],
    "butter|tbsp": [32, "1 lb box (4 sticks)"], "chicken broth|cups": [4, "32 oz carton"], "sprouted-grain bread|slices": [20, "loaf"], "plain greek yogurt|cup": [4, "32 oz tub"],
  };
  L.buyText = (name, qty, unit) => { const b = L.BUY[String(name).toLowerCase() + "|" + (unit || "")]; return b && qty ? `${Math.ceil(qty / b[0] - 1e-9)} × ${b[1]}` : null; };
  const COUNT = new Set(["", "cans", "jars", "heads", "bunches", "packets", "bags", "loaves", "crowns", "pints", "packs", "boxes", "tubs"]);
  /* Combine every ingredient from plans in [start, start+days) → [{name, qty, unit, cat, meals[]}] */
  L.combine = (start, days = 7) => {
    const m = new Map();
    for (let i = 0; i < days; i++) {
      const k = U.iso(U.addDays(start, i));
      L.planFor(k).forEach((p) => {
        if (p.leftover) return;
        const r = p.recipe && Store.get(p.recipe); if (!r) return;
        const sv = L.servings(p); if (sv === 0) return;
        const scale = sv && r.serves ? sv / r.serves : 1;
        (r.ingredients || []).forEach((g) => {
          if (!g.item) return;
          const unit = L.unitNorm(g.unit), key = g.item.toLowerCase().trim() + "|" + unit;
          const e = m.get(key) || { name: g.item.trim(), unit, qty: 0, cat: g.aisle || "other", staple: g.q == null || g.q === "", meals: [] };
          if (g.q != null && g.q !== "") e.qty += +g.q * scale;
          if (!e.meals.includes(r.name)) e.meals.push(r.name);
          m.set(key, e);
        });
      });
    }
    return [...m.values()].map((e) => {
      let q = e.qty;
      /* Whole items round up unless only a sliver over (1.25 tubs → 1); weights to ¼ lb; volumes to ¼ cup/tbsp. */
      if (q) q = COUNT.has(e.unit) ? Math.max(1, Math.ceil(q - 0.3)) : e.unit === "lb" ? Math.ceil(q * 4 - 1e-9) / 4 : Math.max(0.25, Math.round(q * 4) / 4);
      return { ...e, qty: q || null };
    });
  };

  /* ==========================================================================
     STEPS + WEATHER
     ========================================================================== */
  L.steps = (who, dateStr = U.iso(U.today())) => (Store.get(`steps_${who}_${dateStr}`) || {}).n || 0;
  L.stepGoal = (who) => { const m = H.member(who); return (m && m.stepGoal) || Store.settings().stepGoal || 10000; };

  const WMO = { 0: ["Clear", "☀️"], 1: ["Mostly clear", "🌤️"], 2: ["Partly cloudy", "⛅"], 3: ["Cloudy", "☁️"], 45: ["Fog", "🌫️"], 48: ["Fog", "🌫️"], 51: ["Drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Drizzle", "🌦️"], 61: ["Rain", "🌧️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"], 66: ["Freezing rain", "🌧️"], 67: ["Freezing rain", "🌧️"], 71: ["Snow", "🌨️"], 73: ["Snow", "🌨️"], 75: ["Heavy snow", "❄️"], 80: ["Showers", "🌦️"], 81: ["Showers", "🌦️"], 82: ["Storms", "⛈️"], 95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm", "⛈️"], 99: ["Thunderstorm", "⛈️"] };
  L.wmo = (c) => WMO[c] || ["—", "🌡️"];
  L.weather = async (force = false) => {
    const s = Store.settings(), loc = s.location || { name: "Queen Creek, AZ", lat: 33.2487, lon: -111.6343 };
    const cache = Store.local("weather");
    if (!force && cache && cache.key === `${loc.lat},${loc.lon}` && Date.now() - cache.at < 30 * 60000) return cache.data;
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,relative_humidity_2m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=6`;
    const res = await fetch(url);
    if (!res.ok) throw new Error("weather " + res.status);
    const data = await res.json();
    data.locName = loc.name;
    Store.local("weather", { key: `${loc.lat},${loc.lon}`, at: Date.now(), data });
    return data;
  };
  L.geocode = async (q) => {
    const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json&countryCode=US`);
    const j = await r.json();
    return (j.results || []).map((x) => ({ name: `${x.name}${x.admin1 ? ", " + x.admin1 : ""}`, lat: x.latitude, lon: x.longitude }));
  };

  /* ---------- greetings & encouragement ---------- */
  L.greeting = (d = new Date()) => { const h = d.getHours(); return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
  const CHEERS = ["Let’s make today count!", "Small steps, big goals.", "Teamwork makes the dream work.", "Together is our favorite place.", "One good choice at a time.", "We’ve got this, McGees.", "Progress over perfection."];
  /* ---------- Verse of the day (NIV). Same verse on every device; changes at midnight. ---------- */
  const VERSES = [
    ["Joshua 1:9", "Be strong and courageous. Do not be afraid; do not be discouraged, for the LORD your God will be with you wherever you go.", "Do one brave thing today, and share it at dinner."],
    ["Proverbs 3:5–6", "Trust in the LORD with all your heart and lean not on your own understanding; in all your ways submit to him, and he will make your paths straight.", "Pray together before a big decision today."],
    ["Philippians 4:13", "I can do all this through him who gives me strength.", "Tackle the hardest task first."],
    ["Isaiah 40:31", "But those who hope in the LORD will renew their strength. They will soar on wings like eagles; they will run and not grow weary, they will walk and not be faint.", "Take a family walk, even ten minutes."],
    ["Joshua 24:15", "But as for me and my household, we will serve the LORD.", "Find one way to serve someone outside our home."],
    ["Colossians 3:23", "Whatever you do, work at it with all your heart, as working for the Lord, not for human masters.", "Do today’s chores with joy, no reminders needed."],
    ["Galatians 6:9", "Let us not become weary in doing good, for at the proper time we will reap a harvest if we do not give up.", "Finish every chore on the board today."],
    ["Psalm 118:24", "The LORD has done it this very day; let us rejoice today and be glad.", "Share one thing you’re thankful for at dinner."],
    ["Lamentations 3:22–23", "Because of the LORD’s great love we are not consumed, for his compassions never fail. They are new every morning; great is your faithfulness.", "Fresh start: let go of yesterday’s frustrations."],
    ["1 Corinthians 16:14", "Do everything in love.", "Speak kindly, especially when you’re tired."],
    ["Ephesians 4:32", "Be kind and compassionate to one another, forgiving each other, just as in Christ God forgave you.", "Be quick to say “I’m sorry” and “I forgive you.”"],
    ["Psalm 46:1", "God is our refuge and strength, an ever-present help in trouble.", "Bring one worry to God together tonight."],
    ["Matthew 6:33", "But seek first his kingdom and his righteousness, and all these things will be given to you as well.", "Start the day with five quiet minutes of prayer."],
    ["Romans 8:28", "And we know that in all things God works for the good of those who love him, who have been called according to his purpose.", "Look for the good in a hard moment."],
    ["Proverbs 22:6", "Start children off on the way they should go, and even when they are old they will not turn from it.", "Teach the kids something new today."],
    ["Psalm 127:3", "Children are a heritage from the LORD, offspring a reward from him.", "Give each child ten minutes of undivided attention."],
    ["1 Thessalonians 5:16–18", "Rejoice always, pray continually, give thanks in all circumstances; for this is God’s will for you in Christ Jesus.", "Gratitude round at dinner: three things each."],
    ["Hebrews 12:1", "…let us run with perseverance the race marked out for us.", "Hit your step goal, and cheer each other on."],
    ["1 Timothy 4:8", "For physical training is of some value, but godliness has value for all things, holding promise for both the present life and the life to come.", "Move your body and feed your spirit today."],
    ["1 Corinthians 6:19", "Do you not know that your bodies are temples of the Holy Spirit, who is in you, whom you have received from God?", "Choose a nourishing meal and drink plenty of water."],
    ["Psalm 23:1", "The LORD is my shepherd, I lack nothing.", "Rest well tonight: screens off early."],
    ["Matthew 11:28", "Come to me, all you who are weary and burdened, and I will give you rest.", "Trade off a 20-minute break for each other."],
    ["Isaiah 41:10", "So do not fear, for I am with you; do not be dismayed, for I am your God. I will strengthen you and help you; I will uphold you with my righteous right hand.", "Pray for each other by name."],
    ["Proverbs 16:3", "Commit to the LORD whatever you do, and he will establish your plans.", "Look over the week’s plan together tonight."],
    ["Psalm 37:4", "Take delight in the LORD, and he will give you the desires of your heart.", "Talk about one dream for our family."],
    ["John 13:34", "A new command I give you: Love one another. As I have loved you, so you must love one another.", "Do a secret kindness for someone at home."],
    ["1 John 4:19", "We love because he first loved us.", "Tell each person one thing you love about them."],
    ["Micah 6:8", "He has shown you, O mortal, what is good. And what does the LORD require of you? To act justly and to love mercy and to walk humbly with your God.", "Help a neighbor or friend this week."],
    ["Romans 12:12", "Be joyful in hope, patient in affliction, faithful in prayer.", "Choose patience in one tough moment."],
    ["Psalm 133:1", "How good and pleasant it is when God’s people live together in unity!", "Eat dinner together with no phones."],
    ["Ecclesiastes 4:12", "Though one may be overpowered, two can defend themselves. A cord of three strands is not quickly broken.", "Mom and Dad: a 10-minute check-in tonight."],
    ["Nehemiah 8:10", "Do not grieve, for the joy of the LORD is your strength.", "Put on music during cleanup."],
    ["James 1:19", "Everyone should be quick to listen, slow to speak and slow to become angry.", "Listen first in every conversation today."],
    ["Proverbs 17:22", "A cheerful heart is good medicine, but a crushed spirit dries up the bones.", "Share a laugh: bring a joke to dinner."],
    ["2 Timothy 1:7", "For the Spirit God gave us does not make us timid, but gives us power, love and self-discipline.", "Keep one healthy habit, even when no one’s watching."],
    ["Psalm 90:12", "Teach us to number our days, that we may gain a heart of wisdom.", "Make a memory: take a family photo today."],
    ["Mark 10:27", "With man this is impossible, but not with God; all things are possible with God.", "Pray boldly about something big."],
    ["Philippians 4:6", "Do not be anxious about anything, but in every situation, by prayer and petition, with thanksgiving, present your requests to God.", "Turn worries into prayers tonight."],
    ["Zephaniah 3:17", "The LORD your God is with you, the Mighty Warrior who saves. He will take great delight in you; in his love he will no longer rebuke you, but will rejoice over you with singing.", "Sing a worship song together."],
    ["Psalm 46:10", "Be still, and know that I am God.", "Find five quiet minutes together before bed."],
  ];
  L.verse = (d = U.today(), offset = 0) => {
    const day = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    const [ref, text, focus] = VERSES[(((day + offset) % VERSES.length) + VERSES.length) % VERSES.length];
    return { ref, text, focus };
  };
  L.cheer = (d = U.today()) => CHEERS[(d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate()) % CHEERS.length];
})();
