/* ============================================================================
   McGee Family Hub — Fitness: step trends, leaderboard, streaks, records.
   Friendly competition: ranked by average steps per logged day, so a forgotten
   day or a week at Dad's doesn't count against anyone.
   ============================================================================ */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;
  const st = (H.fitState = { period: "week", offset: 0 });
  const STEPS_PER_MILE = 2000; // common average; varies with stride

  /* ---------- data ---------- */
  const stepMap = () => { const m = {}; Store.all("steps").forEach((r) => { (m[r.who] = m[r.who] || {})[r.date] = r.n || 0; }); return m; };
  const people = () => H.members().filter((m) => !m.baby);
  const isoList = (a, b) => { const out = []; for (let d = new Date(a); d <= b; d = U.addDays(d, 1)) out.push(U.iso(d)); return out; };

  const range = (period, offset) => {
    const t = U.today();
    if (period === "week") { const s = U.addDays(U.startOfWeek(t, Store.settings().weekStart || 0), offset * 7); return { start: s, end: U.addDays(s, 6) }; }
    if (period === "month") { const s = new Date(t.getFullYear(), t.getMonth() + offset, 1); return { start: s, end: new Date(s.getFullYear(), s.getMonth() + 1, 0) }; }
    const y = t.getFullYear() + offset; return { start: new Date(y, 0, 1), end: new Date(y, 11, 31) };
  };
  const label = (period, r) => period === "week" ? `${U.fmtDate(r.start, { month: "short", day: "numeric" })} – ${U.fmtDate(r.end, { month: "short", day: "numeric" })}`
    : period === "month" ? U.fmtDate(r.start, { month: "long", year: "numeric" }) : String(r.start.getFullYear());

  const statsFor = (map, who, days) => {
    const g = L.stepGoal(who); let total = 0, logged = 0, goalDays = 0, best = null;
    days.forEach((d) => { const n = (map[who] || {})[d] || 0; if (!n) return; total += n; logged++; if (n >= g) goalDays++; if (!best || n > best.n) best = { n, date: d }; });
    return { total, logged, goalDays, best, avg: logged ? Math.round(total / logged) : 0 };
  };
  const streak = (map, who, upTo = U.today()) => {
    const g = L.stepGoal(who), m = map[who] || {}; let d = new Date(upTo);
    if (!((m[U.iso(d)] || 0) >= g)) d = U.addDays(d, -1); // today still in progress
    let n = 0; while ((m[U.iso(d)] || 0) >= g) { n++; d = U.addDays(d, -1); }
    return n;
  };
  const longestStreak = (map, who) => {
    const g = L.stepGoal(who), dates = Object.keys(map[who] || {}).filter((d) => map[who][d] >= g).sort();
    let best = 0, run = 0, prev = null;
    dates.forEach((d) => { run = prev && U.daysBetween(U.parse(prev), U.parse(d)) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = d; });
    return best;
  };

  /* ---------- view ---------- */
  st.tab = st.tab || "steps";
  const tabs = () => `<div class="seg fit-tabs">${[["steps", "👣 Steps"], ["workouts", "🏋️ Workouts"]].map(([k, l]) => `<button class="${st.tab === k ? "on" : ""}" data-act="fitTab" data-t="${k}">${l}</button>`).join("")}</div>`;
  H.fitTabs = tabs;
  H.act("fitTab", (el) => { st.tab = el.dataset.t; H.go(st.tab === "workouts" ? "fitness/workouts" : "fitness"); });

  H.view("fitness", (arg) => {
    st.tab = arg === "workouts" ? "workouts" : "steps";
    if (st.tab === "workouts" && H.workoutsView) return H.workoutsView();
    const map = stepMap(), ppl = people(), today = U.iso(U.today());
    const r = range(st.period, st.offset), days = isoList(r.start, r.end).filter((d) => d <= today);
    // Compare like with like: the same number of days into the previous period (a partial week vs a partial week)
    const prev = range(st.period, st.offset - 1), prevDays = isoList(prev.start, prev.end).slice(0, days.length);
    const rows = ppl.map((m) => ({ m, s: statsFor(map, m.id, days), p: statsFor(map, m.id, prevDays), streak: streak(map, m.id), longest: longestStreak(map, m.id) }))
      .sort((a, b) => b.s.avg - a.s.avg || b.s.total - a.s.total);
    const famTotal = rows.reduce((a, x) => a + x.s.total, 0), famGoal = rows.reduce((a, x) => a + x.s.goalDays, 0);
    const topStreak = [...rows].sort((a, b) => b.streak - a.streak)[0];
    const champ = lastWeekChamp(map, ppl);

    return `
      <div class="page-head"><div><div class="eyebrow">Fitness &amp; Wellness</div><h1 class="display">Stronger together</h1></div>
        <div class="actions">${ppl.map((m) => `<button class="btn" data-act="logSteps" data-who="${m.id}">${ui.avatar(m, 26)} Log</button>`).join("")}</div></div>
      ${tabs()}

      ${champ ? `<div class="card champ"><span class="champ-cup" aria-hidden="true">🏆</span><div><div class="eyebrow">Last week’s champion</div><div class="h2">${U.esc(champ.m.name)} · ${U.nf(champ.avg)} steps a day</div></div>${ui.avatar(champ.m, 56)}</div>` : ""}

      <div class="fit-bar">
        <div class="seg">${[["week", "Week"], ["month", "Month"], ["year", "Year"]].map(([k, l]) => `<button class="${st.period === k ? "on" : ""}" data-act="fitPeriod" data-p="${k}">${l}</button>`).join("")}</div>
        <div class="fit-nav"><button class="btn sm icon ghost" data-act="fitPrev" aria-label="Previous">${I.left}</button><b>${label(st.period, r)}</b><button class="btn sm icon ghost" data-act="fitNext" aria-label="Next" ${st.offset >= 0 ? "disabled" : ""}>${I.right}</button>${st.offset ? `<button class="btn sm ghost" data-act="fitNow">Now</button>` : ""}</div>
      </div>

      <div class="grid fit-kpis">
        ${kpi("👣", "Family steps", U.nf(famTotal), trendTxt(famTotal, rows.reduce((a, x) => a + x.p.total, 0)))}
        ${kpi("🛣️", "Family miles", `${U.nf(Math.round(famTotal / STEPS_PER_MILE))}`, `about ${U.nf(STEPS_PER_MILE)} steps a mile`)}
        ${kpi("🎯", "Goal days hit", U.nf(famGoal), `${U.plural(days.length, "day")} so far`)}
        ${kpi("🔥", "Hottest streak", topStreak && topStreak.streak ? `${topStreak.streak} ${topStreak.streak === 1 ? "day" : "days"}` : "—", topStreak && topStreak.streak ? U.esc(topStreak.m.name) : "Hit a goal to start one")}
      </div>

      <div class="grid fit-main">
        <section class="card">
          <div class="card-head"><div class="h2"><span class="ico">${I.star}</span>Leaderboard</div><span class="small muted">Ranked by average per logged day</span></div>
          <div class="lb">${rows.map((x, i) => lbRow(x, i, days.length)).join("")}</div>
        </section>
        <section class="card">
          <div class="card-head"><div class="h2"><span class="ico">${I.walk}</span>${st.period === "year" ? "Steps by month" : "Steps by day"}</div>
            <div class="legend" style="margin:0">${ppl.map((m) => `<span><i style="background:${U.esc(m.color)}"></i>${U.esc(m.name)}</span>`).join("")}</div></div>
          ${chart(map, ppl, r)}
        </section>
      </div>

      <section class="card" style="margin-top:var(--gap)">
        <div class="card-head"><div class="h2"><span class="ico">${I.goal || I.star}</span>Personal records</div><span class="small muted">All time</span></div>
        <div class="grid recs">${ppl.map((m) => recCard(map, m)).join("")}${famBest(map, ppl)}</div>
      </section>`;
  });

  const kpi = (e, l, v, sub) => `<div class="card kpi"><div class="kpi-e" aria-hidden="true">${e}</div><div class="eyebrow">${l}</div><div class="kpi-v num">${v}</div><div class="small muted">${sub}</div></div>`;
  const trendTxt = (now, before) => { if (!before) return "First period logged"; const p = Math.round(((now - before) / before) * 100); return p === 0 ? "Same pace as last time" : `${p > 0 ? "▲" : "▼"} ${Math.abs(p)}% vs same point last ${st.period}`; };

  const lbRow = (x, i, nDays) => {
    const medal = x.s.avg ? ["🥇", "🥈", "🥉"][i] || `<span class="num">${i + 1}</span>` : "·";
    const pct = Math.min(100, Math.round((x.s.avg / L.stepGoal(x.m.id)) * 100));
    const tr = x.p.avg && x.s.avg ? Math.round(((x.s.avg - x.p.avg) / x.p.avg) * 100) : null;
    return `<button class="lb-row" data-act="logSteps" data-who="${x.m.id}" style="--c:${U.esc(x.m.color)}">
      <span class="lb-medal">${medal}</span>${ui.avatar(x.m, 44)}
      <div class="grow"><div class="lb-top"><b>${U.esc(x.m.name)}</b>${x.streak ? `<span class="chip">🔥 ${x.streak}</span>` : ""}${tr != null ? `<span class="small ${tr >= 0 ? "up" : "down"}">${tr >= 0 ? "▲" : "▼"} ${Math.abs(tr)}%</span>` : ""}</div>
        <div class="bar"><i style="width:${pct}%;background:${U.esc(x.m.color)}"></i></div>
        <div class="small muted">${x.s.logged ? `${U.nf(x.s.total)} total · goal hit ${x.s.goalDays} of ${nDays} days` : "No steps logged yet. Tap to add."}</div></div>
      <div class="lb-avg"><div class="num">${x.s.avg ? U.nf(x.s.avg) : "—"}</div><div class="tiny faint">per day</div></div></button>`;
  };

  const chart = (map, ppl, r) => {
    const today = U.iso(U.today()); let buckets;
    if (st.period === "year") buckets = Array.from({ length: 12 }, (_, i) => { const s = new Date(r.start.getFullYear(), i, 1), e = new Date(r.start.getFullYear(), i + 1, 0); return { key: i, label: U.monthName(s, "narrow"), title: U.monthName(s), days: isoList(s, e).filter((d) => d <= today) }; });
    else buckets = isoList(r.start, r.end).map((d, i) => { const dt = U.parse(d); return { key: d, label: st.period === "week" ? U.dayName(dt, "narrow") : (i === 0 || (i + 1) % 5 === 0 ? String(dt.getDate()) : ""), title: U.fmtDate(dt), days: d <= today ? [d] : [], isToday: d === today }; });
    buckets.forEach((b) => { b.parts = ppl.map((m) => ({ m, n: b.days.reduce((a, d) => a + ((map[m.id] || {})[d] || 0), 0) })); b.total = b.parts.reduce((a, p) => a + p.n, 0); });
    const max = Math.max(1, ...buckets.map((b) => b.total));
    const empty = buckets.every((b) => !b.total);
    return `<div class="schart ${st.period}" role="img" aria-label="Stacked bar chart of steps">
      ${empty ? `<div class="empty schart-empty">No steps logged in this ${st.period} yet.</div>` : ""}
      ${buckets.map((b) => `<div class="sb ${b.isToday ? "today" : ""}" title="${U.esc(b.title)}: ${U.nf(b.total)} steps${b.parts.filter((p) => p.n).map((p) => `\n${p.m.name}: ${U.nf(p.n)}`).join("")}">
        <div class="sb-col"><div class="sb-stack" style="height:${(b.total / max) * 100}%">${b.parts.filter((p) => p.n).map((p) => `<i style="flex:${p.n};background:${U.esc(p.m.color)}"></i>`).join("")}</div></div>
        <span class="sb-l">${b.label}</span></div>`).join("")}
    </div>`;
  };

  const recCard = (map, m) => {
    const all = Object.entries(map[m.id] || {}).filter(([, n]) => n > 0), best = all.sort((a, b) => b[1] - a[1])[0];
    const lifetime = all.reduce((a, [, n]) => a + n, 0);
    return `<div class="rec" style="--c:${U.esc(m.color)}">${ui.avatar(m, 40)}<div><b>${U.esc(m.name)}</b>
      <div class="small muted">Best day: ${best ? `<b class="num">${U.nf(best[1])}</b> · ${U.fmtDate(U.parse(best[0]), { month: "short", day: "numeric" })}` : "—"}</div>
      <div class="small muted">Longest streak: <b class="num">${longestStreak(map, m.id)}</b> days · Lifetime: <b class="num">${U.nf(Math.round(lifetime / STEPS_PER_MILE))}</b> mi</div></div></div>`;
  };
  const famBest = (map, ppl) => {
    const byDay = {}; ppl.forEach((m) => Object.entries(map[m.id] || {}).forEach(([d, n]) => (byDay[d] = (byDay[d] || 0) + n)));
    const best = Object.entries(byDay).sort((a, b) => b[1] - a[1])[0];
    return `<div class="rec fam"><span style="font-size:30px">🏡</span><div><b>Family best day</b><div class="small muted">${best ? `<b class="num">${U.nf(best[1])}</b> steps together · ${U.fmtDate(U.parse(best[0]), { month: "short", day: "numeric", year: "numeric" })}` : "Log some steps to set the record."}</div></div></div>`;
  };
  const lastWeekChamp = (map, ppl) => {
    const r = range("week", -1), days = isoList(r.start, r.end);
    const best = ppl.map((m) => ({ m, ...statsFor(map, m.id, days) })).filter((x) => x.logged >= 3).sort((a, b) => b.avg - a.avg)[0];
    return best && best.avg ? best : null;
  };

  H.act("fitPeriod", (el) => { st.period = el.dataset.p; st.offset = 0; H.render(); });
  H.act("fitPrev", () => { st.offset--; H.render(); });
  H.act("fitNext", () => { if (st.offset < 0) { st.offset++; H.render(); } });
  H.act("fitNow", () => { st.offset = 0; H.render(); });
})();
