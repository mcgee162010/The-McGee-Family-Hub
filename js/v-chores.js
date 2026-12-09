/* ==========================================================================
   CHORES — family board, Levi’s kid board, rewards, completion tracking
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;
  const st = { tab: "all", monday: U.monday(U.today()) };
  const KID_CHEERS = ["Awesome job! 🌟", "You’re a superstar! ⭐", "Way to go, Levi! 🎉", "High five! ✋", "So proud of you! 💛", "Teamwork! 🙌"];

  /* Toggle a chore for the current period (or a specific date). Records who + when. */
  H.toggleChore = async (choreId, { by, date } = {}) => {
    const c = Store.get(choreId); if (!c) return;
    if (c.freq === "asneeded") return H.actions.logChore({ dataset: { id: c.id } });
    const d = date || U.today(), existing = L.doneRec(c, d);
    if (existing) { const snap = Store.del(existing.id); ui.toast(`Unchecked “${c.title}”`, { undo: () => Store.restore(snap) }); return; }
    let who = by || (c.who !== "family" ? c.who : null);
    if (!who) { const me = H.me(); who = me !== "family" ? me : await H.pickMe(); if (!who) return; }
    const per = L.period(c, d) || "x" + Date.now();
    Store.put("done", { id: `done_${c.id}_${per}`, chore: c.id, period: per, by: who, at: Date.now(), stars: c.stars || (c.kid ? 1 : 0) });
    const all = L.todayChores(d), left = all.filter((x) => !L.doneRec(x, d)).length;
    if (c.kid) { const mine = L.choresFor(c.who).filter((x) => x.freq === "daily" && L.isDueOn(x, d)); if (mine.length && mine.every((x) => L.doneRec(x, d))) ui.celebrate("All done for today, Levi!", "🏆", `+${c.stars || 1} ⭐  You earned every star today.`); else { ui.confetti(30); ui.toast(KID_CHEERS[Math.floor(Math.random() * KID_CHEERS.length)]); } }
    else if (!left && all.length) ui.celebrate("Every chore is done today!", "🎉", "Look what we accomplished together.");
    else ui.toast(`${(H.member(who) || {}).name || "Someone"} finished “${c.title}”`);
  };
  H.act("toggleChore", (el, e) => { e.preventDefault(); H.toggleChore(el.dataset.id, { by: el.dataset.by, date: el.dataset.date ? U.parse(el.dataset.date) : undefined }); });
  /* As-needed chores: every tap is a new completion ("Last done by Ben today"); undo from the toast */
  H.act("logChore", async (el, e) => {
    e && e.stopPropagation && e.stopPropagation();
    const c = Store.get(el.dataset.id); if (!c) return;
    let who = (el && el.dataset && el.dataset.by) || (c.who !== "family" ? c.who : null);
    if (!who) { const me = H.me(); who = me !== "family" ? me : await H.pickMe(); if (!who) return; }
    const rec = Store.put("done", { id: `done_${c.id}_x${Date.now()}`, chore: c.id, period: "x" + U.iso(U.today()), by: who, at: Date.now(), stars: c.stars || (c.kid ? 1 : 0) });
    ui.toast(`${(H.member(who) || {}).name || "Someone"} did “${c.title}”`, { undo: () => Store.del(rec.id) });
  });

  H.choreRow = (c, d = U.today()) => {
    const done = L.doneRec(c, d), m = H.member(c.who);
    return `<div class="item ${done ? "done" : ""}">
      <input type="checkbox" class="check" ${done ? "checked" : ""} data-act="toggleChore" data-id="${c.id}" style="--c:${U.esc(m ? m.color : "#3E5E4A")}" aria-label="${U.esc(c.title)}">
      <div class="grow tap" data-act="editChore" data-id="${c.id}" role="button" aria-label="Edit ${U.esc(c.title)}"><div class="title">${c.emoji || ""} ${U.esc(c.title)}</div>
        <div class="small muted">${done ? `✓ ${U.esc((H.member(done.by) || {}).name || "")} · ${new Date(done.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : `${L.FREQ[c.freq]}${c.freq === "weekly" ? (c.days && c.days.length ? " · " + c.days.map((x) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][x]).join(", ") : " · any day this week") : ""}`}</div></div>
      ${ui.avatar(m, 32)}<button class="btn sm icon ghost edit" data-act="editChore" data-id="${c.id}" aria-label="Edit ${U.esc(c.title)}">${I.edit}</button></div>`;
  };

  /* One page, everything visible: Today · This week · This month · As needed.
     Every row has one big button. Tabs only for Levi's board and History. */
  const SEC = [["today", "Today", "☀️"], ["weekly", "This week", "📅"], ["monthly", "This month", "🗓️"], ["asneeded", "As needed", "🔁"]];
  const whoName = (id) => (H.member(id) || {}).name || "";
  const ago = (t) => { const d = new Date(t); return U.sameDay(d, U.today()) ? `today ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : U.relDayIn(d); };
  const CADL = { 2: "Every few days", 7: "Weekly", 14: "Every 2 weeks", 30: "Monthly", 90: "Every 3 months" };
  const cadLabel = (n) => (n ? CADL[n] || `Every ${n} days` : "Whenever");
  /* days until due (negative = late); null when there is no cadence */
  const dueIn = (c) => { if (!c.every) return null; const last = L.lastDone(c); if (!last) return 0; return c.every - U.daysBetween(new Date(last.at), U.today()); };
  H.choreDueIn = dueIn; H.choreCadence = cadLabel;
  /* A chore row: big check / Done button on the left-most tap area, name opens edit */
  const row = (c, kind, today) => {
    const m = H.member(c.who), last = L.lastDone(c);
    const done = kind === "asneeded" ? (last && U.sameDay(new Date(last.at), today) ? last : null) : L.doneRec(c, today);
    const shared = c.who === "family", adults = H.members().filter((x) => !x.baby && !x.kid);
    const byM = done ? H.member(done.by) : null;
    let sub = "";
    if (done) sub = `${kind === "asneeded" && c.every ? cadLabel(c.every) + " · " : ""}✓ ${U.esc(whoName(done.by))} · ${ago(done.at)}`;
    else if (kind === "asneeded") { const cad = cadLabel(c.every), d = dueIn(c); sub = [cad, last ? `Last: ${U.esc(whoName(last.by))} · ${ago(last.at)}` : "Not done yet", d !== null && d <= 0 ? `<b class="cdue">Due${d < 0 ? ` · ${-d}d late` : " now"}</b>` : d !== null && d <= 2 ? `due in ${d}d` : ""].filter(Boolean).join(" · "); }
    else if (kind === "weekly") sub = L.anyDay(c) ? "Any day this week" : `Due ${U.relDayIn(L.dueDate(c, today))}`;
    else if (kind === "monthly") { const due = L.dueDate(c, today); sub = due < today ? "Overdue" : `Due ${U.relDayIn(due)}`; }
    else sub = c.days && c.days.length ? c.days.map((x) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][x]).join(" · ") : "Every day";
    const color = (byM || m) ? (byM || m).color : "#3E5E4A";
    const btn = kind === "asneeded"
      ? `<button class="cbtn log ${done ? "on" : ""}" data-act="logChore" data-id="${c.id}" aria-label="Log ${U.esc(c.title)}">${done ? "✓" : "Done"}</button>`
      : `<button class="cbtn ${done ? "on" : ""}" data-act="toggleChore" data-id="${c.id}" aria-pressed="${!!done}" aria-label="${done ? "Undo" : "Mark done"}: ${U.esc(c.title)}" style="--c:${U.esc(color)}">${done ? "✓" : ""}</button>`;
    const right = shared && (!done || kind === "asneeded")
      ? `<div class="cwho">${adults.map((a) => `<button type="button" class="cwho-b" data-act="${kind === "asneeded" ? "logChore" : "toggleChore"}" data-id="${c.id}" data-by="${a.id}" style="--c:${U.esc(a.color)}" title="${U.esc(a.name)} did this">${ui.avatar(a, 24)}<span>${U.esc(a.name)}</span></button>`).join("")}</div>`
      : ui.avatar(byM || m, 34);
    return `<div class="crow ${done ? "done" : ""}" style="--c:${U.esc(color)}">
      ${btn}
      <button class="ctext" data-act="editChore" data-id="${c.id}"><span class="ct">${c.emoji ? c.emoji + " " : ""}${U.esc(c.title)}${c.stars ? ` <span class="cstar">${c.stars}⭐</span>` : ""}</span><span class="cs">${sub}</span></button>
      ${right}</div>`;
  };
  const listFor = (kind, today) => {
    const all = Store.all("chore", (c) => !c.paused);
    let list = kind === "today" ? all.filter((c) => c.freq === "daily" && L.isDueOn(c, today))
      : all.filter((c) => c.freq === kind);
    const isDone = (c) => (kind === "asneeded" ? false : !!L.doneRec(c, today));
    const due = (c) => (kind === "asneeded" ? (dueIn(c) ?? 999) : 0);
    return list.sort((a, b) => isDone(a) - isDone(b) || due(a) - due(b) || (a.order ?? 99) - (b.order ?? 99) || a.title.localeCompare(b.title));
  };
  const sameName = () => { const seen = {}; Store.all("chore", (c) => !c.paused).forEach((c) => { const k = c.title.trim().toLowerCase(); seen[k] = (seen[k] || 0) + 1; }); return Object.entries(seen).filter(([, n]) => n > 1).map(([k]) => k); };

  H.view("chores", (arg) => {
    if (arg === "levi") st.tab = "levi"; else if (arg === "history") st.tab = "history"; else if (arg === "week") st.tab = "week"; else if (!arg) st.tab = ["levi", "history", "week"].includes(st.tab) ? st.tab : "all";
    const today = U.today(), wk = L.weekStats(st.tab === "week" ? st.monday : today);
    const head = `<div class="page-head"><div><div class="eyebrow">Chores</div><h1 class="display">Teamwork makes the dream work</h1></div>
        <div class="actions"><button class="btn primary big" data-act="newChore">${I.plus} New chore</button></div></div>
      <div class="seg" style="margin-bottom:18px">${[["all", "All chores"], ["week", "📅 Week view"], ["levi", "⭐ Levi’s board"], ["history", "History"]].map(([k, l]) => `<button class="${st.tab === k ? "on" : ""}" data-act="choreTab" data-t="${k}">${l}</button>`).join("")}</div>`;
    if (st.tab === "levi") return head + H.kidBoard();
    if (st.tab === "history") return head + historyTab();
    if (st.tab === "week") return head + weekTab(today);
    const dupes = sameName();
    const people = H.members().filter((m) => !m.baby);
    return head + `
      <div class="chips-sum">
        <div class="sum-pill"><div class="ring" style="--p:${wk.pct};--s:46px"><span class="num" style="font-size:12px">${wk.pct}%</span></div><div><b>This week</b><div class="small muted">${wk.done} of ${wk.expected} done</div></div></div>
        ${people.map((m) => `<div class="sum-pill" style="--c:${U.esc(m.color)}">${ui.avatar(m, 40)}<div><b>${U.esc(m.name)}</b><div class="small muted">${wk.byPerson[m.id] || 0} this week${m.kid ? ` · ⭐ ${L.stars(m.id).balance}` : ""}</div></div></div>`).join("")}
      </div>
      ${dupes.length ? `<div class="gbanner warn"><span class="gb-i">🧹</span><div class="grow"><div class="gb-h">Some chores are listed twice</div><div class="small muted">${dupes.map((d) => `“${U.esc(d)}”`).join(", ")}. Tap one to edit or delete the extra.</div></div></div>` : ""}
      <div class="csecs">${SEC.map(([kind, label, e]) => {
        const list = listFor(kind, today), left = kind === "asneeded" ? list.length : list.filter((c) => !L.doneRec(c, today)).length;
        return `<section class="card csec">
          <div class="csec-h"><span class="ce">${e}</span><h2 class="h2">${label}</h2>${kind === "asneeded" ? `<span class="chip">${list.length}</span>` : `<span class="chip ${left ? "" : "ok"}">${left ? `${left} to do` : "All done ✓"}</span>`}</div>
          ${list.length ? `<div class="clist">${list.map((c) => row(c, kind, today)).join("")}</div>` : `<div class="cempty">${kind === "asneeded" ? "Things you do whenever they come up (laundry, air filters) go here." : "Nothing here."} <button class="link" data-act="newChoreFreq" data-f="${kind === "today" ? "daily" : kind}">Add one</button></div>`}
        </section>`; }).join("")}</div>`;
  });
  H.act("choreTab", (el) => { if (el.dataset.t === "levi") { H.go("levi"); return; } st.tab = el.dataset.t; H.go(st.tab === "all" ? "chores" : "chores/" + st.tab); H.render(); });
  H.act("choreWeekNav", (el) => { const dir = +el.dataset.dir; st.monday = dir === 0 ? U.monday(U.today()) : U.addDays(st.monday, dir * 7); H.render(); });
  H.act("newChoreFreq", (el) => H.choreForm({ freq: el.dataset.f }));

  const weekTab = (today) => {
    const mon = st.monday, sun = U.addDays(mon, 6), all = Store.all("chore", (c) => !c.paused && c.freq !== "asneeded");
    const fmt = (d) => d.toLocaleDateString([], { month: "short", day: "numeric" });
    const days = Array.from({ length: 7 }, (_, i) => U.addDays(mon, i));
    const dueOn = (d) => all.filter((c) => {
      if (c.freq === "daily") return L.isDueOn(c, d);
      if (c.freq === "weekly") return c.days && c.days.length && c.days.includes(d.getDay());
      if (c.freq === "monthly") return L.isDueOn(c, d);
      return false;
    }).sort((a, b) => (!!L.doneRec(a, d)) - (!!L.doneRec(b, d)) || (a.order ?? 99) - (b.order ?? 99) || a.title.localeCompare(b.title));
    const flex = all.filter((c) => L.anyDay(c)).sort((a, b) => (!!L.doneRec(a, mon)) - (!!L.doneRec(b, mon)) || (a.order ?? 99) - (b.order ?? 99) || a.title.localeCompare(b.title));
    return `
      <div class="cweek-bar">
        <div class="cweek-nav">
          <button class="btn icon" data-act="choreWeekNav" data-dir="-1" aria-label="Previous week">‹</button>
          <button class="btn" data-act="choreWeekNav" data-dir="0">This week</button>
          <button class="btn icon" data-act="choreWeekNav" data-dir="1" aria-label="Next week">›</button>
          <span class="h2" style="margin:0 0 0 6px">${fmt(mon)} – ${fmt(sun)}</span>
        </div>
      </div>
      <div class="cweek-grid">${days.map((d) => {
        const isToday = U.sameDay(d, today), list = dueOn(d), doneN = list.filter((c) => L.doneRec(c, d)).length;
        const iso = U.iso(d);
        return `<section class="card cday ${isToday ? "today" : ""}">
          <div class="cday-h">
            <div><div class="cday-w">${d.toLocaleDateString([], { weekday: "short" })}</div><div class="cday-d">${d.getDate()}</div></div>
            ${isToday ? `<span class="chip ok">Today</span>` : list.length ? `<span class="chip ${doneN === list.length ? "ok" : ""}">${doneN}/${list.length}</span>` : ""}
          </div>
          <div class="cday-list">${list.length ? list.map((c) => {
            const done = L.doneRec(c, d), m = H.member(c.who), byM = done ? H.member(done.by) : null;
            const color = (byM || m) ? (byM || m).color : "#3E5E4A";
            return `<div class="cw-item ${done ? "done" : ""}" style="--c:${U.esc(color)}">
              <button type="button" class="cw-btn ${done ? "on" : ""}" data-act="toggleChore" data-id="${c.id}" data-date="${iso}" aria-pressed="${!!done}" aria-label="${done ? "Undo" : "Mark done"}: ${U.esc(c.title)}">${done ? "✓" : ""}</button>
              <button type="button" class="cw-text" data-act="editChore" data-id="${c.id}">
                <span class="cw-t">${c.emoji ? c.emoji + " " : ""}${U.esc(c.title)}</span>
                <span class="cw-s">${done ? `✓ ${U.esc(whoName(done.by))}` : (m && m.id !== "family" ? U.esc(m.name) : "Everyone")}</span>
              </button>
            </div>`;
          }).join("") : `<div class="cday-empty">Nothing scheduled</div>`}</div>
        </section>`;
      }).join("")}</div>
      ${flex.length ? `<section class="card csec" style="margin-top:var(--gap)">
        <div class="csec-h"><span class="ce">📅</span><h2 class="h2">Flexible this week</h2><span class="chip ${flex.filter((c) => !L.doneRec(c, mon)).length ? "" : "ok"}">${flex.filter((c) => !L.doneRec(c, mon)).length ? `${flex.filter((c) => !L.doneRec(c, mon)).length} to do` : "All done ✓"}</span></div>
        <div class="clist">${flex.map((c) => row(c, "weekly", mon)).join("")}</div>
      </section>` : ""}`;
  };

  const todayTab = (today) => {
    const list = L.todayChores(today), left = list.filter((c) => !L.doneRec(c, today)), done = list.filter((c) => L.doneRec(c, today));
    return `<div class="grid" style="grid-template-columns:1fr 1fr;align-items:start">
      <div class="card"><div class="card-head"><div class="h2">To do</div><span class="chip">${left.length}</span></div><div class="list">${left.length ? left.map((c) => H.choreRow(c, today)).join("") : `<div class="empty"><div class="art">🎉</div>Everything’s done. Nice work, team!</div>`}</div></div>
      <div class="card"><div class="card-head"><div class="h2">Done</div><span class="chip" style="background:var(--sage-pale);color:var(--forest)">${done.length}</span></div><div class="list">${done.length ? done.map((c) => H.choreRow(c, today)).join("") : `<div class="empty"><div class="art">🌱</div>Let’s make today count!</div>`}</div></div>
    </div>`;
  };
  const boardTab = (today) => `<div class="board">${[...H.members().filter((m) => !m.baby), H.member("family")].map((m) => {
    const list = L.todayChores(today).filter((c) => c.who === m.id), d = list.filter((c) => L.doneRec(c, today)).length;
    return `<div class="col-card" style="--c:${U.esc(m.color)}"><div class="col-top">${ui.avatar(m, 48)}<div class="grow"><div class="h2">${U.esc(m.id === "family" ? "Everyone" : m.name)}</div><div class="small muted">${d} of ${list.length} today</div></div></div>
      <div class="col-list">${list.length ? list.map((c) => { const done = L.doneRec(c, today); return `<div class="chore ${done ? "done" : ""}"><input type="checkbox" class="check" style="--c:${U.esc(m.color)}" ${done ? "checked" : ""} data-act="toggleChore" data-id="${c.id}" aria-label="${U.esc(c.title)}"><div class="grow tap" data-act="editChore" data-id="${c.id}" role="button"><div class="title">${c.emoji || ""} ${U.esc(c.title)}</div><div class="by">${done ? `✓ ${U.esc((H.member(done.by) || {}).name)} at ${new Date(done.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : L.FREQ[c.freq]}</div></div><button class="btn sm icon ghost edit" data-act="editChore" data-id="${c.id}" aria-label="Edit ${U.esc(c.title)}">${I.edit}</button></div>`; }).join("") : `<div class="empty" style="padding:20px">Free day 🌿</div>`}</div></div>`;
  }).join("")}</div>`;
  const allTab = () => {
    const groups = Object.entries(L.FREQ);
    return `<div class="grid" style="grid-template-columns:1fr 1fr;align-items:start">${groups.map(([f, label]) => {
      const list = Store.all("chore", (c) => c.freq === f).sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
      return `<div class="card"><div class="card-head"><div class="h2">${label}</div><span class="chip">${list.length}</span></div><div class="list">${list.length ? list.map((c) => { const last = L.lastDone(c), m = H.member(c.who), due = L.dueDate(c); return `<div class="item tap" data-act="editChore" data-id="${c.id}">
        <span style="font-size:24px;width:32px;text-align:center">${c.emoji || "✅"}</span>
        <div class="grow"><div class="title">${U.esc(c.title)} ${ui.demo(c)} ${c.paused ? '<span class="chip">Paused</span>' : ""}</div><div class="small muted">${due ? "Due " + U.relDayIn(due) + " · " : ""}${last ? `Last done by ${U.esc((H.member(last.by) || {}).name || "")} ${U.relDayIn(new Date(last.at))}` : "Not done yet"}${c.stars ? ` · ${c.stars}⭐` : ""}</div></div>
        ${ui.avatar(m, 32)}${f === "asneeded" ? `<button class="btn sm soft" data-act="logChore" data-id="${c.id}">${last && U.sameDay(new Date(last.at), U.today()) ? "✓ Done today" : "Done"}</button>` : ""}</div>`; }).join("") : `<div class="empty">None yet.</div>`}</div></div>`;
    }).join("")}</div>`;
  };
  const historyTab = () => {
    const recs = Store.all("done").sort((a, b) => b.at - a.at).slice(0, 80);
    if (!recs.length) return `<div class="card empty"><div class="art">📜</div>Completed chores will show up here.</div>`;
    let lastDay = "";
    return `<div class="card"><div class="list">${recs.map((r) => { const c = Store.get(r.chore) || Store.recs[r.chore] || { title: "Removed chore" }, d = new Date(r.at), day = U.relDay(d);
      const head = day !== lastDay ? `<div class="eyebrow" style="margin:14px 0 4px">${day}</div>` : ""; lastDay = day;
      return `${head}<div class="item">${ui.avatar(r.by, 36)}<div class="grow"><div class="title">${c.emoji || ""} ${U.esc(c.title)}</div><div class="small muted">${U.esc((H.member(r.by) || {}).name || "")} · ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}${r.stars ? ` · +${r.stars}⭐` : ""}</div></div><button class="btn sm ghost" data-act="undoDone" data-id="${r.id}">Undo</button></div>`; }).join("")}</div></div>`;
  };
  H.act("undoDone", (el) => ui.softDelete(el.dataset.id, "Completion removed"));

  /* ---------- Levi’s board ---------- */
  H.kidBoard = (kidId = "levi") => {
    const kid = H.member(kidId); if (!kid) return "";
    const today = U.today();
    const daily = L.choresFor(kidId).filter((c) => c.freq === "daily" && L.isDueOn(c, today));
    const weekly = L.choresFor(kidId).filter((c) => c.freq === "weekly");
    const dd = daily.filter((c) => L.doneRec(c, today)).length;
    const st2 = L.stars(kidId), rewards = Store.all("reward", (r) => r.who === kidId).sort((a, b) => a.cost - b.cost);
    const nextR = rewards.find((r) => r.cost > st2.balance);
    const side = L.sideNow();
    const card = (c) => { const done = L.doneRec(c, today); return `<button class="kcard ${done ? "done" : ""}" data-act="toggleChore" data-id="${c.id}" aria-pressed="${!!done}">
      <span class="ke">${c.emoji || "⭐"}</span><span class="kt">${U.esc(c.title)}</span><span class="kbox">${done ? "✓" : ""}</span><span class="tiny" style="font-weight:800;color:#B07A12">${"⭐".repeat(c.stars || 1)}</span></button>`; };
    return `<div class="kid">
      <div class="kid-head">${ui.avatar(kid, 84)}<div><div class="hey">Hi ${U.esc(kid.name)}! 👋</div><div style="font:600 17px var(--round);color:#7A5A22">${side === "dad" ? "You’re at Dad’s this week. Your stars are waiting here for you! 💛" : dd === daily.length && daily.length ? "You did everything today. Amazing! 🏆" : "Let’s earn some stars today!"}</div></div>
        <div class="kid-stars">⭐ <span class="num">${st2.balance}</span></div></div>
      <div class="kid-prog"><span style="font:800 18px var(--round);color:#7A5A22">Today</span><div class="bar"><i style="width:${daily.length ? (dd / daily.length) * 100 : 0}%"></i></div><span style="font:800 18px var(--round);color:#7A5A22" class="num">${dd}/${daily.length}</span></div>
      <div class="kid-grid">${daily.map(card).join("") || `<div class="empty">No chores today. Go play! 🎈</div>`}</div>
      ${weekly.length ? `<div style="font:800 22px var(--round);color:#5A3E12;margin:26px 0 12px">This week</div><div class="kid-grid">${weekly.map(card).join("")}</div>` : ""}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:26px">
        <div><div style="font:800 22px var(--round);color:#5A3E12;margin-bottom:12px">🎁 Rewards</div>
          ${rewards.map((r) => `<div class="reward" style="margin-bottom:10px"><span style="font-size:34px">${r.emoji}</span><div class="grow" style="flex:1"><div style="font:800 17px var(--round);color:#3F2E14">${U.esc(r.title)}</div><div class="bar" style="height:8px;margin-top:6px"><i style="width:${Math.min(100, (st2.balance / r.cost) * 100)}%;background:linear-gradient(90deg,#F2C14E,#E58E3A)"></i></div></div>
            <button class="btn sm ${st2.balance >= r.cost ? "primary" : ""}" ${st2.balance >= r.cost ? "" : "disabled"} data-act="redeem" data-id="${r.id}">${r.cost} ⭐</button></div>`).join("") || `<div class="reward kid-empty">Ask Mom or Dad to add a reward!</div>`}
          <button class="btn sm kid-add" data-act="newReward" data-who="${kidId}" style="margin-top:4px">${I.plus} Add reward</button></div>
        <div><div style="font:800 22px var(--round);color:#5A3E12;margin-bottom:12px">🏅 Milestones</div>
          ${[10, 25, 50, 100, 250].map((n) => `<div class="reward" style="margin-bottom:10px;${st2.earned >= n ? "" : "opacity:.45"}"><span style="font-size:30px">${st2.earned >= n ? "🏅" : "🔒"}</span><div style="font:800 17px var(--round);color:#3F2E14">${n} stars earned</div><span style="margin-left:auto;font-weight:800;color:#B07A12">${st2.earned >= n ? "Unlocked!" : `${n - st2.earned} to go`}</span></div>`).join("")}
          ${nextR ? `<p style="font:700 15px var(--round);color:#7A5A22">Only ${nextR.cost - st2.balance} more ⭐ until “${U.esc(nextR.title)}”!</p>` : ""}</div>
      </div></div>`;
  };
  H.act("redeem", async (el) => {
    const r = Store.get(el.dataset.id), bal = L.stars(r.who).balance;
    if (bal < r.cost) return;
    if (!(await ui.confirm(`Use ${r.cost} ⭐ for “${r.title}”?`, { ok: "Yes, let’s do it!", danger: false, detail: "A grown-up should say OK first." }))) return;
    Store.put("redeem", { who: r.who, reward: r.id, title: r.title, cost: r.cost, at: Date.now() });
    ui.celebrate(`${r.title}!`, r.emoji, "Reward unlocked. Enjoy!");
  });
  H.act("newReward", (el) => rewardForm({ who: el.dataset.who }));
  const rewardForm = (r) => {
    ui.sheet({
      title: r.id ? "Edit reward" : "New reward",
      body: `<form id="rf"><div class="field"><label>Reward</label><input class="input" name="title" required value="${U.esc(r.title || "")}" placeholder="Pick dessert, park trip…"></div>
        <div class="row2"><div class="field"><label>Stars needed</label><input class="input" name="cost" type="number" min="1" value="${r.cost || 10}"></div><div class="field"><label>Icon</label>${ui.emojiPicker("emoji", r.emoji || "🎁", ["🎁", "🍦", "🎬", "🎮", "📱", "🏞️", "🍕", "🧸", "🎨", "⚽"])}</div></div></form>`,
      foot: `${r.id ? `<button class="btn danger" data-del>${I.trash}</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#rf");
        el.querySelector("[data-save]").onclick = () => { if (!f.reportValidity()) return; const d = ui.formData(f); Store.put("reward", Object.assign({}, r, { title: d.title, cost: Math.max(1, +d.cost || 1), emoji: d.emoji, demo: false })); s.close(); };
        const del = el.querySelector("[data-del]"); if (del) del.onclick = () => { s.close(); ui.softDelete(r.id, "Reward removed"); };
      },
    });
  };

  /* ---------- Chore form ---------- */
  const EMO = ["🧹", "🧽", "🍽️", "🧺", "🛏️", "🗑️", "🚿", "🪥", "🎒", "🐕", "💩", "🦴", "🐈", "📚", "🧸", "🌱", "🚗", "🛒", "🍼", "🧊", "🌬️", "📝", "⭐"];
  H.choreForm = (c = {}) => {
    const isNew = !c.id;
    ui.sheet({
      title: isNew ? "New chore" : "Edit chore", eyebrow: c.demo ? "Sample chore" : "",
      body: `<form id="cf">
        <div class="field"><label>Chore</label><input class="input" name="title" required value="${U.esc(c.title || "")}" placeholder="Water the plants"></div>
        <div class="field"><span class="lbl">Icon</span>${ui.emojiPicker("emoji", c.emoji || "🧹", EMO)}</div>
        <div class="field"><span class="lbl">Who</span>${ui.whoPicker("who", c.who || "family")}</div>
        <div class="field"><span class="lbl">How often</span>${ui.textPicker("freq", c.freq || "daily", Object.entries(L.FREQ))}</div>
        <div class="field days" ${["daily", "weekly"].includes(c.freq || "daily") ? "" : "hidden"}><span class="lbl">On these days <span class="faint">(leave empty: daily = every day · weekly = any day that week)</span></span>
          <div class="pick text" data-pick="days" data-multi="1"><input type="hidden" name="days" value="${(c.days || []).join(",")}">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => `<button type="button" class="${(c.days || []).includes(i) ? "on" : ""}" data-v="${i}">${d}</button>`).join("")}</div></div>
        <div class="field cad" ${c.freq === "asneeded" ? "" : "hidden"}><span class="lbl">About how often? <span class="faint">(shows a gentle “due” nudge, never a deadline)</span></span>${ui.textPicker("every", c.every ? String(c.every) : "", [["", "Whenever"], ["2", "Every few days"], ["7", "Weekly"], ["14", "Every 2 weeks"], ["30", "Monthly"], ["90", "Every 3 months"]])}</div>
        <div class="field dom" ${c.freq === "monthly" ? "" : "hidden"}><label>Day of the month</label><input class="input" type="number" name="dom" min="1" max="31" value="${c.dom || 1}"></div>
        <div class="row2"><div class="field"><label>Stars earned (kids)</label><input class="input" type="number" name="stars" min="0" max="10" value="${c.stars ?? 0}"></div>
          <div class="field"><label style="display:flex;align-items:center;gap:10px;margin-top:30px"><input type="checkbox" class="check" name="kid" ${c.kid ? "checked" : ""}> Show on kid board</label></div></div>
        <div class="field"><label>Notes</label><textarea class="input" name="notes" placeholder="Tips, where supplies are…">${U.esc(c.notes || "")}</textarea></div>
        ${!isNew ? `<div class="field"><label style="display:flex;align-items:center;gap:10px"><input type="checkbox" class="check" name="paused" ${c.paused ? "checked" : ""}> Pause this chore</label></div>` : ""}
      </form>`,
      foot: `${!isNew ? `<button class="btn danger" data-del>${I.trash} Delete</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${isNew ? "Add chore" : "Save"}</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#cf");
        f.addEventListener("change", (e) => { if (e.target.name === "freq") { el.querySelector(".days").hidden = !["daily", "weekly"].includes(e.target.value); el.querySelector(".dom").hidden = e.target.value !== "monthly"; el.querySelector(".cad").hidden = e.target.value !== "asneeded"; } if (e.target.name === "who" && e.target.value && (H.member(e.target.value) || {}).kid) { f.kid.checked = true; if (!+f.stars.value) f.stars.value = 1; } });
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          Store.put("chore", Object.assign({}, c, { title: d.title, emoji: d.emoji, who: d.who || "family", freq: d.freq, days: d.days ? d.days.split(",").map(Number) : [], dom: +d.dom || 1, every: d.freq === "asneeded" ? (+d.every || 0) : 0, stars: +d.stars || 0, kid: !!f.kid.checked, notes: d.notes, paused: f.paused ? f.paused.checked : false, demo: false, order: c.order ?? Store.all("chore").length }));
          s.close(); ui.toast(isNew ? "Chore added" : "Chore saved");
        };
        const del = el.querySelector("[data-del]");
        if (del) del.onclick = async () => { if (!(await ui.confirm(`Delete “${c.title}”?`, { detail: "Past completions stay in History." }))) return; s.close(); ui.softDelete(c.id, "Chore deleted"); };
      },
    });
  };
  H.act("newChore", () => H.choreForm({}));
  H.act("editChore", (el, e) => { e.stopPropagation(); H.choreForm(Store.get(el.dataset.id)); });
})();
