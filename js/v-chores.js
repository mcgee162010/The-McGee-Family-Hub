/* ==========================================================================
   CHORES — family board, Levi’s kid board, rewards, completion tracking
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;
  const st = { tab: "all", monday: U.monday(U.today()) };
  const KID_CHEERS = ["Awesome job! 🌟", "You’re a superstar! ⭐", "Way to go, Levi! 🎉", "High five! ✋", "So proud of you! 💛", "Teamwork! 🙌"];

  /* Seed Levi's completed 10-star Cookies & milk milestone once, and celebrate newly unlocked milestones/badges */
  const ensureCookiesReward = () => {
    if (Store.meta.cookiesRewardSeeded) return;
    const has10 = Store.all("reward", (r) => r.who === "levi" && !r.demo && (r.cost === 10 || /cookies/i.test(r.title || "")));
    if (!has10.length) Store.put("reward", { id: "reward_levi_10_cookies", who: "levi", title: "Cookies & milk", emoji: "🍪", cost: 10, demo: false });
    Store.meta.cookiesRewardSeeded = Date.now();
    Store.save();
  };
  H.checkLeviMilestones = ({ quiet = false } = {}) => {
    ensureCookiesReward();
    const st2 = L.stars("levi");
    const rewards = Store.all("reward", (r) => r.who === "levi").sort((a, b) => a.cost - b.cost);
    const badges = L.kidBadges ? L.kidBadges("levi") : [];
    const seenR = Store.local("levSeenMilestones");
    const seenB = Store.local("levSeenBadges");
    if (!seenR) {
      Store.local("levSeenMilestones", rewards.filter((r) => st2.earned >= r.cost).map((r) => r.id));
    }
    if (!seenB) {
      Store.local("levSeenBadges", badges.filter((b) => b.unlocked).map((b) => b.id));
    }
    if (!seenR || !seenB || quiet) return false;
    const rSet = new Set(seenR), bSet = new Set(seenB);
    const newR = rewards.filter((r) => st2.earned >= r.cost && !rSet.has(r.id));
    const newB = badges.filter((b) => b.unlocked && !bSet.has(b.id));
    if (!newR.length && !newB.length) return false;
    newR.forEach((r) => rSet.add(r.id));
    newB.forEach((b) => bSet.add(b.id));
    Store.local("levSeenMilestones", [...rSet]);
    Store.local("levSeenBadges", [...bSet]);
    if (newR.length) {
      const top = newR[newR.length - 1];
      ui.confetti && ui.confetti(70);
      ui.celebrate(`Milestone! ${top.title}!`, top.emoji || "🎁", `You hit ${top.cost} ⭐! Time to celebrate with Mom & Dad!`);
    } else if (newB.length) {
      const b = newB[0];
      ui.confetti && ui.confetti(60);
      ui.celebrate(`New Badge: ${b.title}!`, b.emoji, b.desc);
    }
    return true;
  };

  /* Toggle a chore for the current period (or a specific date). Records who + when. */
  /* Completion time: now for today; a sensible time on that day for catch-up (morning 8 AM, bedtime 8 PM, else 5 PM) */
  const stamp = (c, d) => (U.sameDay(d, U.today()) ? Date.now() : new Date(d.getFullYear(), d.getMonth(), d.getDate(), c.when === "morning" ? 8 : c.when === "bedtime" ? 20 : 17).getTime());
  H.toggleChore = async (choreId, { by, date } = {}) => {
    const c = Store.get(choreId); if (!c) return;
    if (c.freq === "asneeded") return H.actions.logChore({ dataset: { id: c.id } });
    const d = date || U.today(), existing = L.doneRec(c, d);
    if (existing) { const snap = Store.del(existing.id); ui.toast(`Unchecked “${c.title}”`, { undo: () => Store.restore(snap) }); return; }
    let who = by || (c.who !== "family" ? c.who : null);
    if (!who) { const me = H.me(); who = me !== "family" ? me : await H.pickMe(); if (!who) return; }
    const per = L.period(c, d) || "x" + Date.now();
    Store.put("done", { id: `done_${c.id}_${per}`, chore: c.id, period: per, by: who, at: stamp(c, d), stars: c.stars || (c.kid ? 1 : 0) });
    const all = L.todayChores(d), left = all.filter((x) => !L.doneRec(x, d)).length;
    if (c.kid) {
      const hitMilestone = H.checkLeviMilestones();
      if (!hitMilestone) {
        const mine = L.choresFor(c.who).filter((x) => x.freq === "daily" && L.isDueOn(x, d));
        const req = mine.filter((x) => x.required && x.type !== "routine");
        const grp = c.type === "routine" ? mine.filter((x) => x.type === "routine" && (x.when || "morning") === (c.when || "morning")) : [];
        if (grp.length > 1 && grp.every((x) => L.doneRec(x, d))) ui.celebrate(`${{ morning: "Morning", bedtime: "Bedtime", anytime: "Daily" }[c.when || "morning"]} routine done!`, c.when === "bedtime" ? "🌙" : "🌅", "You took great care of yourself today! 💛");
        else if (c.required && c.type !== "routine" && req.length && req.every((x) => L.doneRec(x, d))) ui.celebrate("Must-do chores done!", "✅", "Great job, Levi! Every extra chore now earns bonus stars.");
        else if (mine.length && mine.every((x) => L.doneRec(x, d))) ui.celebrate("All done for today, Levi!", "🏆", `+${c.stars || 1} ⭐  You earned every star today.`);
        else { ui.kidFx({ emoji: c.emoji, stars: c.stars || 1 }); ui.toast(KID_CHEERS[Math.floor(Math.random() * KID_CHEERS.length)]); }
      }
    }
    else if (!left && all.length) ui.celebrate("Every chore is done today!", "🎉", "Look what we accomplished together.");
    else ui.toast(`${(H.member(who) || {}).name || "Someone"} finished “${c.title}”`);
  };
  H.act("toggleChore", (el, e) => { e.preventDefault(); H._fxAt = el.getBoundingClientRect ? el.getBoundingClientRect() : null; H.toggleChore(el.dataset.id, { by: el.dataset.by, date: el.dataset.date ? U.parse(el.dataset.date) : undefined }); });
  /* As-needed chores: every tap is a new completion ("Last done by Dad today"); undo from the toast */
  H.act("logChore", async (el, e) => {
    e && e.stopPropagation && e.stopPropagation();
    if (el && el.getBoundingClientRect) H._fxAt = el.getBoundingClientRect();
    const c = Store.get(el.dataset.id); if (!c) return;
    let who = (el && el.dataset && el.dataset.by) || (c.who !== "family" ? c.who : null);
    if (!who) { const me = H.me(); who = me !== "family" ? me : await H.pickMe(); if (!who) return; }
    if (c.kid || who === "levi") {
      const last = L.lastDone(c);
      if (last && U.sameDay(new Date(last.at), U.today())) {
        ui.toast(`You already did “${c.title}” today! ✓`);
        return;
      }
    }
    const rec = Store.put("done", { id: `done_${c.id}_x${Date.now()}`, chore: c.id, period: "x" + U.iso(U.today()), by: who, at: Date.now(), stars: c.stars || (c.kid ? 1 : 0) });
    if (c.kid || who === "levi") {
      if (!H.checkLeviMilestones()) {
        ui.kidFx({ emoji: c.emoji, stars: rec.stars });
        ui.toast(`${KID_CHEERS[Math.floor(Math.random() * KID_CHEERS.length)]} +${rec.stars} ⭐`, { undo: () => Store.del(rec.id) });
      }
    } else {
      ui.toast(`${(H.member(who) || {}).name || "Someone"} did “${c.title}”`, { undo: () => Store.del(rec.id) });
    }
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
  const row = (c, kind, today, dIso) => {
    const dAttr = dIso ? ` data-date="${dIso}"` : "";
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
      : `<button class="cbtn ${done ? "on" : ""}" data-act="toggleChore" data-id="${c.id}"${dAttr} aria-pressed="${!!done}" aria-label="${done ? "Undo" : "Mark done"}: ${U.esc(c.title)}" style="--c:${U.esc(color)}">${done ? "✓" : ""}</button>`;
    const right = shared && (!done || kind === "asneeded")
      ? `<div class="cwho">${adults.map((a) => `<button type="button" class="cwho-b" data-act="${kind === "asneeded" ? "logChore" : "toggleChore"}" data-id="${c.id}"${kind === "asneeded" ? "" : dAttr} data-by="${a.id}" style="--c:${U.esc(a.color)}" title="${U.esc(a.name)} did this">${ui.avatar(a, 24)}<span>${U.esc(a.name)}</span></button>`).join("")}</div>`
      : ui.avatar(byM || m, 34);
    const kidRow = (H.member(c.who) || {}).kid && ["weekly", "monthly", "asneeded"].includes(kind);
    const dayBtn = kidRow ? `<button type="button" class="cday-pick" data-act="choreDayPick" data-id="${c.id}" data-kind="${kind}" data-ref="${U.iso(today)}" aria-label="Pick the day ${U.esc(c.title)} was done">📅 ${done && kind !== "asneeded" ? U.esc(U.dayName(new Date(done.at))) : "Day"}</button>` : "";
    return `<div class="crow ${done ? "done" : ""} ${kidRow ? "has-day" : ""}" style="--c:${U.esc(color)}">
      ${btn}
      ${dayBtn}
      <button class="ctext" data-act="editChore" data-id="${c.id}"><span class="ct">${c.emoji ? c.emoji + " " : ""}${U.esc(c.title)}${c.type === "routine" ? ` <span class="ctag-rt">⏰ Routine</span>` : ""}${c.stars ? ` <span class="cstar">${c.stars}⭐</span>` : ""}</span><span class="cs">${sub}</span></button>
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
  const sameName = () => { const seen = {}; Store.all("chore", (c) => !c.paused).forEach((c) => { const k = [c.title.trim().toLowerCase(), c.who, c.type === "routine" ? c.when || "morning" : "", c.freq].join("|"); seen[k] = (seen[k] || 0) + 1; }); return Object.entries(seen).filter(([, n]) => n > 1).map(([k]) => k.split("|")[0]); };

  const WHEN = { morning: "🌅 Morning routine", anytime: "☀️ Daily routine", bedtime: "🌙 Bedtime routine" };
  H.view("chores", (arg) => {
    st.tab = arg === "today" ? "today" : arg === "history" ? "history" : "week";
    const today = U.today();
    const tabs = [["week", "✅ This week"], ["today", "☀️ Today"], ["history", "🕘 History"], ["levi", "⭐ Levi’s board"]];
    const head = `<div class="page-head ch-head"><div><div class="eyebrow">Teamwork makes the dream work</div><h1 class="display">Chores</h1></div>
        <div class="actions"><button class="btn primary" data-act="newChore">${I.plus} New chore</button></div></div>
      <div class="seg ch-tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" class="${st.tab === k ? "on" : ""}" aria-selected="${st.tab === k}" data-act="choreTab" data-t="${k}">${l}</button>`).join("")}</div>`;
    const dupes = sameName();
    const warn = dupes.length ? `<div class="gbanner warn"><span class="gb-i">🧹</span><div class="grow"><div class="gb-h">Some chores are listed twice</div><div class="small muted">${dupes.map((d) => `“${U.esc(d)}”`).join(", ")}. Tap one to edit or delete the extra.</div></div></div>` : "";
    if (st.tab === "history") return head + historyTab();
    if (st.tab === "today") return head + warn + todayList(today);
    return head + warn + weekGrid(today);
  });
  H.act("choreTab", (el) => { const t = el.dataset.t; if (t === "levi") { H.go("levi"); return; } H.go(t === "week" ? "chores" : "chores/" + t); });
  H.act("choreWeekNav", (el) => { const dir = +el.dataset.dir; st.monday = dir === 0 ? U.monday(U.today()) : U.addDays(st.monday, dir * 7); H.render(); });
  H.act("choreWho", (el) => { Store.local("choreWho", el.dataset.w); H.render(); });
  H.act("newChoreFreq", (el) => H.choreForm({ freq: el.dataset.f }));

  /* ---------- Today: today's list on the left, everything else stacked on the right (no ragged gaps) ---------- */
  const secCard = (kind, label, e, today) => {
    const list = listFor(kind, today), left = kind === "asneeded" ? list.length : list.filter((c) => !L.doneRec(c, today)).length;
    return ui.fold("chores_" + kind,
      `<span class="ce">${e}</span><h2 class="h2">${label}</h2>${kind === "asneeded" ? `<span class="chip">${list.length}</span>` : `<span class="chip ${left ? "" : "ok"}">${left ? `${left} to do` : "All done ✓"}</span>`}`,
      list.length ? `<div class="clist">${list.map((c) => row(c, kind, today)).join("")}</div>` : `<div class="cempty">${kind === "asneeded" ? "Things you do whenever they come up (laundry, air filters) go here." : "Nothing here."} <button class="link" data-act="newChoreFreq" data-f="${kind === "today" ? "daily" : kind}">Add one</button></div>`,
      { cls: "card csec", max: "min(62vh, 560px)" });
  };
  const todayList = (today) => `<div class="csecs">
      <div>${secCard("today", "Today", "☀️", today)}</div>
      <div class="csecs-r">${SEC.slice(1).map(([k, l, e]) => secCard(k, l, e, today)).join("")}</div>
    </div>`;

  /* ---------- This week: one checklist. Rows = chores, columns = days. Tap any past day to check it off (or undo). ---------- */
  const weekGrid = (today) => {
    const mon = st.monday, sun = U.addDays(mon, 6), days = Array.from({ length: 7 }, (_, i) => U.addDays(mon, i));
    const isThisWeek = U.sameDay(mon, U.monday(today));
    const people = H.members().filter((m) => !m.baby);
    const who = Store.local("choreWho") || "all";
    const all = Store.all("chore", (c) => !c.paused && (who === "all" || c.who === who));
    const daily = all.filter((c) => c.freq === "daily").sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || a.title.localeCompare(b.title));
    const groups = ["morning", "anytime", "bedtime"].map((w) => [WHEN[w], daily.filter((c) => c.type === "routine" && (c.when || "morning") === w)])
      .concat([["🧹 Every-day chores", daily.filter((c) => c.type !== "routine")]]).filter(([, l]) => l.length);
    const fmt = (d) => d.toLocaleDateString([], { month: "short", day: "numeric" });
    let exp = 0, got = 0;
    daily.forEach((c) => days.forEach((d) => { if (d <= today && L.isDueOn(c, d)) { exp++; if (L.doneRec(c, d)) got++; } }));
    const pct = exp ? Math.round((got / exp) * 100) : 0;
    const cell = (c, d) => {
      const tod = U.sameDay(d, today) ? " tod" : "";
      if (d > today) return `<td class="gc fut${tod}"><span class="gdot" aria-hidden="true"></span></td>`;
      const done = L.doneRec(c, d), due = L.isDueOn(c, d), byM = done ? H.member(done.by) : null, m = H.member(c.who);
      return `<td class="gc${tod}"><button class="gcell ${done ? "on" : ""} ${due ? "" : "off"}" style="--c:${U.esc((byM || m || {}).color || "#3E5E4A")}" data-act="toggleChore" data-id="${c.id}" data-date="${U.iso(d)}"${c.who !== "family" ? ` data-by="${c.who}"` : ""} aria-pressed="${!!done}" aria-label="${U.esc(c.title)}, ${U.fmtDate(d, { weekday: "long" })}: ${done ? "done, tap to undo" : "not done"}">${done ? "✓" : ""}</button></td>`;
    };
    const gRow = (c) => {
      const past = days.filter((d) => d <= today && L.isDueOn(c, d)), doneN = past.filter((d) => L.doneRec(c, d)).length, left = past.length - doneN, m = H.member(c.who);
      return `<tr>
        <th scope="row" class="gname"><button class="gname-b" data-act="editChore" data-id="${c.id}" aria-label="Edit ${U.esc(c.title)}">${who === "all" ? ui.avatar(m, 26) : ""}<span class="gn"><span class="gn-t">${c.emoji ? c.emoji + " " : ""}${U.esc(c.title)}</span><span class="gn-s">${doneN}/${past.length} days${c.stars ? ` · ${c.stars}⭐ each` : ""}</span></span></button></th>
        ${days.map((d) => cell(c, d)).join("")}
        <td class="gfill">${left ? `<button class="gfill-b" data-act="choreFillWeek" data-id="${c.id}" aria-label="Mark every day so far done: ${U.esc(c.title)}">✓ All</button>` : past.length ? `<span class="gfill-ok" role="img" aria-label="Every day done">🎉</span>` : ""}</td>
      </tr>`;
    };
    const weekly = all.filter((c) => c.freq === "weekly"), monthly = all.filter((c) => c.freq === "monthly"), asn = all.filter((c) => c.freq === "asneeded");
    const refDay = isThisWeek ? today : sun;
    const sub = (key, e, label, list, kind, d, dIso, chip) => ui.fold(key, `<span class="ce">${e}</span><h2 class="h3">${label}</h2><span class="chip ${chip ? "" : "ok"}">${chip || "✓"}</span>`, `<div class="clist">${list.map((c) => row(c, kind, d, dIso)).join("")}</div>`, { cls: "card csec", max: "min(50vh, 420px)" });
    const more = [
      weekly.length && sub("cw_weekly", "📅", "Once a week", weekly, "weekly", mon, U.iso(mon), weekly.filter((c) => !L.doneRec(c, mon)).length),
      monthly.length && sub("cw_monthly", "🗓️", "Once a month", monthly, "monthly", refDay, U.iso(refDay), monthly.filter((c) => !L.doneRec(c, refDay)).length),
      isThisWeek && asn.length && sub("cw_asneeded", "🔁", "As needed", asn, "asneeded", today, "", asn.length),
    ].filter(Boolean);
    const filters = [["all", "Everyone", null], ...people.map((m) => [m.id, m.name, m]), ["family", "Shared", null]];
    return `
      <div class="gbar">
        <div class="gnav">
          <button class="btn icon" data-act="choreWeekNav" data-dir="-1" aria-label="Previous week">‹</button>
          <div class="gnav-t"><b>${isThisWeek ? "This week" : fmt(mon) + " – " + fmt(sun)}</b><span class="small muted">${isThisWeek ? fmt(mon) + " – " + fmt(sun) : `<button class="link" data-act="choreWeekNav" data-dir="0">Back to this week</button>`}</span></div>
          <button class="btn icon" data-act="choreWeekNav" data-dir="1" aria-label="Next week" ${isThisWeek ? "disabled" : ""}>›</button>
        </div>
        <div class="gprog"><div class="ring" style="--p:${pct};--s:44px;--t:6px"><span class="num" style="font-size:11px">${pct}%</span></div><span class="small"><b>${got} of ${exp}</b> done so far</span></div>
      </div>
      <div class="gwho" role="tablist" aria-label="Whose chores">${filters.map(([k, l, m]) => `<button role="tab" class="gwho-b ${who === k ? "on" : ""}" aria-selected="${who === k}" data-act="choreWho" data-w="${k}">${m ? ui.avatar(m, 28) : `<span class="gwho-e">${k === "all" ? "👪" : "🏡"}</span>`}<span>${U.esc(l)}</span>${m && m.kid ? `<span class="gwho-star">⭐ ${L.stars(m.id).balance}</span>` : ""}</button>`).join("")}</div>
      <section class="card gcard">
        ${groups.length ? `<div class="gscroll" data-keep-scroll="gscroll"><table class="gtable">
          <thead><tr><th class="gname-h" scope="col">Chore</th>${days.map((d) => `<th scope="col" class="gday${U.sameDay(d, today) ? " tod" : ""}${d > today ? " fut" : ""}"><span>${U.dayName(d)}</span><b>${d.getDate()}</b></th>`).join("")}<th class="gfill-h" scope="col"><span class="sr">Fill the week</span></th></tr></thead>
          <tbody>${groups.map(([label, list]) => `<tr class="ggroup"><th colspan="9" scope="rowgroup">${label}</th></tr>${list.map(gRow).join("")}`).join("")}</tbody>
        </table></div>
        <div class="ghint small muted">Tap a box to check off that day · tap again to undo · <b>✓ All</b> fills every day so far · tap a name to edit</div>`
        : `<div class="empty"><div class="art">✨</div>No every-day chores ${who === "all" ? "yet" : "for " + U.esc((H.member(who) || { name: "Shared" }).name)}. <button class="link" data-act="newChoreFreq" data-f="daily">Add one</button></div>`}
      </section>
      ${more.length ? `<div class="gmore">${more.join("")}</div>` : ""}`;
  };
  /* "✓ All": check off every due day so far this week, with one Undo */
  /* Levi's weekly / monthly / as-needed chores: pick which day it was actually done */
  H.act("choreDayPick", (el) => {
    const c = Store.get(el.dataset.id); if (!c) return;
    const kind = el.dataset.kind, today = U.today(), ref = U.parse(el.dataset.ref || U.iso(today));
    let start;
    if (kind === "weekly") start = U.monday(ref);
    else if (kind === "monthly") start = new Date(Math.max(new Date(ref.getFullYear(), ref.getMonth(), 1), U.addDays(today, -13)));
    else start = U.addDays(today, -6);
    const end = kind === "asneeded" ? today : new Date(Math.min(today, kind === "weekly" ? U.addDays(start, 6) : new Date(ref.getFullYear(), ref.getMonth() + 1, 0)));
    const days = []; for (let d = new Date(end); d >= start; d = U.addDays(d, -1)) days.push(new Date(d));
    const cur = kind === "asneeded" ? null : L.doneRec(c, ref);
    const label = (d) => { const n = U.daysBetween(d, today); return n === 0 ? "Today" : n === 1 ? "Yesterday" : U.fmtDate(d, { weekday: "long" }); };
    const s = ui.sheet({
      title: `${c.emoji || "🧹"} ${U.esc(c.title)}`, eyebrow: kind === "asneeded" ? "Add a day it was done" : "Which day was it done?",
      body: `<div class="dpk">${days.map((d) => { const on = cur && U.sameDay(new Date(cur.at), d);
          return `<button type="button" class="dpk-b ${on ? "on" : ""}" data-d="${U.iso(d)}"><span class="dpk-l">${label(d)}</span><span class="dpk-s">${U.fmtDate(d, { month: "short", day: "numeric" })}</span>${on ? `<span class="dpk-c">✓</span>` : ""}</button>`; }).join("")}</div>
        ${kind === "asneeded" ? `<p class="small muted" style="margin:10px 2px 0">Each pick adds a completion on that day (and its stars).</p>` : ""}`,
      foot: `${cur ? `<button class="btn danger" data-clear>Not done</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button></div>`,
      onMount: (box) => {
        box.querySelectorAll("[data-d]").forEach((b) => (b.onclick = () => {
          const d = U.parse(b.dataset.d), at = stamp(c, d), stars = c.stars || (c.kid ? 1 : 0);
          if (kind === "asneeded") {
            const rec = Store.put("done", { id: `done_${c.id}_x${at}`, chore: c.id, period: "x" + U.iso(d), by: c.who, at, stars });
            ui.toast(`✓ ${c.title}: ${label(d).toLowerCase()}${stars ? ` · +${stars} ⭐` : ""}`, { undo: () => Store.del(rec.id) });
          } else if (cur) {
            const prev = cur.at; Store.patch(cur.id, { at });
            ui.toast(`Moved to ${label(d).toLowerCase()}`, { undo: () => Store.patch(cur.id, { at: prev }) });
          } else {
            const per = L.period(c, d), rec = Store.put("done", { id: `done_${c.id}_${per}`, chore: c.id, period: per, by: c.who, at, stars });
            ui.toast(`✓ ${c.title}: ${label(d).toLowerCase()}${stars ? ` · +${stars} ⭐` : ""}`, { undo: () => Store.del(rec.id) });
          }
          s.close();
        }));
        const clr = box.querySelector("[data-clear]");
        if (clr) clr.onclick = () => { const snap = Store.del(cur.id); s.close(); ui.toast(`Unchecked “${c.title}”`, { undo: () => Store.restore(snap) }); };
      },
    });
  });
  /* Levi's board: a weekly / monthly chore can only be done once per week / month */
  H.act("kidDoneFor", (el) => {
    const c = Store.get(el.dataset.id); if (!c) return;
    const next = c.freq === "weekly" ? U.fmtDate(U.addDays(U.monday(U.today()), 7), { weekday: "long" }) : "next month";
    ui.toast(`“${c.title}” is already done this ${c.freq === "weekly" ? "week" : "month"}! ✓ You can do it again ${c.freq === "weekly" ? "on " + next : next}.`);
  });
  /* From Levi's board: open the week checklist filtered to him */
  H.act("kidCatchUp", (el) => { Store.local("choreWho", el.dataset.w || "levi"); st.monday = U.monday(U.today()); H.go("chores"); });
  H.act("choreFillWeek", async (el) => {
    const c = Store.get(el.dataset.id); if (!c) return;
    const today = U.today(), days = Array.from({ length: 7 }, (_, i) => U.addDays(st.monday, i)).filter((d) => d <= today && L.isDueOn(c, d) && !L.doneRec(c, d));
    if (!days.length) return;
    let who = c.who !== "family" ? c.who : null;
    if (!who) { const me = H.me(); who = me !== "family" ? me : await H.pickMe(); if (!who) return; }
    H._fxAt = el.getBoundingClientRect();
    const ids = days.map((d) => Store.put("done", { id: `done_${c.id}_${L.period(c, d)}`, chore: c.id, period: L.period(c, d), by: who, at: stamp(c, d), stars: c.stars || (c.kid ? 1 : 0) }).id);
    const stars = days.reduce((n) => n + (c.stars || (c.kid ? 1 : 0)), 0);
    ui.toast(`✓ ${c.title}: ${U.plural(days.length, "day")} checked off${stars ? ` · +${stars} ⭐` : ""}`, { undo: () => ids.forEach((id) => Store.del(id)) });
    if (c.kid && !H.checkLeviMilestones()) ui.kidFx && ui.kidFx({ emoji: c.emoji, stars });
  });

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
    return `<div class="card"><div class="list scrollbox" data-keep-scroll="chore_history" style="--max:min(70vh, 640px)">${recs.map((r) => { const c = Store.get(r.chore) || Store.recs[r.chore] || { title: "Removed chore" }, d = new Date(r.at), day = U.relDay(d);
      const head = day !== lastDay ? `<div class="eyebrow" style="margin:14px 0 4px">${day}</div>` : ""; lastDay = day;
      return `${head}<div class="item">${ui.avatar(r.by, 36)}<div class="grow"><div class="title">${c.emoji || ""} ${U.esc(c.title)}</div><div class="small muted">${U.esc((H.member(r.by) || {}).name || "")} · ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}${r.stars ? ` · +${r.stars}⭐` : ""}</div></div><button class="btn sm ghost" data-act="undoDone" data-id="${r.id}">Undo</button></div>`; }).join("")}</div></div>`;
  };
  H.act("undoDone", (el) => ui.softDelete(el.dataset.id, "Completion removed"));

  /* ---------- Mom & Dad: Levi's Rewards + Extra Stars ---------- */
  const leviAdminCard = () => {
    ensureCookiesReward();
    const st2 = L.stars("levi");
    const rewards = Store.all("reward", (r) => r.who === "levi").sort((a, b) => a.cost - b.cost);
    const bonuses = Store.all("bonusstar", (x) => x.who === "levi").sort((a, b) => b.at - a.at).slice(0, 6);
    return `<section class="card" style="margin-top:20px">
      <div class="card-head">
        <div><div class="eyebrow">For Mom &amp; Dad</div><div class="h2">⭐ Levi’s Rewards &amp; Extra Stars</div></div>
        <div class="r"><span class="chip ok">⭐ ${st2.earned} earned</span><button class="btn sm" data-act="giveBonusStars">⭐ Give extra stars</button><button class="btn sm primary" data-act="newReward" data-who="levi">${I.plus} Add reward</button></div>
      </div>
      <div class="grid" style="grid-template-columns:1fr 1fr;align-items:start;gap:18px">
        <div>
          <div class="h3" style="margin:0 0 8px">🎁 Milestone Rewards</div>
          <div class="list">${rewards.length ? rewards.map((r) => {
            const hit = st2.earned >= r.cost;
            return `<div class="item tap" data-act="editReward" data-id="${r.id}">
              <span style="font-size:26px">${r.emoji || "🎁"}</span>
              <div class="grow"><div class="title">${U.esc(r.title)}</div><div class="small muted">${r.cost} ⭐ milestone</div></div>
              <span class="chip ${hit ? "ok" : ""}">${hit ? "Earned ✓" : `${r.cost - st2.earned} to go`}</span>
            </div>`;
          }).join("") : `<div class="empty" style="padding:14px">No rewards yet. Add one for Levi to work toward!</div>`}</div>
        </div>
        <div>
          <div class="h3" style="margin:0 0 8px">💛 Recent Extra Stars</div>
          <div class="list">${bonuses.length ? bonuses.map((b) => {
            const by = H.member(b.by);
            return `<div class="item">${ui.avatar(by, 34)}<div class="grow"><div class="title">+${b.stars} ⭐${b.note ? ` · ${U.esc(b.note)}` : ""}</div><div class="small muted">From ${U.esc((by && by.name) || "Mom/Dad")} · ${U.relDay(new Date(b.at))}</div></div><button class="btn sm ghost" data-act="undoBonusStar" data-id="${b.id}">Undo</button></div>`;
          }).join("") : `<div class="empty" style="padding:14px">Reward helpfulness or a great attitude with extra stars + a note why.</div>`}</div>
        </div>
      </div>
    </section>`;
  };

  H.act("giveBonusStars", () => {
    const me = H.me();
    const defBy = ["ben", "brittney"].includes(me) ? me : "ben";
    ui.sheet({
      title: "Give Levi extra stars ⭐", eyebrow: "With a note why",
      body: `<form id="bsf">
        <div class="field"><label>How many stars?</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">${[1, 2, 3, 5].map((n) => `<button type="button" class="btn sm ${n === 1 ? "primary" : ""}" data-pick-stars="${n}">+${n} ⭐</button>`).join("")}</div>
          <input class="input" type="number" name="stars" min="1" max="25" value="1" required>
        </div>
        <div class="field"><label>Why? (Levi will see this note)</label><input class="input" name="note" required maxlength="80" placeholder="Helped carry groceries, great attitude…"></div>
        <div class="field"><label>From</label><select class="input" name="by"><option value="ben" ${defBy === "ben" ? "selected" : ""}>Dad</option><option value="brittney" ${defBy === "brittney" ? "selected" : ""}>Mom</option></select></div>
      </form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Give stars ⭐</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#bsf");
        el.querySelectorAll("[data-pick-stars]").forEach((b) => (b.onclick = () => {
          f.stars.value = b.dataset.pickStars;
          el.querySelectorAll("[data-pick-stars]").forEach((x) => x.classList.remove("primary"));
          b.classList.add("primary");
        }));
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f), n = Math.max(1, Math.min(25, +d.stars || 1));
          const now = Date.now();
          Store.put("bonusstar", { who: "levi", stars: n, note: (d.note || "").trim(), by: d.by || defBy, date: U.iso(U.today()), at: now });
          s.close();
          if (!H.checkLeviMilestones()) {
            ui.confetti && ui.confetti(45);
            ui.toast(`Gave Levi +${n} ⭐! 💛`);
          }
        };
      },
    });
  });
  H.act("undoBonusStar", (el) => ui.softDelete(el.dataset.id, "Extra stars removed"));

  H.act("deductStars", () => {
    const me = H.me();
    const defBy = ["ben", "brittney"].includes(me) ? me : "ben";
    ui.sheet({
      title: "Take away stars ⚠️", eyebrow: "Shows as a debit in Levi’s Star Bank",
      body: `<form id="dsf">
        <div class="field"><label>How many stars?</label>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">${[1, 2, 3, 5].map((n) => `<button type="button" class="btn sm ${n === 1 ? "primary" : ""}" data-pick-ded="${n}">−${n} ⭐</button>`).join("")}</div>
          <input class="input" type="number" name="stars" min="1" max="50" value="1" required>
        </div>
        <div class="field"><label>Reason (Levi will see this in his Star Bank)</label><input class="input" name="note" required maxlength="80" placeholder="Not listening, unkind words…"></div>
        <div class="field"><label>From</label><select class="input" name="by"><option value="ben" ${defBy === "ben" ? "selected" : ""}>Dad</option><option value="brittney" ${defBy === "brittney" ? "selected" : ""}>Mom</option></select></div>
      </form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn danger" data-save>Take away stars</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#dsf");
        el.querySelectorAll("[data-pick-ded]").forEach((b) => (b.onclick = () => {
          f.stars.value = b.dataset.pickDed;
          el.querySelectorAll("[data-pick-ded]").forEach((x) => x.classList.remove("primary"));
          b.classList.add("primary");
        }));
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f), n = Math.max(1, Math.min(50, +d.stars || 1));
          Store.put("redeem", { who: "levi", title: (d.note || "").trim(), cost: n, by: d.by || defBy, type: "deduct", emoji: "⚠️", at: Date.now() });
          s.close();
          ui.toast(`Took ${n} ⭐ from Levi’s Star Bank`);
        };
      },
    });
  });
  const openStore = () => {
    const bal = L.stars("levi").balance;
    const rewards = Store.all("reward", (r) => r.who === "levi").sort((a, b) => a.cost - b.cost);
    const s = ui.sheet({
      title: "🏪 Levi’s Star Store", eyebrow: `Available Balance: ⭐ ${bal}`, wide: true,
      body: `<div class="store-bal-bar"><span>💳 Star Checking</span><b>⭐ ${bal} ready to spend</b></div>
        <div class="store-grid">${rewards.length ? rewards.map((r) => {
          const canBuy = bal >= r.cost, pct = Math.min(100, Math.round((bal / r.cost) * 100));
          return `<div class="store-item ${canBuy ? "ready" : ""}">
            <div class="si-top"><span class="si-e">${r.emoji || "🎁"}</span><span class="si-price">${r.cost} ⭐</span></div>
            <div class="si-t">${U.esc(r.title)}</div>
            <div class="bar" style="height:8px;margin:8px 0"><i style="width:${pct}%;background:${canBuy ? "linear-gradient(90deg,#4F8A5B,#7BB686)" : "linear-gradient(90deg,#F2C14E,#E58E3A)"}"></i></div>
            ${canBuy ? `<div class="si-ready">✓ You can get this!</div><button type="button" class="lv-btn store-buy" data-buy="${r.id}">Buy Now · ${r.cost} ⭐</button>`
              : `<div class="si-need">Save ${r.cost - bal} more ⭐</div>`}
          </div>`;
        }).join("") : `<div class="empty" style="grid-column:1/-1;padding:20px">Mom and Dad are stocking the store soon!</div>`}</div>
`,
      foot: `<div class="r"><button class="btn" data-close>Close</button></div>`,
      onMount: (el) => {
        el.querySelectorAll("[data-buy]").forEach((b) => (b.onclick = async () => {
          const r = Store.get(b.dataset.buy), curBal = L.stars("levi").balance;
          if (!r || curBal < r.cost) return;
          if (!(await ui.confirm(`Buy “${r.title}” for ${r.cost} ⭐?`, { ok: "Yes, buy it!", danger: false, detail: `You’ll have ${curBal - r.cost} ⭐ left. Ask Mom or Dad first!` }))) return;
          Store.put("redeem", { who: "levi", reward: r.id, title: r.title, emoji: r.emoji || "🎁", cost: r.cost, type: "reward", at: Date.now() });
          s.close();
          ui.confetti && ui.confetti(65);
          ui.celebrate(`${r.title}!`, r.emoji || "🎁", `Bought for ${r.cost} ⭐ · ${curBal - r.cost} ⭐ left!`);
        }));
      },
    });
  };
  H.act("openStore", openStore);

  const bankFilter = { dir: "all" };
  H.act("bankFilter", (el) => { bankFilter.dir = el.dataset.f; H.render(); });

  /* ---------- Levi’s board ---------- */
  H.kidBoard = (kidId = "levi") => {
    const kid = H.member(kidId); if (!kid) return "";
    H.checkLeviMilestones({ quiet: true });
    const today = U.today();
    const allMine = L.choresFor(kidId);
    const routinesAll = allMine.filter((c) => c.type === "routine" && (c.freq !== "daily" || L.isDueOn(c, today)));
    const choreOnly = allMine.filter((c) => c.type !== "routine");
    const daily = choreOnly.filter((c) => c.freq === "daily" && L.isDueOn(c, today));
    const weekly = choreOnly.filter((c) => c.freq === "weekly");
    const extra = choreOnly.filter((c) => c.freq === "monthly" || c.freq === "asneeded");
    const combined = [...daily, ...weekly, ...extra].sort((a, b) => (b.required ? 1 : 0) - (a.required ? 1 : 0));
    const isDoneNow = (c) => { if (c.freq === "asneeded") { const l = L.lastDone(c); return !!(l && U.sameDay(new Date(l.at), today)); } return !!L.doneRec(c, today); };
    const reqList = combined.filter((c) => c.required), reqDone = reqList.filter(isDoneNow).length;
    const dd = daily.filter((c) => L.doneRec(c, today)).length;
    const freqLabel = (c) => c.freq === "daily" ? "Today" : c.freq === "weekly" ? "This Week" : c.freq === "monthly" ? "Monthly" : "Anytime";
    const st2 = L.stars(kidId), rewards = Store.all("reward", (r) => r.who === kidId).sort((a, b) => a.cost - b.cost);
    const nextR = rewards.find((r) => st2.balance < r.cost);
    const readyCount = rewards.filter((r) => st2.balance >= r.cost).length;
    const badges = L.kidBadges ? L.kidBadges(kidId) : [];
    const cut = Date.now() - 7 * 864e5;
    const recentBonus = Store.all("bonusstar", (x) => x.who === kidId && x.at >= cut).sort((a, b) => b.at - a.at).slice(0, 3);
    /* Star Bank Ledger: credits (chores + bonus stars) & debits (rewards + custom spends + parent deductions) */
    const ledger = [
      ...Store.all("done", (x) => x.by === kidId && (x.stars || 0) > 0).map((x) => {
        const c = Store.get(x.chore) || Store.recs[x.chore] || {};
        const pm = String(x.period || "").match(/^x?(\d{4}-\d{2}-\d{2})$/);
        const dt = pm ? U.parse(pm[1]).getTime() : x.at;
        return { at: dt, sortAt: x.at, amt: x.stars, dir: "credit", emo: c.emoji || "⭐", title: c.title || "Chore" };
      }),
      ...Store.all("bonusstar", (x) => x.who === kidId && (x.stars || 0) > 0).map((x) => { const by = H.member(x.by); return { at: x.at, sortAt: x.at, amt: x.stars, dir: "credit", emo: "💛", title: `Bonus from ${(by && by.name) || "Mom & Dad"}${x.note ? `: ${x.note}` : ""}` }; }),
      ...Store.all("redeem", (x) => x.who === kidId && (x.cost || 0) > 0).map((x) => {
        const by = x.by ? H.member(x.by) : null;
        const t = x.type === "deduct" ? `Deduction${by ? ` (${by.name})` : ""}: ${x.title}` : x.title;
        return { at: x.at, sortAt: x.at, amt: x.cost, dir: "debit", emo: x.emoji || (x.type === "deduct" ? "⚠️" : "🛍️"), title: t || "Spent stars" };
      }),
    ].sort((a, b) => a.at - b.at || a.sortAt - b.sortAt);
    let run = 0; ledger.forEach((tx) => { run += tx.dir === "credit" ? tx.amt : -tx.amt; tx.bal = run; });
    ledger.reverse();   // newest first, every transaction (the table scrolls)
    const recon = run === st2.balance;
    const side = L.sideNow();
    const card = (c) => {
      const asN = c.freq === "asneeded";
      const last = asN ? L.lastDone(c) : null;
      const done = asN ? (last && U.sameDay(new Date(last.at), today)) : L.doneRec(c, today);
      const nStars = c.stars || 1;
      const locked = done && (c.freq === "weekly" || c.freq === "monthly");
      const per = c.freq === "weekly" ? "week" : "month";
      const lastAny = c.freq !== "daily" ? L.lastDone(c) : null;
      const lastTxt = lastAny && !locked ? `<span class="klast">Last done: ${U.esc(U.relDay(new Date(lastAny.at)))}</span>` : c.freq !== "daily" && !lastAny ? `<span class="klast">Not done yet</span>` : "";
      return `<button class="kcard ${done ? "done" : ""} ${locked ? "locked" : ""} ${c.required ? "req" : ""}" data-act="${locked ? "kidDoneFor" : "toggleChore"}" data-id="${c.id}" aria-pressed="${!!done}" ${locked ? `aria-label="${U.esc(c.title)}: done for this ${per}"` : ""}>
        <span class="kfreq f-${c.freq} ${c.required ? "f-req" : ""}">${c.required ? "Must-do" : "Extra"} · ${freqLabel(c)}</span>
        <span class="ke">${c.emoji || "⭐"}</span>
        <span class="kt">${U.esc(c.title)}</span>
        ${lastTxt}
        ${locked ? `<span class="kdone-for">✓ Done this ${per} · ${U.esc(U.dayName(new Date(done.at)))}</span>` : `<div class="kfoot"><span class="kbox">${done ? "✓" : ""}</span><span class="kstar">${nStars}⭐</span></div>`}
      </button>`;
    };
    const routineSec = () => {
      if (!routinesAll.length) return "";
      const isD = (c) => (c.freq === "asneeded" ? (() => { const l = L.lastDone(c); return !!(l && U.sameDay(new Date(l.at), today)); })() : !!L.doneRec(c, today));
      const groups = [["morning", "🌅", "Morning"], ["anytime", "☀️", "Anytime"], ["bedtime", "🌙", "Bedtime"]]
        .map(([k, e, l]) => ({ k, e, l, items: routinesAll.filter((c) => (c.when || "morning") === k) })).filter((g) => g.items.length);
      const rDone = routinesAll.filter(isD).length;
      const pill = (c) => {
        const done = isD(c);
        return `<button type="button" class="rt-item ${done ? "done" : ""}" data-act="toggleChore" data-id="${c.id}" aria-pressed="${done}">
          <span class="rt-check">${done ? "✓" : ""}</span><span class="rt-e">${c.emoji || "✨"}</span><span class="rt-t">${U.esc(c.title)}</span>${c.stars ? `<span class="rt-s">${c.stars}⭐</span>` : ""}</button>`;
      };
      return ui.fold("kid_routines", `<div class="rt-head"><div><div class="rt-h">⏰ My Daily Routines</div><div class="rt-sub">Taking care of me</div></div>
          <div class="rt-count"><b>${rDone}</b>/${routinesAll.length}</div></div>`, `
        <div class="rt-groups">${groups.map((g) => {
          const gd = g.items.filter(isD).length, all = gd === g.items.length;
          return `<div class="rt-g rt-${g.k} ${all ? "all" : ""}">
            <div class="rt-gh"><span>${g.e} ${g.l}</span><span class="rt-gn">${all ? "All done! 🎉" : `${gd}/${g.items.length}`}</span></div>
            <div class="rt-list">${g.items.map(pill).join("")}</div></div>`;
        }).join("")}</div>`, { cls: "rt-wrap" });
    };
    return `<div class="kid">
      <div class="kid-head">${ui.avatar(kid, 84)}<div><div class="hey">Hi ${U.esc(kid.name)}! 👋</div><div style="font:600 17px var(--round);color:#7A5A22">${side === "dad" ? "You’re at Dad’s this week. Your stars are waiting here for you! 💛" : dd === daily.length && daily.length ? "You did everything today. Amazing! 🏆" : "Let’s earn some stars today!"}</div></div>
        <div class="kid-stars">⭐ <span class="num">${st2.balance}</span></div></div>
      <button type="button" class="kid-catchup" data-act="kidCatchUp" data-w="${kidId}">🗓️ Grown-ups: catch up past days <span aria-hidden="true">›</span></button>
      ${recentBonus.length ? `<div class="kid-bonus">${recentBonus.map((b) => { const by = H.member(b.by); return `<div class="kid-bonus-row"><span>💛</span><span><b>+${b.stars} bonus ${b.stars === 1 ? "star" : "stars"}</b> from ${U.esc((by && by.name) || "Mom & Dad")}${b.note ? ` — “${U.esc(b.note)}”` : ""}</span></div>`; }).join("")}</div>` : ""}
      ${routineSec()}
      ${ui.fold("kid_chores", `<div class="ch-title">🧹 My Chores <span>Helping our family</span></div><span class="chip kc-count">${combined.filter(isDoneNow).length}/${combined.length}</span>`, `
      ${reqList.length
        ? `<div class="kid-prog"><span style="font:800 18px var(--round);color:#7A5A22">✅ Must-do</span><div class="bar"><i style="width:${(reqDone / reqList.length) * 100}%"></i></div><span style="font:800 18px var(--round);color:#7A5A22" class="num">${reqDone}/${reqList.length}</span></div>
           <div class="small" style="font:700 14px var(--round);color:#7A5A22;margin:-10px 0 14px">${reqDone === reqList.length ? "Must-do chores done! Every extra chore earns bonus stars ⭐" : "Do your must-do chores first, then extras earn bonus stars ⭐"}</div>`
        : `<div class="kid-prog"><span style="font:800 18px var(--round);color:#7A5A22">Today’s Chores</span><div class="bar"><i style="width:${daily.length ? (dd / daily.length) * 100 : 0}%"></i></div><span style="font:800 18px var(--round);color:#7A5A22" class="num">${dd}/${daily.length}</span></div>`}
      <div class="kid-grid">${combined.map(card).join("") || `<div class="empty">No chores today. Go play! 🎈</div>`}</div>`, { cls: "kc-wrap", max: "min(70vh, 640px)" })}
      <div class="bank-card">
        <div class="bank-top">
          <div class="bank-debit-card">
            <div class="bdc-row"><span>🏦 STAR BANK</span><span>•••• 2026</span></div>
            <div class="bdc-chip" aria-hidden="true"></div>
            <div class="bdc-lbl">Available Balance</div>
            <div class="bdc-bal">⭐ ${st2.balance}</div>
            <div class="bdc-foot"><span>LEVI’S STAR CHECKING</span><span>DEBIT</span></div>
          </div>
          <div class="bank-right">
            <div class="bank-summary">
              <div class="bank-stat"><span>Deposits (+)</span><b style="color:#2E7D4A">+${st2.earned} ⭐</b></div>
              <div class="bank-stat"><span>Withdrawals (−)</span><b style="color:#C24B38">−${st2.spent} ⭐</b></div>
            </div>
            <button type="button" class="lv-btn" style="width:100%;min-height:48px;font-size:16px" data-act="openStore">🏪 Open Star Store ${readyCount ? `(${readyCount} ready!)` : ""}</button>
          </div>
        </div>
      </div>
      <div class="kid-two" style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:20px">
        <div>
          <div class="store-preview-card" data-act="openStore" role="button" tabindex="0">
            <div style="display:flex;align-items:center;gap:12px">
              <span style="font-size:40px">🏪</span>
              <div class="grow">
                <div style="font:800 20px var(--round);color:#5A3E12">Star Store</div>
                <div style="font:700 14px var(--round);color:#7A5A22">${readyCount ? `🎉 <b>${readyCount}</b> ${readyCount === 1 ? "reward" : "rewards"} ready to buy!` : nextR ? `Save <b>${nextR.cost - st2.balance}</b> more ⭐ for ${nextR.emoji || "🎁"} ${U.esc(nextR.title)}` : `${rewards.length} rewards in the store`}</div>
              </div>
              <span class="lv-btn" style="min-height:40px;font-size:14px;padding:0 14px;display:inline-flex;align-items:center">Shop →</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin:16px 0 8px">
            <div style="font:800 18px var(--round);color:#5A3E12">📒 Account Activity</div>
            <div class="bank-filters">${[["all", "All"], ["credit", "+ Deposits"], ["debit", "− Withdrawals"]].map(([k, l]) => `<button type="button" class="bf-btn ${bankFilter.dir === k ? "on" : ""}" data-act="bankFilter" data-f="${k}">${l}</button>`).join("")}</div>
          </div>
          ${(() => {
            const rows = bankFilter.dir === "all" ? ledger : ledger.filter((tx) => tx.dir === bankFilter.dir);
            return rows.length ? `<div class="bank-tbl-wrap"><table class="bank-tbl">
              <thead><tr><th>Date</th><th>Description</th><th>Type</th><th class="num">Amount</th><th class="num">Balance</th></tr></thead>
              <tbody>${rows.map((tx) => `<tr class="${tx.dir}">
                <td class="bt-d">${U.relDay(new Date(tx.at))}</td>
                <td><span class="bt-e">${tx.emo}</span>${U.esc(tx.title)}</td>
                <td><span class="bt-type ${tx.dir}">${tx.dir === "credit" ? "Deposit" : "Debit"}</span></td>
                <td class="bt-a">${tx.dir === "credit" ? "+" : "−"}${tx.amt} ⭐</td>
                <td class="bt-b">${tx.bal} ⭐</td>
              </tr>`).join("")}</tbody>
            </table></div>
            <div class="bank-recon ${recon ? "ok" : "bad"}">${recon
              ? `✓ Balanced: <b>+${st2.earned}</b> deposits − <b>${st2.spent}</b> withdrawals = <b>⭐ ${st2.balance}</b>`
              : `⚠️ Doesn’t add up: activity totals ⭐ ${run}, balance shows ⭐ ${st2.balance}. Tell Dad.`}</div>` : `<div class="reward kid-empty">No ${bankFilter.dir === "credit" ? "deposits" : bankFilter.dir === "debit" ? "withdrawals" : "transactions"} yet!</div>`;
          })()}
        </div>
        <div><div style="font:800 22px var(--round);color:#5A3E12;margin-bottom:12px">🏅 My Badges</div>
          <div class="kid-badges">${badges.map((b) => `<button type="button" class="kid-badge ${b.unlocked ? "on" : ""}" ${b.unlocked ? `data-act="kidBadgeTap" data-title="${U.esc(b.title)}" data-emoji="${b.emoji}" data-desc="${U.esc(b.desc)}"` : "disabled"}>
            <span class="kb-e">${b.unlocked ? b.emoji : "🔒"}</span>
            <span class="kb-t">${U.esc(b.title)}</span>
            <span class="kb-s">${U.esc(b.progress)}</span>
          </button>`).join("")}</div>
        </div>
      </div></div>`;
  };
  H.act("kidCelebrate", (el) => { ui.confetti && ui.confetti(50); ui.celebrate(`${el.dataset.title}!`, el.dataset.emoji || "🎁", `You earned this at ${el.dataset.cost} ⭐!`); });
  H.act("kidBadgeTap", (el) => { ui.confetti && ui.confetti(40); ui.toast(`${el.dataset.emoji} ${el.dataset.title} — ${el.dataset.desc}`); });
  H.act("redeem", async (el) => {
    const r = Store.get(el.dataset.id), bal = L.stars(r.who).balance;
    if (bal < r.cost) return;
    if (!(await ui.confirm(`Buy “${r.title}” for ${r.cost} ⭐?`, { ok: "Yes, buy it!", danger: false, detail: `You’ll have ${bal - r.cost} ⭐ left. Ask Mom or Dad first!` }))) return;
    Store.put("redeem", { who: r.who, reward: r.id, title: r.title, emoji: r.emoji || "🎁", cost: r.cost, type: "reward", at: Date.now() });
    ui.confetti && ui.confetti(60);
    ui.celebrate(`${r.title}!`, r.emoji || "🎁", `Bought for ${r.cost} ⭐! Enjoy!`);
  });
  H.act("newReward", (el) => rewardForm({ who: el.dataset.who || "levi" }));
  H.act("editReward", (el) => rewardForm(Store.get(el.dataset.id)));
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
        <div class="field"><span class="lbl">Type <span class="faint">(routines are self-care like brushing teeth; they show in their own section)</span></span>${ui.textPicker("type", c.type === "routine" ? "routine" : "chore", [["chore", "🧹 Chore"], ["routine", "🌅 Daily routine"]])}</div>
        <div class="field rwhen" ${c.type === "routine" ? "" : "hidden"}><span class="lbl">When</span>${ui.textPicker("when", c.when || "morning", [["morning", "🌅 Morning"], ["bedtime", "🌙 Bedtime"], ["anytime", "☀️ Anytime"]])}</div>
        <div class="field"><span class="lbl">Icon</span>${ui.emojiPicker("emoji", c.emoji || "🧹", EMO)}</div>
        <div class="field"><span class="lbl">Who</span>${ui.whoPicker("who", c.who || "family")}</div>
        <div class="field"><span class="lbl">How often</span>${ui.textPicker("freq", c.freq || "daily", Object.entries(L.FREQ))}</div>
        <div class="field days" ${["daily", "weekly"].includes(c.freq || "daily") ? "" : "hidden"}><span class="lbl">On these days <span class="faint">(leave empty: daily = every day · weekly = any day that week)</span></span>
          <div class="pick text" data-pick="days" data-multi="1"><input type="hidden" name="days" value="${(c.days || []).join(",")}">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => `<button type="button" class="${(c.days || []).includes(i) ? "on" : ""}" data-v="${i}">${d}</button>`).join("")}</div></div>
        <div class="field cad" ${c.freq === "asneeded" ? "" : "hidden"}><span class="lbl">About how often? <span class="faint">(shows a gentle “due” nudge, never a deadline)</span></span>${ui.textPicker("every", c.every ? String(c.every) : "", [["", "Whenever"], ["2", "Every few days"], ["7", "Weekly"], ["14", "Every 2 weeks"], ["30", "Monthly"], ["90", "Every 3 months"]])}</div>
        <div class="field dom" ${c.freq === "monthly" ? "" : "hidden"}><label>Day of the month</label><input class="input" type="number" name="dom" min="1" max="31" value="${c.dom || 1}"></div>
        <div class="row2"><div class="field"><label>Stars earned (kids)</label><input class="input" type="number" name="stars" min="0" max="10" value="${c.stars ?? 0}"></div>
          <div class="field"><label style="display:flex;align-items:center;gap:10px;margin-top:30px"><input type="checkbox" class="check" name="kid" ${c.kid ? "checked" : ""}> Show on kid board</label>
            <label style="display:flex;align-items:center;gap:10px;margin-top:10px"><input type="checkbox" class="check" name="required" ${c.required ? "checked" : ""}> Required (must-do)</label></div></div>
        <div class="field"><label>Notes</label><textarea class="input" name="notes" placeholder="Tips, where supplies are…">${U.esc(c.notes || "")}</textarea></div>
        ${!isNew ? `<div class="field"><label style="display:flex;align-items:center;gap:10px"><input type="checkbox" class="check" name="paused" ${c.paused ? "checked" : ""}> Pause this chore</label></div>` : ""}
      </form>`,
      foot: `${!isNew ? `<button class="btn danger" data-del>${I.trash} Delete</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${isNew ? "Add chore" : "Save"}</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#cf");
        f.addEventListener("change", (e) => { if (e.target.name === "type") { el.querySelector(".rwhen").hidden = e.target.value !== "routine"; if (e.target.value === "routine" && !f.title.value) f.title.placeholder = "Brush teeth"; } if (e.target.name === "freq") { el.querySelector(".days").hidden = !["daily", "weekly"].includes(e.target.value); el.querySelector(".dom").hidden = e.target.value !== "monthly"; el.querySelector(".cad").hidden = e.target.value !== "asneeded"; } if (e.target.name === "who" && e.target.value && (H.member(e.target.value) || {}).kid) { f.kid.checked = true; if (!+f.stars.value) f.stars.value = 1; } });
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          Store.put("chore", Object.assign({}, c, { title: d.title, emoji: d.emoji, who: d.who || "family", freq: d.freq, days: d.days ? d.days.split(",").map(Number) : [], dom: +d.dom || 1, every: d.freq === "asneeded" ? (+d.every || 0) : 0, stars: +d.stars || 0, kid: !!f.kid.checked, required: !!f.required.checked, type: d.type === "routine" ? "routine" : "chore", when: d.type === "routine" ? (d.when || "morning") : undefined, notes: d.notes, paused: f.paused ? f.paused.checked : false, demo: false, order: c.order ?? Store.all("chore").length }));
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
