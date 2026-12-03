/* ==========================================================================
   GOALS — individual and family goals, monitored three ways:
     • checklist  (subtasks; progress = done / total)
     • number     (start → target with logged updates, e.g. pages, $, lbs)
     • habit      (check in on days; target days per week)
   Plus a family mission statement. Everything syncs like other records.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, ui = H.ui, I = H.icon;
  const st = { who: "all", show: "active" };
  const CATS = [["faith", "🙏 Faith"], ["family", "🏡 Family"], ["health", "💪 Health"], ["money", "💰 Money"], ["learning", "📚 Learning"], ["home", "🔨 Home"], ["fun", "🎉 Fun"]];
  const EMO = ["🎯", "🙏", "📖", "💪", "🏃", "🥗", "💰", "🏡", "🔨", "📚", "🎓", "✈️", "⛺", "❤️", "🌱", "⭐"];
  const today = () => U.iso(U.today());

  /* ---------- progress ---------- */
  const weekDays = () => { const s = U.startOfWeek(U.today(), Store.settings().weekStart || 0); return Array.from({ length: 7 }, (_, i) => U.iso(U.addDays(s, i))); };
  const whoList = (g) => { const w = g.who || ["family"]; return w.includes("family") ? H.members().filter((m) => !m.baby) : w.map((id) => H.member(id)).filter(Boolean); };
  const checksFor = (g, pid) => { const wl = whoList(g); if (wl.length <= 1) return g.checks || []; return (g.checksBy && g.checksBy[pid]) || []; };
  const progress = (g) => {
    if (g.done) return 100;
    if (g.type === "number") { const s = +g.start || 0, t = +g.target || 0, c = cur(g); if (t === s) return c >= t ? 100 : 0; return U.clamp(Math.round(((c - s) / (t - s)) * 100), 0, 100); }
    if (g.type === "habit") { const wl = whoList(g), wd = weekDays(), goal = Math.max(1, +g.perWeek || 1) * Math.max(1, wl.length); const n = wl.reduce((a, m) => a + wd.filter((d) => checksFor(g, m.id).includes(d)).length, 0); return Math.min(100, Math.round((n / goal) * 100)); }
    const items = g.items || []; return items.length ? Math.round((items.filter((x) => x.done).length / items.length) * 100) : 0;
  };
  const cur = (g) => { const l = (g.log || [])[(g.log || []).length - 1]; return l ? +l.v : +g.start || 0; };
  const habitStreak = (g, pid) => { let d = U.today(), n = 0; const c = new Set(pid ? checksFor(g, pid) : (g.checks || [])); if (!c.has(U.iso(d))) d = U.addDays(d, -1); while (c.has(U.iso(d))) { n++; d = U.addDays(d, -1); } return n; };
  const status = (g) => {
    if (g.done) return ["Done", "good"];
    if (!g.due) return ["", ""];
    const left = U.daysBetween(U.today(), U.parse(g.due));
    if (left < 0) return ["Past due", "bad"];
    if (g.type !== "habit" && g.created) { // on track = progress keeps pace with time elapsed
      const total = Math.max(1, U.daysBetween(U.parse(g.created), U.parse(g.due))), elapsed = total - left;
      if (progress(g) + 10 < (elapsed / total) * 100) return [`Behind · ${left}d left`, "warn"];
    }
    return [left === 0 ? "Due today" : `${left}d left`, ""];
  };
  const subline = (g) => {
    if (g.type === "number") return `${U.nf(cur(g))} of ${U.nf(+g.target || 0)}${g.unit ? " " + U.esc(g.unit) : ""}`;
    if (g.type === "habit") {
      const wl = whoList(g), wd = weekDays(), pw = g.perWeek || 1;
      if (wl.length > 1) return wl.map((m) => `${U.esc(m.name)} ${wd.filter((d) => checksFor(g, m.id).includes(d)).length}/${pw}`).join(" · ");
      const pid = wl[0] ? wl[0].id : null, sk = habitStreak(g, pid);
      return `${wd.filter((d) => checksFor(g, pid).includes(d)).length} of ${pw} this week${sk > 1 ? ` · 🔥 ${sk}-day streak` : ""}`;
    }
    return `${(g.items || []).filter((x) => x.done).length} of ${(g.items || []).length} steps`;
  };

  /* ---------- view ---------- */
  H.view("goals", () => {
    const all = Store.all("goal").sort((a, b) => (a.done - b.done) || ((a.due || "9") > (b.due || "9") ? 1 : -1));
    const list = all.filter((g) => (st.show === "active" ? !g.done : g.done)).filter((g) => st.who === "all" || (g.who || []).includes(st.who));
    const active = all.filter((g) => !g.done), fam = active.filter((g) => (g.who || []).includes("family"));
    const avg = active.length ? Math.round(active.reduce((a, g) => a + progress(g), 0) / active.length) : 0;
    const doneYear = all.filter((g) => g.done && (g.doneAt || "").slice(0, 4) === String(U.today().getFullYear())).length;
    const s = Store.settings();
    const filters = [["all", "Everyone"], ["family", "🏡 Family"], ...H.members().map((m) => [m.id, U.esc(m.name)])];
    return `
      <div class="page-head"><div><div class="eyebrow">Goals &amp; Vision</div><h1 class="display">Where we’re headed</h1></div>
        <div class="actions"><button class="btn primary" data-act="newGoal">${I.plus} New goal</button></div></div>

      <section class="card mission" data-act="editMission" role="button" aria-label="Edit family mission">
        <div class="eyebrow">Our family mission</div>
        <p class="mission-text">${s.mission ? U.esc(s.mission) : `<span class="faint">Tap to write your family mission statement, the “why” behind every goal.</span>`}</p>
        ${s.missionVerse ? `<div class="verse-ref">${U.esc(s.missionVerse)}</div>` : ""}
      </section>

      <div class="grid fit-kpis">
        ${kpi("🎯", "Active goals", active.length, `${fam.length} family · ${active.length - fam.length} personal`)}
        ${kpi("📈", "Average progress", avg + "%", active.length ? "across active goals" : "Add a goal to start")}
        ${kpi("⏰", "Need attention", active.filter((g) => ["bad", "warn"].includes(status(g)[1])).length, "behind or past due")}
        ${kpi("🏆", `Done in ${U.today().getFullYear()}`, doneYear, doneYear ? "Keep it going!" : "Your first win is coming")}
      </div>

      <div class="fit-bar">
        <div class="seg goal-who">${filters.map(([k, l]) => `<button class="${st.who === k ? "on" : ""}" data-act="goalWho" data-w="${k}">${l}</button>`).join("")}</div>
        <div class="seg">${[["active", "Active"], ["done", "Completed"]].map(([k, l]) => `<button class="${st.show === k ? "on" : ""}" data-act="goalShow" data-s="${k}">${l}</button>`).join("")}</div>
      </div>

      ${list.length ? `<div class="goals">${list.map(card).join("")}</div>`
        : `<div class="card empty" style="padding:48px"><div class="art">🎯</div>${st.show === "done" ? "No completed goals yet. You’ll get there!" : "No goals here yet."}<div style="margin-top:14px"><button class="btn primary" data-act="newGoal">${I.plus} Add a goal</button></div></div>`}`;
  });

  const kpi = (e, l, v, sub) => `<div class="card kpi"><div class="kpi-e" aria-hidden="true">${e}</div><div class="eyebrow">${l}</div><div class="kpi-v num">${v}</div><div class="small muted">${sub}</div></div>`;

  const card = (g) => {
    const p = progress(g), [stTxt, stCls] = status(g), who = (g.who || ["family"]).map((id) => H.member(id)).filter(Boolean);
    const c = who.length === 1 ? who[0].color : "var(--forest)";
    const cat = CATS.find((x) => x[0] === g.cat);
    let quick = "";
    if (!g.done && g.type === "habit") {
      const t = today(), wl = whoList(g), wd = weekDays();
      const strip = (pid, col) => wd.map((d) => {
        const dt = U.parse(d), on = checksFor(g, pid).includes(d), fut = d > t;
        return `<button type="button" class="gh-d ${on ? "on" : ""} ${d === t ? "today" : ""}" data-act="goalCheck" data-id="${g.id}" data-d="${d}" data-who="${pid}" ${fut ? "disabled" : ""} style="--c:${U.esc(col)}" title="${U.fmtDate(dt)}">${on ? "✓" : U.dayName(dt, "narrow")}</button>`;
      }).join("");
      quick = wl.length > 1
        ? `<div class="gh-multi">${wl.map((m) => `<div class="gh-row"><span class="gh-who">${ui.avatar(m, 24)}<span>${U.esc(m.name)}</span></span><div class="gh-week">${strip(m.id, m.color)}</div></div>`).join("")}</div>`
        : `<div class="gh-week">${strip(wl[0] ? wl[0].id : "", c)}</div>`;
    }
    if (!g.done && g.type === "number") quick = `<button class="btn sm primary" data-act="goalLog" data-id="${g.id}">${I.plus} Log progress</button>`;
    if (!g.done && g.type === "checklist") { const nx = (g.items || []).find((x) => !x.done); if (nx) quick = `<button class="btn sm soft goal-next" data-act="goalItem" data-id="${g.id}" data-i="${(g.items || []).indexOf(nx)}">☐ ${U.esc(nx.t)}</button>`; }
    return `<article class="card goal ${g.done ? "is-done" : ""}" style="--c:${U.esc(c)}">
      <div class="goal-top" data-act="openGoal" data-id="${g.id}" role="button">
        <div class="ring" style="--p:${p};--c:${U.esc(c)};--s:64px"><span class="num" style="font-size:15px">${p}%</span></div>
        <div class="grow"><div class="goal-title">${g.emoji || "🎯"} ${U.esc(g.title)}</div>
          <div class="small muted">${subline(g)}</div>
          <div class="goal-meta">${who.map((m) => `<span class="chip pchip" style="--c:${U.esc(m.color)}"><span class="dot"></span>${U.esc(m.id === "family" ? "Family" : m.name)}</span>`).join("")}${cat ? `<span class="chip">${cat[1]}</span>` : ""}${stTxt ? `<span class="chip st-${stCls}">${stTxt}</span>` : ""}</div></div>
      </div>
      ${quick ? `<div class="goal-quick">${quick}</div>` : ""}
    </article>`;
  };

  /* ---------- detail sheet ---------- */
  const openGoal = (id, selWho) => {
    const g = Store.get(id); if (!g) return;
    const p = progress(g), wl = whoList(g), pid = selWho && wl.some((m) => m.id === selWho) ? selWho : (wl[0] ? wl[0].id : "");
    let body = `<div style="display:flex;gap:16px;align-items:center;margin-bottom:12px"><div class="ring" style="--p:${p};--s:84px"><span class="num" style="font-size:18px">${p}%</span></div><div><div class="small muted">${subline(g)}</div>${g.due ? `<div class="small muted">Target date: ${U.fmtDate(U.parse(g.due), { month: "long", day: "numeric", year: "numeric" })}</div>` : ""}${g.why ? `<p style="margin:8px 0 0">“${U.esc(g.why)}”</p>` : ""}</div></div>`;
    if (g.type === "checklist") body += `<div class="list">${(g.items || []).map((x, i) => `<label class="item"><input type="checkbox" class="check" data-act="goalItem" data-id="${g.id}" data-i="${i}" ${x.done ? "checked" : ""}><div class="grow ${x.done ? "faint" : ""}">${U.esc(x.t)}</div></label>`).join("") || `<div class="empty">No steps yet. Edit the goal to add some.</div>`}</div>`;
    if (g.type === "number") body += `<div class="h3" style="margin:12px 0 6px">Updates</div><div class="list">${[...(g.log || [])].reverse().slice(0, 12).map((l) => `<div class="item"><div class="grow">${U.nf(+l.v)}${g.unit ? " " + U.esc(g.unit) : ""}</div><span class="small muted">${U.fmtDate(U.parse(l.d))}${l.by ? " · " + U.esc((H.member(l.by) || {}).name || "") : ""}</span></div>`).join("") || `<div class="empty">No updates yet.</div>`}</div>`;
    if (g.type === "habit") {
      const ch = checksFor(g, pid);
      body += `${wl.length > 1 ? `<div class="seg" id="ghWhoSeg" style="margin-bottom:12px">${wl.map((m) => `<button type="button" class="${m.id === pid ? "on" : ""}" data-ghwho="${m.id}">${U.esc(m.name)}</button>`).join("")}</div>` : ""}
      <div class="h3" style="margin:12px 0 6px">Last 4 weeks <span class="small faint" style="font-weight:500">· tap any day to log or undo</span></div><div class="habit-grid">${Array.from({ length: 28 }, (_, k) => { const d = U.iso(U.addDays(U.today(), k - 27)); const on = ch.includes(d); return `<button type="button" class="hd ${on ? "on" : ""} ${d === today() ? "today" : ""}" data-act="goalCheck" data-id="${g.id}" data-d="${d}" data-who="${pid}" title="${U.fmtDate(U.parse(d))}">${U.parse(d).getDate()}</button>`; }).join("")}</div>
      <div style="display:flex;gap:8px;align-items:center;margin-top:14px"><input class="input" type="date" id="ghOld" max="${today()}" value="${today()}" style="flex:1"><button type="button" class="btn" id="ghOldBtn">${I.plus} Log date</button></div>`;
    }
    ui.sheet({
      title: `${g.emoji || "🎯"} ${U.esc(g.title)}`, eyebrow: (g.who || []).includes("family") ? "Family goal" : "Personal goal", body,
      foot: `<button class="btn" data-edit>${I.edit} Edit</button><div class="r">${g.type === "number" && !g.done ? `<button class="btn" data-log>${I.plus} Log</button>` : ""}<button class="btn ${g.done ? "" : "primary"}" data-done>${g.done ? "Reopen" : "Mark complete"}</button></div>`,
      onMount: (el, s) => {
        el.querySelector("[data-edit]").onclick = () => { s.close(); goalForm(g); };
        const lg = el.querySelector("[data-log]"); if (lg) lg.onclick = () => { s.close(); logForm(g); };
        el.querySelector("[data-done]").onclick = () => { s.close(); setDone(g, !g.done); };
        el.querySelectorAll("[data-ghwho]").forEach((b) => (b.onclick = () => { s.close(); openGoal(id, b.dataset.ghwho); }));
        const ob = el.querySelector("#ghOldBtn"); if (ob) ob.onclick = () => { const d = el.querySelector("#ghOld").value; if (!d || d > today()) return; toggleHabitDate(g.id, d, pid, true); s.close(); openGoal(id, pid); ui.toast(`Logged ${U.fmtDate(U.parse(d))}`); };
        el.addEventListener("click", (e) => { if (e.target.closest("[data-act]")) setTimeout(() => { s.close(); openGoal(id, pid); }, 30); });
      },
    });
  };
  const setDone = (g, done) => {
    Store.patch(g.id, { done, doneAt: done ? new Date().toISOString() : null });
    if (done) ui.celebrate(`${g.title}: done!`, g.emoji || "🏆", (g.who || []).includes("family") ? "Teamwork makes the dream work." : "So proud of you.");
  };
  const maybeComplete = (g) => { const n = Store.get(g.id); if (n && !n.done && n.type !== "habit" && progress(n) >= 100) setDone(n, true); };

  /* ---------- forms ---------- */
  const goalForm = (g = {}) => {
    const isNew = !g.id, type = g.type || "checklist";
    ui.sheet({
      title: isNew ? "New goal" : "Edit goal",
      body: `<form id="gf">
        <div class="field"><label>Goal</label><input class="input" name="title" required value="${U.esc(g.title || "")}" placeholder="Read the Bible in a year"></div>
        <div class="field"><span class="lbl">Who is it for? <span class="faint">(pick Everyone for a family goal, or several people)</span></span>${ui.whoPicker("who", g.who || ["family"], { multi: true })}</div>
        <div class="field"><span class="lbl">Icon</span>${ui.emojiPicker("emoji", g.emoji || "🎯", EMO)}</div>
        <div class="field"><span class="lbl">Category</span>${ui.textPicker("cat", g.cat || "family", CATS)}</div>
        <div class="field"><span class="lbl">How we’ll track it</span>${ui.textPicker("type", type, [["habit", "☀️ Daily / weekly habit"], ["checklist", "☑️ Steps to finish"], ["number", "🔢 A number"]])}</div>
        <div class="t t-checklist" ${type === "checklist" ? "" : "hidden"}><div class="field"><label>Steps <span class="faint">(one per line)</span></label><textarea class="input" name="items" rows="5" placeholder="Pick a reading plan&#10;Finish Genesis&#10;Finish the Gospels">${U.esc((g.items || []).map((x) => (x.done ? "[x] " : "") + x.t).join("\n"))}</textarea></div></div>
        <div class="t t-number" ${type === "number" ? "" : "hidden"}><div class="row2"><div class="field"><label>Start</label><input class="input num" name="start" type="number" step="any" value="${g.start ?? 0}"></div><div class="field"><label>Target</label><input class="input num" name="target" type="number" step="any" value="${g.target ?? ""}" placeholder="1000"></div></div>
          <div class="field"><label>Unit</label><input class="input" name="unit" value="${U.esc(g.unit || "")}" placeholder="dollars, pages, lbs, miles…"></div></div>
        <div class="t t-habit" ${type === "habit" ? "" : "hidden"}><div class="field"><span class="lbl">Days per week <span class="faint">(7 = daily goal)</span></span>${ui.textPicker("perWeek", String(g.perWeek || 7), [["7", "Every day (7)"], ["6", "6 days"], ["5", "5 days"], ["4", "4 days"], ["3", "3 days"], ["2", "2 days"], ["1", "1 day"]])}</div></div>
        <div class="field"><label>Target date <span class="faint">(optional)</span></label><input class="input" name="due" type="date" value="${g.due || ""}"></div>
        <div class="field"><label>Why it matters <span class="faint">(optional)</span></label><textarea class="input" name="why" rows="2" placeholder="So we grow closer to God and each other">${U.esc(g.why || "")}</textarea></div>
      </form>`,
      foot: `${!isNew ? `<button class="btn danger" data-del>${I.trash} Delete</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${isNew ? "Add goal" : "Save"}</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#gf");
        f.addEventListener("change", (e) => { if (e.target.name === "type") el.querySelectorAll(".t").forEach((x) => (x.hidden = !x.classList.contains("t-" + e.target.value))); });
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          if (d.type === "number" && d.target === "") { ui.toast("Add a target number"); return; }
          const who = d.who ? d.who.split(",") : ["family"];
          const items = d.items.split("\n").map((x) => x.trim()).filter(Boolean).map((t) => ({ t: t.replace(/^\[x\]\s*/i, ""), done: /^\[x\]/i.test(t) }));
          const rec = Store.put("goal", Object.assign({}, g, { title: d.title, who: who.includes("family") && who.length > 1 ? ["family"] : who, emoji: d.emoji, cat: d.cat, type: d.type, items, start: +d.start || 0, target: d.target === "" ? null : +d.target, unit: d.unit, perWeek: U.clamp(+d.perWeek || 1, 1, 7), due: d.due || "", why: d.why, created: g.created || today() }));
          s.close(); ui.toast(isNew ? "Goal added" : "Goal saved"); maybeComplete(rec);
        };
        const del = el.querySelector("[data-del]");
        if (del) del.onclick = async () => { if (!(await ui.confirm(`Delete “${g.title}”?`, { detail: "Its progress history goes with it." }))) return; s.close(); ui.softDelete(g.id, "Goal deleted"); };
      },
    });
  };
  const logForm = (g) => ui.sheet({
    title: `Log progress`, eyebrow: U.esc(g.title),
    body: `<div class="field"><label>Where are you now?${g.unit ? ` <span class="faint">(${U.esc(g.unit)})</span>` : ""}</label><input class="input num" id="gv" type="number" step="any" value="${cur(g)}" style="font-size:28px;text-align:center"></div>
      <div class="field"><label>Date</label><input class="input" id="gd" type="date" max="${today()}" value="${today()}"></div>
      <p class="small faint">Goal: ${U.nf(+g.target || 0)}${g.unit ? " " + U.esc(g.unit) : ""}.</p>`,
    foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-save>Save</button></div>`,
    onMount: (el, s) => el.querySelector("[data-save]").onclick = () => {
      const v = +el.querySelector("#gv").value, d = el.querySelector("#gd").value || today();
      const log = [...(g.log || []), { v, d, by: H.me() }].sort((a, b) => (a.d > b.d ? 1 : -1));
      Store.patch(g.id, { log }); s.close(); ui.toast("Progress saved"); maybeComplete(g);
    },
  });
  const missionForm = () => { const s = Store.settings(); ui.sheet({
    title: "Our family mission",
    body: `<div class="field"><label>Mission statement</label><textarea class="input" id="ms" rows="4" placeholder="We love God, love each other, and serve others with joy.">${U.esc(s.mission || "")}</textarea></div>
      <div class="field"><label>Anchor verse <span class="faint">(optional)</span></label><input class="input" id="mv" value="${U.esc(s.missionVerse || "")}" placeholder="Joshua 24:15"></div>`,
    foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-save>Save</button></div>`,
    onMount: (el, sh) => el.querySelector("[data-save]").onclick = () => { Store.set({ mission: el.querySelector("#ms").value.trim(), missionVerse: el.querySelector("#mv").value.trim() }); sh.close(); ui.toast("Mission saved"); },
  }); };

  /* ---------- actions ---------- */
  H.goalProgress = progress;
  H.act("newGoal", () => goalForm({ who: st.who !== "all" ? [st.who] : ["family"] }));
  H.act("openGoal", (el) => openGoal(el.dataset.id));
  H.act("editMission", missionForm);
  H.act("goalWho", (el) => { st.who = el.dataset.w; H.render(); });
  H.act("goalShow", (el) => { st.show = el.dataset.s; H.render(); });
  H.act("goalLog", (el) => logForm(Store.get(el.dataset.id)));
  H.act("goalItem", (el, e) => { e && e.stopPropagation && e.stopPropagation(); const g = Store.get(el.dataset.id); const items = (g.items || []).map((x, i) => (i === +el.dataset.i ? { ...x, done: !x.done } : x)); Store.patch(g.id, { items }); maybeComplete(g); });
  const toggleHabitDate = (id, d, pid, forceOn = false) => {
    const g = Store.get(id); if (!g) return;
    const wl = whoList(g);
    if (wl.length <= 1) {
      const c = new Set(g.checks || []);
      if (forceOn) c.add(d); else c.has(d) ? c.delete(d) : c.add(d);
      Store.patch(id, { checks: [...c].sort() });
      return c.has(d);
    }
    const whoId = pid || (wl[0] ? wl[0].id : "ben");
    const by = Object.assign({}, g.checksBy || {});
    const c = new Set(by[whoId] || []);
    if (forceOn) c.add(d); else c.has(d) ? c.delete(d) : c.add(d);
    by[whoId] = [...c].sort();
    Store.patch(id, { checksBy: by });
    return c.has(d);
  };
  H.act("goalCheck", (el) => {
    const g = Store.get(el.dataset.id), d = el.dataset.d || today(), pid = el.dataset.who || "";
    const on = toggleHabitDate(g.id, d, pid);
    const n = Store.get(g.id);
    if (on && weekDays().filter((x) => checksFor(n, pid || (whoList(n)[0] || {}).id).includes(x)).length === (+n.perWeek || 1)) {
      const m = pid ? H.member(pid) : null;
      ui.celebrate(`${m ? m.name + " hit" : "Weekly"} habit goal!`, n.emoji || "🔥");
    }
  });
})();
