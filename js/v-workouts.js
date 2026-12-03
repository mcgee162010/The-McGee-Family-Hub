/* ==========================================================================
   WORKOUTS — home gym tracker (Smith machine + treadmill + bodyweight).
   One record per workout session:
     { kind:"workout", who, date, type:"lift"|"cardio"|"other", minutes, feel(1-5),
       ex:[{ name, eq:"smith"|"bw"|"db", sets:[{ r, w }] }],        // strength
       cardio:{ mode:"walk"|"run"|"incline"|"intervals", min, dist, incline, speed }, notes }
   Personal records (best weight per exercise, est. 1-rep max) come from history.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, ui = H.ui, I = H.icon;
  const st = { who: "all", draft: null };

  /* Smith machine lifts first (that's the equipment at home), then bodyweight. */
  const LIB = [
    ["Smith squat", "smith", "legs"], ["Smith bench press", "smith", "chest"], ["Smith incline press", "smith", "chest"],
    ["Smith shoulder press", "smith", "shoulders"], ["Smith bent-over row", "smith", "back"], ["Smith Romanian deadlift", "smith", "legs"],
    ["Smith hip thrust", "smith", "glutes"], ["Smith split squat", "smith", "legs"], ["Smith reverse lunge", "smith", "legs"],
    ["Smith calf raise", "smith", "legs"], ["Smith shrug", "smith", "back"], ["Smith upright row", "smith", "shoulders"],
    ["Smith close-grip bench", "smith", "arms"], ["Smith inverted row", "smith", "back"],
    ["Push-ups", "bw", "chest"], ["Plank (seconds)", "bw", "core"], ["Glute bridge", "bw", "glutes"], ["Bodyweight squat", "bw", "legs"], ["Dead bug", "bw", "core"],
  ];
  const TEMPLATES = [
    ["Full body", ["Smith squat", "Smith bench press", "Smith bent-over row", "Plank (seconds)"]],
    ["Lower body", ["Smith squat", "Smith Romanian deadlift", "Smith hip thrust", "Smith calf raise"]],
    ["Upper body", ["Smith bench press", "Smith shoulder press", "Smith bent-over row", "Push-ups"]],
    ["Glutes & core", ["Smith hip thrust", "Smith reverse lunge", "Glute bridge", "Dead bug"]],
  ];
  const CARDIO = [["walk", "🚶 Walk"], ["incline", "⛰️ Incline walk"], ["run", "🏃 Run"], ["intervals", "⚡ Intervals"]];
  const FEEL = ["", "😮‍💨", "😐", "🙂", "💪", "🔥"];
  const people = () => H.members().filter((m) => !m.baby);
  const all = () => Store.all("workout").sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0)));
  const volume = (w) => (w.ex || []).reduce((a, e) => a + (e.sets || []).reduce((b, s) => b + (+s.r || 0) * (+s.w || 0), 0), 0);
  const e1rm = (r, w) => (r > 0 && w > 0 ? Math.round(w * (1 + Math.min(r, 12) / 30)) : 0); // Epley; capped at 12 reps
  const wkStart = () => U.startOfWeek(U.today(), Store.settings().weekStart || 0);
  const icon = (w) => (w.type === "cardio" ? "🏃" : w.type === "other" ? "🤸" : "🏋️");
  const title = (w) => w.type === "other" ? (w.name || "Workout") : w.type === "cardio" ? ((w.cardio || {}).mode && (w.cardio || {}).dist ? (CARDIO.find((c) => c[0] === w.cardio.mode) || [, "Treadmill"])[1].replace(/^\S+\s/, "Treadmill: ") : "Treadmill") : (w.name && w.ex && w.ex.length ? `Smith machine: ${w.name}` : "Smith machine");

  /* Per-person stats */
  const statsFor = (who) => {
    const mine = all().filter((w) => w.who === who), s = U.iso(wkStart());
    const week = mine.filter((w) => w.date >= s);
    const days = new Set(mine.map((w) => w.date));
    // Weekly streak: consecutive weeks (ending this or last week) with 1+ workout
    let streak = 0, d = wkStart();
    const hasWeek = (start) => mine.some((w) => w.date >= U.iso(start) && w.date <= U.iso(U.addDays(start, 6)));
    if (!hasWeek(d)) d = U.addDays(d, -7);
    while (hasWeek(d)) { streak++; d = U.addDays(d, -7); }
    return { week: new Set(week.map((w) => w.date)).size, weekMin: week.reduce((a, w) => a + (+w.minutes || 0), 0), total: mine.length, days: days.size, streak, last: mine[0] };
  };
  const prs = (who) => {
    const best = {};
    all().filter((w) => w.who === who).forEach((w) => (w.ex || []).forEach((e) => (e.sets || []).forEach((s) => {
      const r = +s.r || 0, wt = +s.w || 0; if (!r) return;
      const b = best[e.name] || { w: 0, r: 0, e1: 0, date: "" };
      if (wt > b.w || (wt === b.w && r > b.r)) Object.assign(b, { w: wt, r, date: w.date });
      b.e1 = Math.max(b.e1, e1rm(r, wt)); best[e.name] = b;
    })));
    return best;
  };
  const lastFor = (who, name) => { for (const w of all()) { if (w.who !== who) continue; const e = (w.ex || []).find((x) => x.name === name); if (e && e.sets && e.sets.length) return { date: w.date, sets: e.sets }; } return null; };
  const goalFor = (who) => +(H.member(who) || {}).workoutGoal || 3;

  /* ---------- view ---------- */
  H.workoutsView = () => {
    const ppl = people(), list = all().filter((w) => st.who === "all" || w.who === st.who);
    const stats = ppl.map((m) => ({ m, ...statsFor(m.id) }));
    const famWeek = stats.reduce((a, x) => a + x.week, 0), famMin = stats.reduce((a, x) => a + x.weekMin, 0);
    const monthStart = U.iso(new Date(U.today().getFullYear(), U.today().getMonth(), 1));
    const famMonth = all().filter((w) => w.date >= monthStart).length;
    const topStreak = [...stats].sort((a, b) => b.streak - a.streak)[0];
    const s = wkStart(), weekRange = `${U.fmtDate(s, { month: "short", day: "numeric" })} – ${U.fmtDate(U.addDays(s, 6), { month: "short", day: "numeric" })}`;
    const today = U.iso(U.today());
    const colHead = Array.from({ length: 7 }, (_, i) => { const dt = U.addDays(s, i), d = U.iso(dt); return `<span class="wk-d ${d === today ? "today" : ""}"><b>${U.dayName(dt, "narrow")}</b><span>${dt.getDate()}</span></span>`; }).join("");
    return `
      <div class="page-head"><div><div class="eyebrow">Fitness &amp; Wellness</div><h1 class="display">Stronger together</h1></div>
        <div class="actions"><button class="btn primary" data-act="newWorkout">${I.plus} Log workout</button></div></div>
      ${H.fitTabs()}
      <div class="grid fit-kpis">
        ${kpi("🏋️", "Workout days", famWeek, "this week · whole family")}
        ${kpi("⏱️", "Minutes this week", U.nf(famMin), famMin ? "time well spent" : "Log your first one")}
        ${kpi("🗓️", "This month", famMonth, U.monthName(U.today()))}
        ${kpi("🔥", "Longest weekly streak", topStreak && topStreak.streak ? `${topStreak.streak} wk` : "—", topStreak && topStreak.streak ? U.esc(topStreak.m.name) : "Work out this week to start")}
      </div>

      <section class="card" style="margin-bottom:var(--gap)">
        <div class="card-head"><div class="h2"><span class="ico">${I.cal}</span>This week <span class="small muted" style="font-weight:500;margin-left:6px">${weekRange}</span></div><span class="small muted">Tap a day or person to log · tap a goal to change it</span></div>
        <div class="wk-head"><span></span><div class="wk-dots">${colHead}</div><span></span></div>
        <div class="wk-people">${stats.map((x) => weekRow(x)).join("")}</div>
      </section>

      <div class="grid fit-main">
        <section class="card">
          <div class="card-head"><div class="h2"><span class="ico">${I.star}</span>History</div>
            <div class="seg" style="transform:scale(.92);transform-origin:right">${[["all", "All"], ...ppl.map((m) => [m.id, U.esc(m.name)])].map(([k, l]) => `<button class="${st.who === k ? "on" : ""}" data-act="woWho" data-w="${k}">${l}</button>`).join("")}</div></div>
          <div class="list">${list.length ? list.slice(0, 30).map(row).join("") : `<div class="empty"><div class="art">🏋️</div>No workouts yet. Tap <b>Log workout</b> after your next session.</div>`}</div>
        </section>
        <section class="card">
          <div class="card-head"><div class="h2"><span class="ico">${I.goal}</span>Personal records</div><span class="small muted">Heaviest set · est. 1-rep max</span></div>
          ${ppl.map((m) => prBlock(m)).join("")}
        </section>
      </div>`;
  };
  const kpi = (e, l, v, sub) => `<div class="card kpi"><div class="kpi-e" aria-hidden="true">${e}</div><div class="eyebrow">${l}</div><div class="kpi-v num">${v}</div><div class="small muted">${sub}</div></div>`;
  const weekRow = (x) => {
    const g = goalFor(x.m.id), s = wkStart(), today = U.iso(U.today());
    const dots = Array.from({ length: 7 }, (_, i) => {
      const dt = U.addDays(s, i), d = U.iso(dt), w = all().find((w) => w.who === x.m.id && w.date === d), future = d > today;
      const act = w ? `data-act="openWorkout" data-id="${w.id}"` : `data-act="newWorkout" data-who="${x.m.id}" data-date="${d}"`;
      return `<button type="button" class="wd ${w ? "on" : ""} ${d === today ? "today" : ""}" ${act} ${future ? "disabled" : ""} title="${U.fmtDate(dt)}${w ? " · View workout" : future ? "" : " · Log workout"}">${w ? icon(w) : U.dayName(dt, "narrow")}</button>`;
    }).join("");
    return `<div class="wk-row" style="--c:${U.esc(x.m.color)}">
      <button class="wk-who" data-act="newWorkout" data-who="${x.m.id}">${ui.avatar(x.m, 44)}<div><b>${U.esc(x.m.name)}</b><div class="small muted">${x.last ? `Last: ${U.relDay(U.parse(x.last.date)).toLowerCase()}` : "No workouts yet"}${x.streak > 1 ? ` · 🔥 ${x.streak} wk` : ""}</div></div></button>
      <div class="wk-dots">${dots}</div>
      <button class="wk-goal ${x.week >= g ? "met" : ""}" data-act="woGoal" data-who="${x.m.id}" aria-label="Weekly workout goal"><span class="num">${x.week}/${g}</span><span class="tiny">${x.week >= g ? "goal met ✓" : "this week"}</span></button></div>`;
  };
  const row = (w) => {
    const m = H.member(w.who) || {}, v = volume(w), c = w.cardio || {};
    const detail = w.type === "cardio" ? [!w.minutes && c.min && `${c.min} min`, c.dist && `${c.dist} mi`, w.cal && `${w.cal} cal`, c.incline && `${c.incline}% incline`, c.speed && `${c.speed} mph`].filter(Boolean).join(" · ")
      : (w.ex || []).length ? `${(w.ex || []).length} exercises · ${(w.ex || []).reduce((a, e) => a + (e.sets || []).length, 0)} sets${v ? ` · ${U.nf(v)} lb lifted` : ""}` : "";
    return `<div class="item tap" data-act="openWorkout" data-id="${w.id}"><span class="av" style="--c:${U.esc(m.color || "#3E5E4A")};--s:40px">${icon(w)}</span>
      <div class="grow"><div class="title">${U.esc(w.hkName && w.type !== "other" ? w.hkName : title(w))}${w.source === "health" ? ` <span class="hk-badge" title="From Apple Health">❤️ Health</span>` : ""} ${w.feel ? FEEL[w.feel] : ""}</div><div class="small muted">${U.esc(m.name || "")} · ${U.relDay(U.parse(w.date))}${w.minutes ? ` · ${w.minutes} min` : ""}</div><div class="small faint">${detail}</div></div>${I.right}</div>`;
  };
  const prBlock = (m) => {
    const p = Object.entries(prs(m.id)).filter(([, b]) => b.w > 0 || b.r > 0).sort((a, b) => b[1].e1 - a[1].e1).slice(0, 6);
    return `<div class="pr-block"><div class="pr-head">${ui.avatar(m, 28)}<b>${U.esc(m.name)}</b></div>
      ${p.length ? `<div class="pr-grid">${p.map(([n, b]) => `<div class="pr"><div class="small muted">${U.esc(n.replace(/^Smith /, "").replace(/ \(seconds\)$/, ""))}</div><div class="num"><b>${b.w ? `${U.nf(b.w)} lb × ${b.r}` : `${b.r} ${/seconds/.test(n) ? "sec" : "reps"}`}</b></div>${b.e1 ? `<div class="tiny faint">≈ ${U.nf(b.e1)} lb max</div>` : ""}</div>`).join("")}</div>` : `<div class="small faint" style="padding:4px 0 12px">Records show up after the first lifting session.</div>`}</div>`;
  };

  /* ---------- log / edit workout ---------- */
  const blank = (who, date) => ({ who: who || (H.me() !== "family" ? H.me() : "ben"), date: date || U.iso(U.today()), type: ((all().find((w) => w.who === (who || H.me())) || {}).type) || "lift", minutes: "", feel: 0, ex: [], cardio: { mode: "walk", min: "", dist: "", incline: "", speed: "" }, notes: "" });
  const workoutForm = (w) => {
    const d = (st.draft = JSON.parse(JSON.stringify(w)));
    d.ex = d.ex || []; d.cardio = Object.assign({ mode: "walk", min: "", dist: "", incline: "", speed: "" }, d.cardio || {});
    const s = ui.sheet({ title: d.id ? "Edit workout" : "Log workout", wide: true, body: `<div id="wof"></div>`,
      foot: `${d.id ? `<button class="btn danger" data-del>${I.trash}</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${d.id ? "Save" : "Save workout"}</button></div>`,
      onMount: (el, api) => {
        draw(el);
        el.addEventListener("input", (e) => bind(e.target));
        el.addEventListener("change", (e) => { bind(e.target); if (e.target.name === "who" || e.target.name === "type") draw(el); });
        el.addEventListener("click", (e) => onClick(e, el));
        el.querySelector("[data-save]").onclick = () => save(api);
        const del = el.querySelector("[data-del]"); if (del) del.onclick = async () => { if (!(await ui.confirm("Delete this workout?"))) return; api.close(); ui.softDelete(d.id, "Workout deleted"); };
      } });
    return s;
  };
  const bind = (t) => {
    const d = st.draft; if (!t.name) return;
    const [k, a, b, c] = t.name.split(".");
    if (k === "set") { d.ex[+a].sets[+b][c] = t.value === "" ? "" : +t.value; return; }
    if (k === "cardio") { d.cardio[a] = t.value === "" ? "" : +t.value; return; }
    if (["who", "type", "date", "notes", "name"].includes(k)) d[k] = t.value;
    if (k === "minutes") d.minutes = t.value === "" ? "" : +t.value;
  };
  const MINS = [15, 20, 30, 45, 60, 90];
  const draw = (el) => {
    const d = st.draft, box = el.querySelector("#wof");
    const detail = d.detail || (d.ex && d.ex.length) || (d.cardio && (+d.cardio.dist || +d.cardio.speed || +d.cardio.incline));
    box.innerHTML = `
      <div class="field"><span class="lbl">Who</span>${ui.whoPicker("who", d.who, { includeFamily: false })}</div>
      <div class="field"><span class="lbl">What did you do?</span><div class="wtype">${[["lift", "🏋️", "Smith machine"], ["cardio", "🏃", "Treadmill"], ["other", "🤸", "Other"]].map(([v, e, l]) => `<button type="button" class="${d.type === v ? "on" : ""}" data-type="${v}"><span class="we">${e}</span>${l}</button>`).join("")}</div></div>
      ${d.type === "other" ? `<div class="field"><label>What was it?</label><input class="input big" name="name" value="${U.esc(d.name || "")}" placeholder="Yoga, stretching, family hike…"></div>` : ""}
      <div class="field"><span class="lbl">How long?</span><div class="wmins">${MINS.map((n) => `<button type="button" class="${+d.minutes === n ? "on" : ""}" data-min="${n}">${n}<span>min</span></button>`).join("")}</div>
        <input class="input big num" type="number" inputmode="numeric" min="1" name="minutes" value="${d.minutes}" placeholder="Or type minutes" style="margin-top:10px"></div>
      <div class="row2"><div class="field"><label>Date</label><input class="input" type="date" name="date" max="${U.iso(U.today())}" value="${d.date}"></div>
        <div class="field"><span class="lbl">How did it feel? <span class="faint">(optional)</span></span><div class="pick text feel">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="${d.feel === n ? "on" : ""}" data-feel="${n}" aria-label="Feel ${n} of 5">${FEEL[n]}</button>`).join("")}</div></div></div>
      ${d.type !== "other" ? (detail ? `<div class="wdetail">${d.type === "lift" ? liftFields(d) : cardioFields(d)}</div>` : `<button type="button" class="link" data-detail>+ Add details (${d.type === "lift" ? "exercises, sets & weights" : "miles, speed, incline"}) <span class="faint">optional</span></button>`) : ""}
      <div class="field" style="margin-top:14px"><label>Notes <span class="faint">(optional)</span></label><textarea class="input" name="notes" rows="2" placeholder="Felt strong today.">${U.esc(d.notes || "")}</textarea></div>`;
  };
  const liftFields = (d) => `
    ${d.ex.length ? "" : `<div class="field"><span class="lbl">Start from a template <span class="faint">(or add exercises one at a time)</span></span><div class="pick text">${TEMPLATES.map(([n], i) => `<button type="button" data-tpl="${i}">${n}</button>`).join("")}</div></div>`}
    <div class="ex-list">${d.ex.map((e, i) => exBlock(d, e, i)).join("")}</div>
    <div class="field" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <select class="input" id="exPick" style="flex:1;min-width:220px"><option value="">Add an exercise…</option>${["smith", "bw"].map((eq) => `<optgroup label="${eq === "smith" ? "Smith machine" : "Bodyweight"}">${LIB.filter((x) => x[1] === eq).map(([n]) => `<option>${n}</option>`).join("")}</optgroup>`).join("")}<option value="__custom">Custom exercise…</option></select>
      <button type="button" class="btn" data-addex>${I.plus} Add</button></div>`;
  const exBlock = (d, e, i) => {
    const last = lastFor(d.who, e.name);
    return `<div class="ex">
      <div class="ex-head"><b>${U.esc(e.name)}</b>${last ? `<span class="tiny faint">Last time (${U.relDay(U.parse(last.date))}): ${last.sets.map((s) => (s.w ? `${s.w}×${s.r}` : `${s.r}`)).join(", ")}</span>` : ""}<button type="button" class="btn sm icon ghost" data-rmex="${i}" aria-label="Remove ${U.esc(e.name)}">${I.trash}</button></div>
      <div class="sets"><div class="set hd"><span>Set</span><span>${e.eq === "bw" ? "" : "Weight (lb)"}</span><span>${/seconds/.test(e.name) ? "Seconds" : "Reps"}</span><span></span></div>
        ${e.sets.map((s, j) => `<div class="set"><span class="num">${j + 1}</span>${e.eq === "bw" ? "<span></span>" : `<input class="input num" type="number" inputmode="decimal" step="2.5" min="0" name="set.${i}.${j}.w" value="${s.w}" placeholder="lb">`}<input class="input num" type="number" inputmode="numeric" min="0" name="set.${i}.${j}.r" value="${s.r}" placeholder="${/seconds/.test(e.name) ? "sec" : "reps"}"><button type="button" class="btn sm icon ghost" data-rmset="${i}.${j}" aria-label="Remove set">${I.close}</button></div>`).join("")}
      </div>
      <button type="button" class="btn sm soft" data-addset="${i}">${I.plus} Add set</button></div>`;
  };
  const cardioFields = (d) => { const c = d.cardio; return `
    <div class="field"><span class="lbl">Treadmill</span><div class="pick text">${CARDIO.map(([k, l]) => `<button type="button" class="${c.mode === k ? "on" : ""}" data-mode="${k}">${l}</button>`).join("")}</div></div>
    <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:12px">
      ${[["min", "Minutes", "30"], ["dist", "Miles", "2.0"], ["speed", "Speed (mph)", "3.2"], ["incline", "Incline (%)", "8"]].map(([k, l, ph]) => `<div class="field"><label>${l}</label><input class="input num" type="number" inputmode="decimal" step="0.1" min="0" name="cardio.${k}" value="${c[k]}" placeholder="${ph}"></div>`).join("")}
    </div>`; };
  const newSets = (who, name) => { const last = lastFor(who, name); return last ? last.sets.map((s) => ({ w: s.w, r: s.r })) : [{ w: "", r: "" }, { w: "", r: "" }, { w: "", r: "" }]; };
  const addEx = (name) => { const d = st.draft, lib = LIB.find((x) => x[0] === name); d.ex.push({ name, eq: lib ? lib[1] : "smith", sets: newSets(d.who, name) }); };
  const onClick = (e, el) => {
    const d = st.draft, t = e.target.closest("button"); if (!t) return;
    if (t.dataset.tpl != null) { TEMPLATES[+t.dataset.tpl][1].forEach(addEx); if (!d.name) d.name = TEMPLATES[+t.dataset.tpl][0]; draw(el); }
    else if (t.hasAttribute("data-addex")) { const v = el.querySelector("#exPick").value; if (!v) return; if (v === "__custom") { const n = prompt("Exercise name"); if (n && n.trim()) addEx(n.trim()); } else addEx(v); draw(el); }
    else if (t.dataset.addset != null) { const ex = d.ex[+t.dataset.addset], prev = ex.sets[ex.sets.length - 1] || { w: "", r: "" }; ex.sets.push({ w: prev.w, r: prev.r }); draw(el); }
    else if (t.dataset.rmset) { const [i, j] = t.dataset.rmset.split(".").map(Number); d.ex[i].sets.splice(j, 1); if (!d.ex[i].sets.length) d.ex.splice(i, 1); draw(el); }
    else if (t.dataset.rmex != null) { d.ex.splice(+t.dataset.rmex, 1); draw(el); }
    else if (t.dataset.mode) { d.cardio.mode = t.dataset.mode; draw(el); }
    else if (t.dataset.feel) { d.feel = d.feel === +t.dataset.feel ? 0 : +t.dataset.feel; draw(el); }
    else if (t.dataset.type) { d.type = t.dataset.type; draw(el); }
    else if (t.dataset.min) { d.minutes = +t.dataset.min; draw(el); }
    else if (t.hasAttribute("data-detail")) { d.detail = true; draw(el); }
  };
  const save = (api) => {
    const d = st.draft;
    if (!d.who) { ui.toast("Pick who worked out"); return; }
    if (d.type === "lift") d.ex = (d.ex || []).map((e) => ({ ...e, sets: e.sets.filter((s) => +s.r > 0) })).filter((e) => e.sets.length);
    if (d.type === "cardio" && !d.minutes && +d.cardio.min) d.minutes = +d.cardio.min;
    if (d.type === "cardio") d.cardio.min = d.cardio.min || d.minutes || "";
    if (!(+d.minutes > 0) && !(d.ex && d.ex.length) && !(d.cardio && +d.cardio.dist)) { ui.toast("How long? Tap a time"); return; }
    if (d.type === "other" && !d.name) d.name = "Workout";
    delete d.detail;
    if (d.type !== "cardio") delete d.cardio;
    if (d.type !== "lift") d.ex = [];
    const before = prs(d.who), beforeWeek = statsFor(d.who).week;
    const rec = Store.put("workout", Object.assign({}, d, { date: d.date > U.iso(U.today()) ? U.iso(U.today()) : d.date }));
    api.close();
    // New personal record?
    const after = prs(d.who), m = H.member(d.who);
    const newPr = (rec.ex || []).map((e) => e.name).find((n) => after[n] && before[n] && after[n].w > before[n].w);
    const s = statsFor(d.who), g = goalFor(d.who);
    if (newPr) ui.celebrate(`New record for ${m.name}!`, "🏆", `${newPr.replace(/^Smith /, "")}: ${after[newPr].w} lb × ${after[newPr].r}`);
    else if (s.week === g && beforeWeek < g && rec.date >= U.iso(wkStart())) ui.celebrate(`${m.name} hit ${g} workout ${g === 1 ? "day" : "days"} this week!`, "💪", "Strong body, strong spirit.");
    else ui.toast("Workout saved");
  };
  const openWorkout = (id) => {
    const w = Store.get(id); if (!w) return;
    const m = H.member(w.who) || {}, c = w.cardio || {};
    const body = w.type === "lift" ? (w.ex || []).map((e) => `<div class="ex"><div class="ex-head"><b>${U.esc(e.name)}</b></div><div class="small">${e.sets.map((s, j) => `<span class="chip">${j + 1}: ${s.w ? `${s.w} lb × ` : ""}${s.r}</span>`).join(" ")}</div></div>`).join("") + (volume(w) ? `<p class="small muted">Total lifted: <b>${U.nf(volume(w))} lb</b></p>` : "")
      : w.type === "cardio" ? `<div class="grid" style="grid-template-columns:repeat(4,1fr)">${[["Minutes", c.min], ["Miles", c.dist], ["Speed", c.speed && c.speed + " mph"], ["Incline", c.incline && c.incline + "%"]].map(([l, v]) => `<div class="card kpi" style="padding:12px"><div class="eyebrow">${l}</div><div class="kpi-v num" style="font-size:24px">${v || "—"}</div></div>`).join("")}</div>` : "";
    ui.sheet({ title: `${icon(w)} ${U.esc(title(w))}`, eyebrow: `${U.esc(m.name || "")} · ${U.fmtDate(U.parse(w.date), { weekday: "long", month: "short", day: "numeric" })}${w.minutes ? ` · ${w.minutes} min` : ""} ${w.feel ? FEEL[w.feel] : ""}`,
      body: body + (w.notes ? `<p style="margin-top:12px">“${U.esc(w.notes)}”</p>` : ""),
      foot: `<button class="btn" data-again>${I.plus} Repeat this workout</button><div class="r"><button class="btn primary" data-edit>${I.edit} Edit</button></div>`,
      onMount: (el, s) => {
        el.querySelector("[data-edit]").onclick = () => { s.close(); workoutForm(w); };
        el.querySelector("[data-again]").onclick = () => { s.close(); const n = JSON.parse(JSON.stringify(w)); ["id", "createdAt", "updatedAt", "by"].forEach((k) => delete n[k]); n.date = U.iso(U.today()); n.feel = 0; n.notes = ""; workoutForm(n); };
      } });
  };
  const goalForm = (who) => { const m = H.member(who); ui.sheet({ title: `${U.esc(m.name)}’s weekly goal`,
    body: `<div class="field"><label>Workout days per week</label><div class="pick text" id="wg">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<button type="button" class="${goalFor(who) === n ? "on" : ""}" data-n="${n}">${n}</button>`).join("")}</div></div><p class="small faint">Counts unique days with at least one workout (3 days minimum recommended).</p>`,
    onMount: (el, s) => el.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => { Store.patch(who, { workoutGoal: +b.dataset.n }); s.close(); ui.toast("Goal updated"); })) }); };

  H.act("newWorkout", (el) => workoutForm(blank(el && el.dataset ? el.dataset.who : "", el && el.dataset ? el.dataset.date : "")));
  H.act("openWorkout", (el) => openWorkout(el.dataset.id));
  H.act("woWho", (el) => { st.who = el.dataset.w; H.render(); });
  H.act("woGoal", (el) => goalForm(el.dataset.who));

  /* ---------- Apple Health Shortcut: #workouts=WHO:DATE:Type~Minutes~Calories|Type~Minutes|… ----------
     One record per day per person ("wo_hk_<who>_<date>_<n>"), so re-running the Shortcut replaces that day
     instead of duplicating. Workouts typed by hand are never touched. */
  const hkType = (name) => {
    const n = String(name || "").toLowerCase();
    if (/walk|run|treadmill|hik|elliptical|stair|cycl|bik|row/.test(n)) return "cardio";
    if (/strength|weight|functional|core|cross|hiit|smith|lift/.test(n)) return "lift";
    return "other";
  };
  const hkDay = (raw) => {
    if (!raw) return U.iso(U.today());
    const t = decodeURIComponent(raw).replace(/\+/g, " ").trim();
    let m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return U.iso(new Date(+m[1], +m[2] - 1, +m[3]));
    m = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (m) return U.iso(new Date(+m[3] < 100 ? 2000 + +m[3] : +m[3], +m[1] - 1, +m[2]));
    const d = new Date(t.replace(/\s+at\s+.*$/i, "").replace(/,?\s+\d{1,2}:\d{2}.*$/, "")); return isNaN(d) ? U.iso(U.today()) : U.iso(d);
  };
  H.importWorkoutsFromLink = () => {
    const m = location.hash.match(/^#workouts=([a-z0-9_-]+):([^:]*):?(.*)$/i);
    if (!m) return false;
    history.replaceState(null, "", location.pathname + location.search + "#fitness/workouts");
    const who = m[1].toLowerCase(); if (!H.member(who) || who === "family") { ui.toast(`Unknown person “${who}” in the workouts link`); return true; }
    let iso = hkDay(m[2]); if (iso > U.iso(U.today())) iso = U.iso(U.today());
    const items = decodeURIComponent(m[3] || "").split(/[|\n]/).map((x) => x.trim()).filter(Boolean).map((x) => {
      const [name, mins, cal, mi] = x.split("~").map((y) => (y || "").trim());
      let minutes = parseFloat(String(mins).replace(/[^\d.]/g, "")) || 0;
      if (/sec|s$/i.test(mins) || minutes > 600) minutes = minutes / 60;              // Duration sent in seconds
      if (/hr|hour/i.test(mins)) minutes = minutes * 60;
      return { name: name || "Workout", minutes: Math.round(minutes), cal: Math.round(parseFloat(String(cal || "").replace(/[^\d.]/g, "")) || 0), mi: Math.round((parseFloat(String(mi || "").replace(/[^\d.]/g, "")) || 0) * 100) / 100 };
    });
    const merged = []; items.forEach((x) => { const key = x.name.toLowerCase(); const e = merged.find((y) => y.name.toLowerCase() === key); if (e) { e.minutes += x.minutes; e.cal += x.cal; e.mi = Math.round(((e.mi || 0) + (x.mi || 0)) * 100) / 100; } else merged.push({ ...x }); });
    items.length = 0; merged.filter((x) => x.minutes >= 5).forEach((x) => { if (/^exercise( time)?$/i.test(x.name)) x.name = "Apple Watch exercise"; items.push(x); });
    const prefix = `wo_hk_${who}_${iso}_`;
    Store.all("workout", (w) => w.id.startsWith(prefix)).forEach((w) => Store.del(w.id));   // replace that day
    items.forEach((x, i) => {
      const type = hkType(x.name);
      Store.put("workout", { id: prefix + i, who, date: iso, type, name: type === "other" ? x.name : "", hkName: x.name, minutes: x.minutes, cal: x.cal || undefined, source: "health", ex: [], cardio: type === "cardio" ? { mode: /run/i.test(x.name) ? "run" : "walk", min: x.minutes, dist: x.mi || "" } : undefined, feel: 0 });
    });
    const nm = H.member(who).name, when = iso === U.iso(U.today()) ? "today" : U.relDay(U.parse(iso)).toLowerCase();
    ui.toast(items.length ? `${nm}: ${U.plural(items.length, "workout")} (${items.reduce((a, x) => a + x.minutes, 0)} min) saved for ${when} from Apple Health` : `${nm}: no workouts in Apple Health for ${when}`);
    return true;
  };
})();
