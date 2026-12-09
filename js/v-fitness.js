/* ============================================================================
   McGee Family Hub — Fitness: step trends, leaderboard, streaks, records.
   Friendly competition: ranked by average steps per logged day, so a forgotten
   day or a week at Dad's doesn't count against anyone.
   ============================================================================ */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;
  const st = (H.fitState = { period: "week", offset: 0 });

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
    const map = stepMap(), today = U.iso(U.today());
    const ppl = people().filter((m) => Object.values(map[m.id] || {}).some((n) => n > 0) || !m.kid);
    const r = range(st.period, st.offset), days = isoList(r.start, r.end).filter((d) => d <= today);
    // Compare like with like: the same number of days into the previous period (a partial week vs a partial week)
    const prev = range(st.period, st.offset - 1), prevDays = isoList(prev.start, prev.end).slice(0, days.length);
    const rows = ppl.map((m) => ({ m, s: statsFor(map, m.id, days), p: statsFor(map, m.id, prevDays), streak: streak(map, m.id), longest: longestStreak(map, m.id) }))
      .sort((a, b) => b.s.avg - a.s.avg || b.s.total - a.s.total);
    const famTotal = rows.reduce((a, x) => a + x.s.total, 0), famGoal = rows.reduce((a, x) => a + x.s.goalDays, 0);
    const topStreak = [...rows].sort((a, b) => b.streak - a.streak)[0];
    const topBest = [...rows].filter((x) => x.s.best).sort((a, b) => b.s.best.n - a.s.best.n)[0];
    const champ = lastWeekChamp(map, ppl);

    return `
      <div class="page-head"><div><div class="eyebrow">Fitness &amp; Wellness</div><h1 class="display">Stronger together</h1></div>
        <div class="actions">${people().map((m) => `<button class="btn" data-act="logSteps" data-who="${m.id}">${ui.avatar(m, 26)} Log</button>`).join("")}</div></div>
      ${tabs()}

      ${champ ? `<div class="card champ"><span class="champ-cup" aria-hidden="true">🏆</span><div><div class="eyebrow">Last week’s champion</div><div class="h2">${U.esc(champ.m.name)} · ${U.nf(champ.avg)} steps a day</div></div>${ui.avatar(champ.m, 56)}</div>` : ""}

      <div class="fit-bar">
        <div class="seg">${[["week", "Week"], ["month", "Month"], ["year", "Year"]].map(([k, l]) => `<button class="${st.period === k ? "on" : ""}" data-act="fitPeriod" data-p="${k}">${l}</button>`).join("")}</div>
        <div class="fit-nav"><button class="btn sm icon ghost" data-act="fitPrev" aria-label="Previous">${I.left}</button><b>${label(st.period, r)}</b><button class="btn sm icon ghost" data-act="fitNext" aria-label="Next" ${st.offset >= 0 ? "disabled" : ""}>${I.right}</button>${st.offset ? `<button class="btn sm ghost" data-act="fitNow">Now</button>` : ""}</div>
      </div>

      ${todayPanel(map, ppl)}
      ${periodCalendar(map, ppl, r)}
      <div class="grid fit-kpis k5">
        ${(() => { const pd = rows.reduce((a, x) => a + x.s.logged, 0), avg = pd ? Math.round(famTotal / pd) : 0, g = L.stepGoal(ppl[0] ? ppl[0].id : "ben"); return kpi("🎯", "Avg per person", avg ? U.nf(avg) : "—", avg ? `${Math.round((avg / g) * 100)}% of the ${U.nf(g)} goal` : "Log steps to see your average"); })()}
        ${kpi("✅", "10K days", `${U.nf(famGoal)}<span class="kpi-of"> of ${U.nf(rows.reduce((a, x) => a + x.s.logged, 0))}</span>`, "days anyone hit their goal")}
        ${kpi("👣", "Family steps", U.nf(famTotal), trendTxt(famTotal, rows.reduce((a, x) => a + x.p.total, 0)))}
        ${kpi("🔥", "Hottest streak", topStreak && topStreak.streak ? `${topStreak.streak} ${topStreak.streak === 1 ? "day" : "days"}` : "—", topStreak && topStreak.streak ? `${U.esc(topStreak.m.name)} · days in a row at goal` : "Hit 10K to start one")}
        ${kpi("🏆", "Best day", topBest ? U.nf(topBest.s.best.n) : "—", topBest ? `${U.esc(topBest.m.name)} · ${U.fmtDate(U.parse(topBest.s.best.date), { month: "short", day: "numeric" })}` : "Log steps to set one")}
      </div>

      <div class="grid fit-main">
        <section class="card">
          <div class="card-head"><div class="h2"><span class="ico">${I.star}</span>Leaderboard</div><span class="small muted">Average steps per day</span></div>
          <div class="lb">${rows.map((x, i) => lbRow(x, i, days.length)).join("")}</div>
        </section>
        <section class="card">
          <div class="card-head"><div class="h2"><span class="ico">${I.walk}</span>${st.period === "year" ? "Daily average by month" : "Steps by day vs. goal"}</div>
            <div class="legend" style="margin:0">${ppl.map((m) => `<span><i style="background:${U.esc(m.color)}"></i>${U.esc(m.name)}</span>`).join("")}</div></div>
          ${chart(map, ppl, r)}
        </section>
      </div>`;
  });

  /* Period calendar: Week = green ✓ / red ✕; Month = clean calendar with per-person completion */
  const periodCalendar = (map, ppl, r) => {
    if (st.period === "week") return weekGrid(map, ppl, r);
    if (st.period === "month") return monthGrid(map, ppl, r);
    return "";
  };

  /* Weekly check/X view: green check if goal hit, red X if missed */
  const weekGrid = (map, ppl, r) => {
    const today = U.iso(U.today()), weekDays = isoList(r.start, r.end);
    const colHead = weekDays.map((d) => { const dt = U.parse(d); return `<span class="wk-d ${d === today ? "today" : ""}"><b>${U.dayName(dt, "narrow")}</b><span>${dt.getDate()}</span></span>`; }).join("");
    const kfmt = (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : String(n));
    const rows = ppl.map((m) => {
      const g = L.stepGoal(m.id);
      /* Nobody has logged or synced anything for this person this week: show "not set up", not a wall of red */
      const idle = !weekDays.some((d) => ((map[m.id] || {})[d] || 0) > 0);
      let hits = 0, total = 0;
      const dots = weekDays.map((d) => {
        const dt = U.parse(d), n = (map[m.id] || {})[d] || 0, future = d > today, hit = !future && n >= g;
        const live = d === today && !hit;   // today isn't over yet: show progress, not a miss
        if (hit) hits++;
        if (!future) total += n;
        const pct = Math.min(100, Math.round((n / g) * 100)), raw = Math.round((n / g) * 100);
        const cls = future ? "" : idle ? "idle" : hit ? "hit" : live ? "live" : "miss";
        /* Each past/today cell: % of the daily goal, steps underneath. Color still means hit / missed / in progress. */
        const sym = future ? U.dayName(dt, "narrow") : idle ? "–" : `<b>${raw}%</b><small>${kfmt(n)}</small>`;
        const state = future ? "upcoming" : hit ? "goal met" : live ? `in progress, ${pct}% of goal` : "goal missed";
        return `<button type="button" class="wd ${cls} ${d === today ? "today" : ""}" style="--p:${pct}" data-act="logSteps" data-who="${m.id}" data-date="${d}" ${future ? "disabled" : ""} title="${U.fmtDate(dt)}${future ? "" : ` · ${n ? U.nf(n) + " steps" : "No steps"}`}" aria-label="${U.esc(m.name)} ${U.fmtDate(dt)}: ${state}">${sym}</button>`;
      }).join("");
      const elapsed = weekDays.filter((d) => d <= today).length;
      /* Week totals: steps so far, and % of the whole week's goal (goal × 7) */
      const wkGoal = g * weekDays.length, wkPct = Math.round((total / wkGoal) * 100);
      return `<div class="wk-row" style="--c:${U.esc(m.color)}">
        <button class="wk-who" data-act="logSteps" data-who="${m.id}">${ui.avatar(m, 44)}<div><b>${U.esc(m.name)}</b><div class="small muted">${idle ? "No steps yet this week · tap to log" : `<b class="wk-tot num">${U.nf(total)}</b> steps · ${hits} of ${elapsed} ${elapsed === 1 ? "day" : "days"} at ${U.nf(g)}`}</div></div></button>
        <div class="wk-dots">${dots}</div>
        <div class="wk-goal ${total >= wkGoal ? "met" : ""} ${idle ? "idle" : ""}" style="cursor:default;--p:${Math.min(100, wkPct)}" title="${U.nf(total)} of ${U.nf(wkGoal)} steps this week"><span class="num">${wkPct}%</span><span class="tiny">of ${kfmt(wkGoal)} week</span><i class="wk-bar"></i></div></div>`;
    }).join("");
    return `<section class="card" style="margin-bottom:var(--gap)">
      <div class="card-head"><div class="h2"><span class="ico">${I.cal}</span>${st.offset === 0 ? "This week" : "Week"} <span class="small muted" style="font-weight:500;margin-left:6px">${label("week", r)}</span></div><span class="small muted">% of daily goal · green = hit · red = missed · today fills as you go · tap any day to log</span></div>
      <div class="wk-head"><span></span><div class="wk-dots">${colHead}</div><span></span></div>
      <div class="wk-people">${rows}</div>
    </section>`;
  };

  /* Monthly small calendar: shows who hit their goal on each day */
  const monthGrid = (map, ppl, r) => {
    const today = U.iso(U.today()), ws = Store.settings().weekStart || 0;
    const first = r.start, lead = (first.getDay() - ws + 7) % 7;
    const days = isoList(r.start, r.end), totalCells = Math.ceil((lead + days.length) / 7) * 7;
    const hdr = Array.from({ length: 7 }, (_, i) => `<span>${U.dayName(new Date(2024, 0, 7 + ((ws + i) % 7)), "short")}</span>`).join("");
    const cells = Array.from({ length: totalCells }, (_, idx) => {
      const di = idx - lead;
      if (di < 0 || di >= days.length) return `<div class="fcal-c empty"></div>`;
      const d = days[di], dt = U.parse(d), future = d > today;
      const hits = future ? 0 : ppl.filter((m) => ((map[m.id] || {})[d] || 0) >= L.stepGoal(m.id)).length;
      const allHit = !future && ppl.length > 0 && hits === ppl.length;
      const badges = future ? "" : ppl.map((m) => {
        const n = (map[m.id] || {})[d] || 0, g = L.stepGoal(m.id), hit = n >= g, live = d === today && !hit;
        const tip = hit ? "goal hit" : live ? `in progress, ${U.nf(n)} of ${U.nf(g)}` : "missed";
        return `<i class="fcal-dot ${hit ? "hit" : live ? "live" : "miss"}" style="--c:${U.esc(m.color)};--p:${Math.min(100, Math.round((n / g) * 100))}" title="${U.esc(m.name)}: ${tip}">${hit ? "✓" : live ? "" : "✕"}</i>`;
      }).join("");
      return `<button type="button" class="fcal-c ${d === today ? "today" : ""} ${future ? "fut" : ""} ${allHit ? "all" : ""}" data-act="fitDay" data-date="${d}" ${future ? "disabled" : ""}>
        <span class="fcal-n num">${dt.getDate()}</span>
        ${badges ? `<span class="fcal-dots">${badges}</span>` : ""}
      </button>`;
    }).join("");
    return `<section class="card" style="margin-bottom:var(--gap)">
      <div class="card-head"><div class="h2"><span class="ico">${I.cal}</span>${label("month", r)}</div>
        <div class="legend" style="margin:0">${ppl.map((m) => `<span><i style="background:${U.esc(m.color)}"></i>${U.esc(m.name)}</span>`).join("")}<span class="faint" style="margin-left:6px">Tap a day to log</span></div></div>
      <div class="fcal-hd">${hdr}</div>
      <div class="fcal">${cells}</div>
    </section>`;
  };

  /* When the Watch (iPhone Shortcut) last sent steps. Stale = nothing since yesterday, so a broken automation is obvious. */
  const watchSync = (who) => {
    /* Heartbeat from the server (every run, even if nothing changed); falls back to the newest synced step record */
    const beat = (Store.get(`stepsync_${who}`) || {}).at || 0;
    const last = Math.max(beat, Store.all("steps", (r) => r.who === who && (r.src === "watch" || r.src === "shortcut")).reduce((mx, r) => Math.max(mx, r.at || 0), 0));
    const info = `<span class="ts-sync-acts"><span class="ts-now" role="button" tabindex="0" data-act="watchSyncNow" data-who="${who}" aria-label="Sync now">↻ Sync</span><span class="ts-info" role="button" tabindex="0" data-act="syncInfo" data-who="${who}" aria-label="How Watch sync works">ⓘ</span></span>`;
    if (!last) return (H.member(who) || {}).kid ? "" : `<div class="ts-sync">⌚ Not syncing yet ${info}</div>`;
    const d = new Date(last), today = U.sameDay(d, U.today()), stale = U.daysBetween(d, U.today()) >= 2 && !!beat;
    return `<div class="ts-sync ${stale ? "stale" : ""}">⌚ ${stale ? "No Watch sync since " + U.relDayIn(d) : "Synced " + (today ? U.fmtTime(d) : U.relDayIn(d) + " " + U.fmtTime(d))} ${info}</div>`;
  };
  /* "Sync now": runs the person's iPhone Shortcut (web pages can't read Apple Health themselves).
     x-success brings the iPhone back to the hub afterwards; the hub then pulls the new numbers. */
  const SHORTCUT = "Sync steps to Hub";
  const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const runLink = () => `shortcuts://x-callback-url/run-shortcut?name=${encodeURIComponent(SHORTCUT)}&x-success=${encodeURIComponent(location.origin + location.pathname + "#fitness/synced")}`;
  H.act("watchSyncNow", (el, e) => {
    e && e.stopPropagation && e.stopPropagation();
    if (!isIOS()) { ui.toast("Sync runs on the iPhone. Open the hub there, or run “Sync steps to Hub” in Shortcuts."); return; }
    Store.local("syncAsked", Date.now());
    location.href = runLink();
  });
  /* Back from Shortcuts: pull right away so the new steps show without waiting */
  const backFromSync = () => {
    if (!/^#fitness\/synced/.test(location.hash)) return;
    history.replaceState(null, "", location.pathname + location.search + "#fitness");
    const S = H.Sync || {};
    (S.pull ? S.pull() : Promise.resolve()).catch(() => {}).finally(() => { ui.toast("⌚ Steps synced"); H.render(); });
  };
  addEventListener("hashchange", backFromSync); setTimeout(backFromSync, 400);

  /* ⓘ next to the sync line: what triggers a sync, how to sync now, and what to check if it stops */
  H.act("syncInfo", (el, e) => {
    e && e.stopPropagation && e.stopPropagation();
    const who = el.dataset.who, m = H.member(who) || { name: "" }, beat = Store.get(`stepsync_${who}`);
    const when = beat && beat.at ? `${U.relDay(new Date(beat.at))} at ${U.fmtTime(new Date(beat.at))}` : "";
    ui.sheet({
      title: "How Watch steps sync", eyebrow: U.esc(m.name),
      body: `<div class="sync-help">
        ${when ? `<div class="sh-last">Last sync <b>${U.esc(when)}</b>${beat.changed ? ` · ${U.plural(beat.changed, "day")} updated` : " · no changes"}</div>` : `<div class="sh-last">No sync from ${U.esc(m.name)}’s iPhone yet. It needs the “Sync steps to Hub” Shortcut and a private key.</div>`}
        <div class="sh-flow"><span>⌚ Watch</span><i>›</i><span>❤️ Health on iPhone</span><i>›</i><span>⚡ Shortcut</span><i>›</i><span>🏡 Hub</span></div>
        <h3 class="h3">What starts a sync</h3>
        <ul><li>The <b>“Sync steps to Hub”</b> Shortcut runs on its own at <b>9 AM, noon, 3 PM, 6 PM and 9 PM</b>.</li>
          <li>It also runs when the iPhone is <b>plugged in to charge</b>, which catches the end of the day overnight.</li>
          <li>Each run sends the <b>last 7 days</b>, so a missed run fills in the next time.</li></ul>
        <h3 class="h3">Sync right now</h3>
        <ul><li>Tap <b>↻ Sync</b> on the step card (iPhone only). It runs the Shortcut and comes back here.</li>
          <li>Or open <b>Shortcuts</b> and tap <b>Sync steps to Hub</b>.</li>
          <li>Or say <b>“Hey Siri, Sync steps to Hub.”</b></li></ul>
        <h3 class="h3">If the numbers look behind</h3>
        <ul><li><b>Phone was locked:</b> iOS hides Health data while the phone is locked, so that run sends nothing. The next unlocked run catches up.</li>
          <li><b>Watch hasn’t passed its steps to the iPhone yet:</b> open the Fitness app on the iPhone for a moment, then sync.</li>
          <li><b>Red “No Watch sync” for 2 days:</b> the automations have stopped. In Shortcuts › Automation, check that each one is on and set to <b>Run Immediately</b>.</li>
          <li><b>New Watch or iPhone:</b> update the <b>Source</b> in the Shortcut’s “Find Health Samples” step to the new device.</li></ul>
      </div>`,
      foot: `<div class="r"><button class="btn" data-close>Close</button><button class="btn primary" data-act="watchSyncNow" data-who="${who}">↻ Sync now</button></div>`,
    });
  });
  /* Today: each person's progress to their goal, big and simple */
  const todayPanel = (map, ppl) => {
    if (st.offset || st.period !== "week") return "";
    const t = U.iso(U.today());
    return `<section class="card today-steps"><div class="card-head"><div class="h2"><span class="ico">${I.walk}</span>Today</div><span class="small muted">Goal ${U.nf(L.stepGoal(ppl[0] ? ppl[0].id : "ben"))} steps each</span></div>
      <div class="ts-grid">${ppl.map((m) => { const n = (map[m.id] || {})[t] || 0, g = L.stepGoal(m.id), pct = Math.min(100, Math.round((n / g) * 100)), left = Math.max(0, g - n);
        return `<button class="ts" data-act="logSteps" data-who="${m.id}" style="--c:${U.esc(m.color)}">${ui.avatar(m, 40)}<div class="grow"><div class="ts-top"><b>${U.esc(m.name)}</b><span class="num">${U.nf(n)}</span></div>
          <div class="ts-bar"><i style="width:${pct}%"></i></div><div class="small ${left ? "muted" : "ts-done"}">${left ? `${U.nf(left)} to go` : "Goal hit! 🎉"}</div>${watchSync(m.id)}</div></button>`; }).join("")}</div></section>`;
  };

  const kpi = (e, l, v, sub) => `<div class="card kpi"><div class="kpi-e" aria-hidden="true">${e}</div><div class="eyebrow">${l}</div><div class="kpi-v num">${v}</div><div class="small muted">${sub}</div></div>`;
  const trendTxt = (now, before) => { if (!before) return "First period logged"; const p = Math.round(((now - before) / before) * 100); return p === 0 ? "Same pace as last time" : `${p > 0 ? "▲" : "▼"} ${Math.abs(p)}% vs same point last ${st.period}`; };

  const lbRow = (x, i, nDays) => {
    const medal = x.s.avg ? ["🥇", "🥈", "🥉"][i] || `<span class="num">${i + 1}</span>` : "·";
    const pct = Math.min(100, Math.round((x.s.avg / L.stepGoal(x.m.id)) * 100));
    const tr = x.p.avg && x.s.avg ? Math.round(((x.s.avg - x.p.avg) / x.p.avg) * 100) : null;
    return `<button class="lb-row" data-act="logSteps" data-who="${x.m.id}" style="--c:${U.esc(x.m.color)}">
      <span class="lb-medal">${medal}</span>${ui.avatar(x.m, 44)}
      <div class="grow"><div class="lb-top"><b>${U.esc(x.m.name)}</b>${x.streak ? `<span class="chip">🔥 ${x.streak}</span>` : ""}${tr != null ? `<span class="small ${tr >= 0 ? "up" : "down"}">${tr >= 0 ? "▲" : "▼"} ${Math.abs(tr)}%</span>` : ""}</div>
        <div class="bar lb-goal"><i style="width:${pct}%;background:${U.esc(x.m.color)}"></i></div>
        <div class="small muted">${x.s.logged ? `<b style="color:var(--ink)">${pct}%</b> of ${U.nf(L.stepGoal(x.m.id))} goal · hit it ${x.s.goalDays} of ${x.s.logged} days` : "No steps logged yet. Tap to add."}</div></div>
      <div class="lb-avg"><div class="num">${x.s.avg ? U.nf(x.s.avg) : "—"}</div><div class="tiny faint">per day</div></div></button>`;
  };

  const chart = (map, ppl, r) => {
    const today = U.iso(U.today()); let buckets;
    if (st.period === "year") buckets = Array.from({ length: 12 }, (_, i) => { const s = new Date(r.start.getFullYear(), i, 1), e = new Date(r.start.getFullYear(), i + 1, 0); return { key: i, label: U.monthName(s, "narrow"), title: U.monthName(s), days: isoList(s, e).filter((d) => d <= today) }; });
    else buckets = isoList(r.start, r.end).map((d, i) => { const dt = U.parse(d); return { key: d, label: st.period === "week" ? U.dayName(dt, "narrow") : (i === 0 || (i + 1) % 5 === 0 ? String(dt.getDate()) : ""), title: U.fmtDate(dt), days: d <= today ? [d] : [], isToday: d === today }; });
    /* Each bar = that person's steps per day (year view: average per logged day that month) */
    buckets.forEach((b) => { b.parts = ppl.map((m) => { const vals = b.days.map((d) => (map[m.id] || {})[d] || 0).filter((n) => n > 0); return { m, n: vals.length ? Math.round(vals.reduce((a, v) => a + v, 0) / (st.period === "year" ? vals.length : 1)) : 0 }; }); });
    const goal = L.stepGoal(ppl[0] ? ppl[0].id : "ben");
    const max = Math.max(goal * 1.25, ...buckets.flatMap((b) => b.parts.map((p) => p.n)));
    const empty = buckets.every((b) => b.parts.every((p) => !p.n));
    return `<div class="gchart ${st.period}" role="img" aria-label="Steps per person per day compared with the ${U.nf(goal)} goal">
      <div class="gc-goal" style="bottom:calc(22px + ${(goal / max) * 100}% * (1 - 22 / 240 * 0))"><span>${U.nf(goal)} goal</span></div>
      ${empty ? `<div class="empty schart-empty">No steps logged in this ${st.period} yet.</div>` : ""}
      ${buckets.map((b) => `<div class="gb ${b.isToday ? "today" : ""}" title="${U.esc(b.title)}${b.parts.map((p) => `\n${p.m.name}: ${p.n ? U.nf(p.n) : "—"}${p.n >= L.stepGoal(p.m.id) ? " ✓" : ""}`).join("")}">
        <div class="gb-col">${b.parts.map((p) => `<i class="${p.n >= L.stepGoal(p.m.id) ? "hit" : ""}" style="height:${(p.n / max) * 100}%;--c:${U.esc(p.m.color)}"></i>`).join("")}</div>
        <span class="sb-l">${b.label}</span></div>`).join("")}
    </div>
    <div class="small muted" style="margin-top:8px">${st.period === "year" ? "Average steps per day each month." : "Each bar is one person’s steps that day."} Bars that reach the dashed line hit the goal.</div>`;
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
  H.act("fitJumpMonth", (el) => { const now = U.today(); st.period = "month"; st.offset = (+el.dataset.y - now.getFullYear()) * 12 + (+el.dataset.m - now.getMonth()); H.render(); });
  H.act("fitDay", (el) => {
    const d = el.dataset.date, map = stepMap(), ppl = people();
    ui.sheet({
      title: U.fmtDate(U.parse(d), { weekday: "long", month: "short", day: "numeric" }),
      eyebrow: "Steps · tap someone to log or edit",
      body: `<div class="list">${ppl.map((m) => {
        const n = (map[m.id] || {})[d] || 0, g = L.stepGoal(m.id), hit = n >= g, live = d === U.iso(U.today()) && !hit;
        return `<button type="button" class="item tap" data-pick="${m.id}" style="width:100%;text-align:left">${ui.avatar(m, 38)}<div class="grow"><b>${U.esc(m.name)}</b><div class="small muted">${n ? `${U.nf(n)} steps` : "No steps logged"} · goal ${U.nf(g)}</div></div><span class="chip ${hit ? "good" : ""}" style="${hit ? "background:var(--good);color:#fff" : ""}">${hit ? "✓ Hit" : live ? `${U.nf(Math.max(0, g - n))} to go` : "✕ Missed"}</span></button>`;
      }).join("")}</div>`,
      onMount: (sEl, api) => sEl.querySelectorAll("[data-pick]").forEach((b) => (b.onclick = () => { api.close(); H.stepsSheet ? H.stepsSheet(b.dataset.pick, d) : document.querySelector(`[data-act="logSteps"][data-who="${b.dataset.pick}"]`)?.click(); }))
    });
  });
})();
