/* ==========================================================================
   CALENDAR — Week · Month · Year · Levi’s annual calendar
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;

  const st = (H.calState = { mode: "month", cursor: U.today(), hidden: new Set(Store.local("calHidden") || []), showLevi: true });
  const visible = (e) => { const w = e.who && e.who.length ? e.who : ["family"]; return w.some((x) => !st.hidden.has(x)); };
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  H.view("calendar", (arg) => {
    if (["week", "month", "year", "levi"].includes(arg)) st.mode = arg;
    const c = st.cursor;
    const title = st.mode === "week" ? weekTitle(c) : st.mode === "month" ? U.fmtDate(c, { month: "long", year: "numeric" }) : st.mode === "year" ? String(c.getFullYear()) : `Levi’s ${c.getFullYear()}`;
    const body = st.mode === "week" ? week(c) : st.mode === "month" ? month(c) : st.mode === "year" ? year(c.getFullYear()) : leviAnnual(c.getFullYear());
    return `
      <div class="page-head"><div><div class="eyebrow">Family Calendar</div><h1 class="display">Where we’re headed</h1></div>
        <div class="actions"><button class="btn primary" data-act="newEvent">${I.plus} New event</button></div></div>
      <div class="cal-bar">
        <div class="seg" role="tablist">${[["week", "Week"], ["month", "Month"], ["year", "Year"], ["levi", "Levi’s year"]].map(([k, l]) => `<button role="tab" class="${st.mode === k ? "on" : ""}" data-act="calMode" data-mode="${k}">${l}</button>`).join("")}</div>
        <div class="nav"><button class="btn icon sm" data-act="calNav" data-d="-1" aria-label="Previous">${I.left}</button>
          <div class="ttl" style="text-align:center">${title}</div>
          <button class="btn icon sm" data-act="calNav" data-d="1" aria-label="Next">${I.right}</button>
          <button class="btn sm" data-act="calToday">Today</button></div>
      </div>
      ${!L.plan() ? (() => {
        const S = H.Sync || {}, live = S.status === "live", signedIn = !!S.user;
        const sub = !signedIn ? "Sign in under Settings → Sync &amp; sign-in and it downloads automatically."
          : live ? "This device is synced, but the family database doesn’t have it yet. On Ben’s Mac, run <b>Share Levi’s Calendar</b>, then tap Check again."
          : "Connecting to the family database…";
        return `<div class="gbanner warn"><span class="gb-i">🏡</span><div class="grow"><div class="gb-h">Levi’s co-parenting schedule isn’t on this device yet</div><div class="small muted">${sub}</div></div>${signedIn ? `<div class="gb-b"><button class="btn sm" data-act="calRecheck">${I.sync} Check again</button></div>` : `<div class="gb-b"><a class="btn sm" href="#settings">Sign in</a></div>`}</div>`;
      })() : ""}
      ${st.mode !== "levi" ? `<div class="filters">${[H.member("family"), ...H.members()].map((m) => `<button class="${st.hidden.has(m.id) ? "off" : ""}" data-act="calFilter" data-id="${m.id}" aria-pressed="${!st.hidden.has(m.id)}">${ui.avatar(m, 28)}${U.esc(m.id === "family" ? "Everyone" : m.name)}</button>`).join("")}
        ${H.Ext && (H.Ext.events.length || H.Ext.status === "error") ? `<button class="${Store.local("hideBB") ? "off" : ""}" data-act="calBB" aria-pressed="${!Store.local("hideBB")}" title="${H.Ext.warn() ? "B&amp;B calendar: " + U.esc(H.Ext.error) : "Shared B&amp;B Google Calendar"}"><span class="av" style="--c:#2E7D7A;--s:28px">📅</span>B&amp;B${H.Ext.warn() ? " ⚠️" : ""}</button>` : ""}
        ${L.plan() ? `<button data-act="calLevi" aria-label="Levi’s weeks are always shown"><span class="av" style="--c:var(--levi);--s:28px">🏡</span>Levi’s weeks 🔒</button>` : ""}</div>` : ""}
      ${body}`;
  });
  H.views.calendar.after = (root) => {
    const b = root.querySelector(".week .body");
    if (b) { const now = new Date(); b.scrollTop = Math.max(0, (Math.min(now.getHours(), 17) - 1.5) * 56); }
  };

  H.act("calMode", (el) => { st.mode = el.dataset.mode; H.go("calendar/" + st.mode); });
  H.act("calToday", () => { st.cursor = U.today(); H.render(); });
  H.act("calNav", (el) => {
    const d = +el.dataset.d, c = st.cursor;
    st.cursor = st.mode === "week" ? U.addDays(c, 7 * d) : st.mode === "month" ? U.addMonths(c, d) : new Date(c.getFullYear() + d, c.getMonth(), 1);
    H.render();
  });
  H.act("calFilter", (el) => { const id = el.dataset.id; st.hidden.has(id) ? st.hidden.delete(id) : st.hidden.add(id); Store.local("calHidden", [...st.hidden]); H.render(); });
  H.act("calLevi", () => { ui.toast("Levi’s weeks always stay on the calendar"); });
  H.act("calBB", () => { Store.local("hideBB", !Store.local("hideBB")); H.render(); });
  H.act("calRecheck", async (el) => {
    el.disabled = true;
    try { await H.Sync.start(); } catch (e) {}
    H.render();
    H.ui.toast(L.plan() ? "Levi’s calendar is here 🏡" : "Not in the family database yet. Run Share Levi’s Calendar on Ben’s Mac.");
  });
  H.act("gotoMonth", (el) => { st.cursor = new Date(+el.dataset.y, +el.dataset.m, 1); st.mode = "month"; H.go("calendar/month"); });

  const weekTitle = (c) => { const s = U.startOfWeek(c, 0), e = U.addDays(s, 6); return s.getMonth() === e.getMonth() ? `${U.monthName(s)} ${s.getDate()}–${e.getDate()}` : `${U.monthName(s, "short")} ${s.getDate()} – ${U.monthName(e, "short")} ${e.getDate()}`; };
  const leviColor = (side) => (side === "home" ? "var(--brittney)" : "var(--ben)");
  const leviTag = (lv) => {
    if (!lv || !st.showLevi) return "";
    if (lv.handoffs.length) return `<span class="chip" style="font-size:11px;padding:3px 8px">⇄ ${L.sideLabel(lv.handoffs[lv.handoffs.length - 1].to)} ${U.fmtTime(lv.handoffs[lv.handoffs.length - 1].at)}</span>`;
    return `<span class="chip pchip" style="--c:${lv.start === "home" ? "#C07A68" : "#4E7A93"};font-size:11px;padding:3px 8px">${L.sideEmoji(lv.start)} ${L.sideLabel(lv.start)}</span>`;
  };

  /* ---------- Month ---------- */
  const month = (c) => {
    const first = new Date(c.getFullYear(), c.getMonth(), 1), start = U.startOfWeek(first, 0);
    const end = U.addDays(start, 41), today = U.today();
    const evs = L.eventsIn(U.iso(start), U.iso(end), { runs: false }).filter(visible);
    const hol = [start.getFullYear(), end.getFullYear()].flatMap((y) => L.holidays(y).concat(L.peopleDates(y)));
    let cells = DOW.map((d) => `<div class="dow">${d}</div>`).join("");
    for (let i = 0; i < 42; i++) {
      const d = U.addDays(start, i), iso = U.iso(d);
      if (i === 35 && d.getMonth() !== c.getMonth()) break;
      const dayEv = evs.filter((e) => iso >= e.occ && iso <= e.occEnd);
      const dayHol = hol.filter((h) => h.date === iso);
      const lv = st.showLevi ? L.levi(d) : null;
      const sn = L.schoolNote(iso);
      const items = [
        ...dayHol.map((h) => `<div class="ev-pill" style="--c:${h.type === "birthday" ? "#A98BB8" : h.type === "anniversary" ? "#C07A68" : "#B9785A"}">${h.emoji} ${U.esc(h.name)}</div>`),
        ...(lv ? lv.labels.filter((x) => !dayHol.some((h) => x.name.startsWith(h.name))).slice(0, 1).map((x) => `<div class="ev-pill" style="--c:#C18A2E">${x.emoji} ${U.esc(x.name)}</div>`) : []),
        ...(sn && sn.kind === "none" && !(lv && lv.labels.length) ? [`<div class="ev-pill" style="--c:#D5A13A">🎒 No school</div>`] : []),
        ...(() => { const th = L.themeFor(iso); return th ? [`<div class="ev-pill theme-pill t-${th.key}">${th.emoji} ${th.name}</div>`] : []; })(),
        ...dayEv.map((e) => `<div class="ev-pill" style="--c:${L.eventColor(e)}">${e.allDay || !e.start ? "" : `<b>${U.fmtHM(e.start).replace(":00", "").replace(" ", "").toLowerCase()}</b> `}${U.esc(e.title)}</div>`),
      ];
      const maxShow = 3;
      // Label Levi's side at the start of each week row and whenever it changes, and tint the day
      const lvTag = lv && (i % 7 === 0 || lv.handoffs.length) ? `<div class="lv-tag ${lv.end}">${L.sideEmoji(lv.end)} ${lv.end === "home" ? "Levi home" : "Levi at Dad’s"}</div>` : "";
      cells += `<div class="day ${d.getMonth() !== c.getMonth() ? "out" : ""} ${U.sameDay(d, today) ? "today" : ""} ${lv ? "lv-" + lv.end : ""}" data-act="day" data-date="${iso}" role="button" aria-label="${U.fmtDate(d, { weekday: "long", month: "long", day: "numeric" })}">
        <div style="display:flex;justify-content:space-between;align-items:center"><span class="dn">${d.getDate()}</span>${lv && lv.handoffs.length ? `<span class="tiny" title="Exchange day" style="font-weight:700;color:var(--ink-2)">⇄ ${U.fmtTime(lv.handoffs[lv.handoffs.length - 1].at).replace(":00", "")}</span>` : ""}</div>
        ${lvTag}${items.slice(0, maxShow).join("")}${items.length > maxShow ? `<div class="more">+${items.length - maxShow} more</div>` : ""}
        ${lv ? `<div class="levi" style="background:${lv.handoffs.length ? `linear-gradient(90deg,${leviColor(lv.start)} 50%,${leviColor(lv.end)} 50%)` : leviColor(lv.start)}"></div>` : ""}
      </div>`;
    }
    return `<div class="month">${cells}</div>
      <div class="legend">${L.plan() && st.showLevi ? `<span><i style="background:var(--brittney)"></i>Levi home with us</span><span><i style="background:var(--ben)"></i>Levi at Dad’s</span><span>⇄ Exchange day</span>` : ""}
        <span><i style="background:#B9785A"></i>Holiday</span><span><i style="background:#A98BB8"></i>Birthday</span><span><i style="background:#D5A13A"></i>School</span><span>Tap any day to add an event</span></div>`;
  };

  /* ---------- Week ---------- */
  const week = (c) => {
    const s = U.startOfWeek(c, 0), today = U.today(), days = [...Array(7)].map((_, i) => U.addDays(s, i));
    const evs = L.eventsIn(U.iso(s), U.iso(days[6])).filter(visible);
    const hol = [s.getFullYear(), days[6].getFullYear()].flatMap((y) => L.holidays(y).concat(L.peopleDates(y)));
    const head = `<div class="wh" style="border-left:0"></div>` + days.map((d) => `<div class="wh ${U.sameDay(d, today) ? "today" : ""}"><div class="eyebrow">${DOW[d.getDay()]}</div><div class="d">${d.getDate()}</div><div class="levi-tag">${leviTag(L.plan() ? L.levi(d) : null)}</div></div>`).join("");
    const allday = `<div class="lbl">All day</div>` + days.map((d) => {
      const iso = U.iso(d), lv = L.plan() ? L.levi(d) : null, sn = L.schoolNote(iso);
      const items = [
        ...hol.filter((h) => h.date === iso).map((h) => `<div class="ev-pill" style="--c:#B9785A;font:600 11px var(--sans);padding:3px 6px;border-radius:6px;background:color-mix(in srgb,#B9785A 14%,transparent)">${h.emoji} ${U.esc(h.name)}</div>`),
        ...(sn ? [`<div class="tiny" style="color:#9A7420;font-weight:600">🎒 ${sn.label}</div>`] : []),
        ...(() => { const th = L.themeFor(iso); return th ? [`<div class="theme-pill t-${th.key} tiny">${th.emoji} ${th.name}</div>`] : []; })(),
        ...(lv && st.showLevi ? lv.labels.slice(0, 1).map((x) => `<div class="tiny" style="color:#9A7420;font-weight:600">${x.emoji} ${U.esc(x.name)}</div>`) : []),
        ...evs.filter((e) => (e.allDay || !e.start) && iso >= e.occ && iso <= e.occEnd).map((e) => `<div class="blk" style="position:static;--c:${L.eventColor(e)}" data-act="editEvent" data-id="${e.id}" data-occ="${e.occ}">${U.esc(e.title)}</div>`),
      ];
      return `<div>${items.join("")}</div>`;
    }).join("");
    const hours = [...Array(24)].map((_, h) => `<div>${h === 0 ? "" : U.fmtTime(new Date(2000, 0, 1, h))}</div>`).join("");
    const now = new Date();
    const cols = days.map((d) => {
      const iso = U.iso(d);
      const timed = evs.filter((e) => !e.allDay && e.start && e.occ === iso).map((e) => {
        const [sh, sm] = e.start.split(":").map(Number), [eh, em] = (e.endTime || U.pad(Math.min(23, sh + 1)) + ":" + U.pad(sm)).split(":").map(Number);
        return { e, top: sh * 60 + sm, bot: Math.max(sh * 60 + sm + 30, eh * 60 + em) };
      }).sort((a, b) => a.top - b.top);
      // Overlap columns
      const lanes = [];
      timed.forEach((t) => { let l = lanes.findIndex((end) => end <= t.top); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = t.bot; t.lane = l; });
      const n = Math.max(1, lanes.length);
      const lv = L.plan() && st.showLevi ? L.levi(d) : null;
      const handMarks = lv ? lv.handoffs.map((h) => { const m = h.at.getHours() * 60 + h.at.getMinutes(); return `<div style="position:absolute;left:0;right:0;top:${(m / 60) * 56}px;border-top:2px dashed ${leviColor(h.to)};z-index:1"><span class="tiny" style="position:absolute;right:4px;top:-18px;font-weight:700;color:${leviColor(h.to)}">⇄ ${L.sideLabel(h.to)}</span></div>`; }).join("") : "";
      return `<div class="col ${U.sameDay(d, today) ? "today" : ""}" data-col="${iso}" style="height:${24 * 56}px">
        ${handMarks}
        ${timed.map((t) => `<div class="blk" style="--c:${L.eventColor(t.e)};top:${(t.top / 60) * 56}px;height:${((t.bot - t.top) / 60) * 56 - 3}px;left:calc(${(t.lane / n) * 100}% + 3px);right:auto;width:calc(${100 / n}% - 6px)" data-act="editEvent" data-id="${t.e.id}" data-occ="${t.e.occ}">
          <div>${t.e.emoji || ""} ${U.esc(t.e.title)}</div><div class="tm">${U.fmtHM(t.e.start)}${t.e.endTime ? " – " + U.fmtHM(t.e.endTime) : ""}</div></div>`).join("")}
        ${U.sameDay(d, today) ? `<div class="nowline" style="top:${((now.getHours() * 60 + now.getMinutes()) / 60) * 56}px"></div>` : ""}
      </div>`;
    }).join("");
    return `<div class="week">${head}<div class="allday">${allday}</div><div class="body"><div class="hours">${hours}</div>${cols}</div></div>
      <div class="legend"><span>Tap an empty hour to add an event</span>${L.plan() && st.showLevi ? `<span><i style="background:var(--brittney)"></i>Home with us</span><span><i style="background:var(--ben)"></i>At Dad’s</span><span>Dashed line = exchange time</span>` : ""}</div>`;
  };
  document.addEventListener("click", (e) => {
    const col = e.target.closest(".week .col");
    if (!col || e.target.closest(".blk")) return;
    const r = col.getBoundingClientRect(), y = e.clientY - r.top, h = U.clamp(Math.floor(y / 56), 0, 23);
    H.eventForm({ date: col.dataset.col, start: U.pad(h) + ":00", endTime: U.pad(Math.min(23, h + 1)) + ":00" });
  });

  /* ---------- Year ---------- */
  const year = (y) => {
    const today = U.today();
    const evs = L.eventsIn(`${y}-01-01`, `${y}-12-31`, { runs: false }).filter(visible).filter((e) => !e.recur || e.recur.freq === "none" || e.recur.freq === "yearly" || e.category === "milestone");
    const marks = L.holidays(y).concat(L.peopleDates(y));
    const leviRules = L.plan() ? L.annual(y).filter((r) => ["spring", "fall", "winter1", "thanksgiving", "easter"].includes(r.key)) : [];
    const goals = Store.all("goal", (g) => g.target && g.target.startsWith(String(y)));
    return `<div class="year">${[...Array(12)].map((_, m) => {
      const first = new Date(y, m, 1), lead = first.getDay(), days = new Date(y, m + 1, 0).getDate();
      const mIso = `${y}-${U.pad(m + 1)}`;
      const hl = [
        ...marks.filter((h) => h.date.startsWith(mIso) && (h.federal || h.type !== "holiday" || ["Easter", "Mother’s Day", "Father’s Day", "Halloween", "Christmas Eve"].includes(h.name))).map((h) => [h.date, h.emoji, h.name]),
        ...leviRules.filter((r) => U.iso(r.from).startsWith(mIso)).map((r) => [U.iso(r.from), r.emoji, r.name.replace(" · Week 1", "")]),
        ...evs.filter((e) => e.occ.startsWith(mIso)).map((e) => [e.occ, e.emoji || "📅", e.title]),
        ...goals.filter((g) => g.target.startsWith(mIso)).map((g) => [g.target, "🎯", g.title]),
      ].sort((a, b) => a[0].localeCompare(b[0]));
      const markDays = new Set(hl.map((x) => +x[0].slice(8)));
      return `<div class="mini-m" data-act="gotoMonth" data-y="${y}" data-m="${m}" role="button" aria-label="Open ${U.monthName(first)}">
        <div class="mt">${U.monthName(first)}<span class="tiny faint">${hl.length ? hl.length + " dates" : ""}</span></div>
        <div class="g">${["S", "M", "T", "W", "T", "F", "S"].map((d) => `<span class="h">${d}</span>`).join("")}${"<span></span>".repeat(lead)}
          ${[...Array(days)].map((_, i) => `<span class="${U.sameDay(new Date(y, m, i + 1), today) ? "t" : ""} ${markDays.has(i + 1) ? "mk" : ""}">${i + 1}</span>`).join("")}</div>
        <div class="hl">${hl.slice(0, 4).map((x) => `<div>${x[1]} <b>${+x[0].slice(8)}</b> ${U.esc(x[2])}</div>`).join("")}${hl.length > 4 ? `<div class="faint">+${hl.length - 4} more</div>` : ""}</div>
      </div>`;
    }).join("")}</div>`;
  };

  /* ---------- Levi’s annual calendar ---------- */
  const leviAnnual = (y) => {
    const p = L.plan();
    if (!p) return `<div class="card empty"><div class="art">🏡</div>Levi’s calendar isn’t set up yet. Add it in Settings.</div>`;
    const rows = L.annual(y), missing = L.missingBreaks(y);
    const now = new Date();
    // Count nights at each house this year
    let home = 0, dad = 0;
    for (let d = new Date(y, 0, 1); d.getFullYear() === y; d = U.addDays(d, 1)) { const s = L.sideAt(L.Wd(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 21))); if (s && s.side === "home") home++; else dad++; }
    const strip = [...Array(12)].map((_, m) => {
      const days = new Date(y, m + 1, 0).getDate();
      return `<div style="display:grid;grid-template-columns:56px repeat(31,1fr);gap:2px;align-items:center;margin-bottom:3px">
        <span class="tiny" style="font-weight:700;color:var(--ink-2)">${U.monthName(new Date(y, m, 1), "short")}</span>
        ${[...Array(31)].map((_, i) => { if (i >= days) return "<span></span>"; const d = new Date(y, m, i + 1); const lv = L.levi(d); const t = U.sameDay(d, U.today());
          const bg = lv.handoffs.length ? `linear-gradient(135deg,${leviColor(lv.start)} 50%,${leviColor(lv.end)} 50%)` : leviColor(lv.start);
          return `<span title="${U.fmtDate(d)}: ${lv.handoffs.length ? "exchange" : L.sideLabel(lv.start)}${lv.labels.length ? " · " + lv.labels.map((x) => x.name).join(", ") : ""}" data-act="day" data-date="${U.iso(d)}" style="height:18px;border-radius:4px;background:${bg};opacity:${lv.labels.length ? 1 : 0.55};cursor:pointer;${t ? "outline:2px solid var(--ink);outline-offset:1px;" : ""}"></span>`; }).join("")}
      </div>`;
    }).join("");
    return `
      <div class="grid" style="grid-template-columns:1.4fr 1fr;align-items:start">
        <div class="card">
          <div class="card-head"><div class="h2">${y} at a glance</div><span class="small muted">Week on, week off · Fridays</span></div>
          <div class="legend" style="margin:0 0 14px"><span><i style="background:var(--brittney)"></i>Home with us · ${home} nights</span><span><i style="background:var(--ben)"></i>At Dad’s · ${dad} nights</span><span>Brighter = holiday or break</span></div>
          ${strip}
        </div>
        <div class="card">
          <div class="card-head"><div class="h2">Holidays &amp; breaks</div></div>
          ${missing.length ? `<div class="banner" style="margin-bottom:12px">🎒 Add the ${missing.join(", ")} break dates for ${y} in Settings when the school calendar comes out.</div>` : ""}
          <div class="list">${rows.map((r) => { const past = r.to < now; return `<div class="item" style="${past ? "opacity:.5" : ""}">
            <span style="font-size:26px;width:36px;text-align:center">${r.emoji}</span>
            <div class="grow"><div class="title">${U.esc(r.name)}</div><div class="small muted">${U.fmtDate(r.from)} ${U.fmtTime(r.from)} → ${U.fmtDate(r.to)} ${U.fmtTime(r.to)}</div></div>
            <span class="chip pchip" style="--c:${r.side === "home" ? "#C07A68" : "#4E7A93"}">${L.sideEmoji(r.side)} ${L.sideLabel(r.side)}</span></div>`; }).join("")}</div>
          ${p.explicit ? `<p class="small faint" style="margin:12px 0 0">✨ ${U.esc(p.explicit.name || "Special plan")} (${U.fmtDate(U.parse(p.explicit.from))} – ${U.fmtDate(U.parse(p.explicit.to.slice(0, 10)))}) replaces the usual pattern for those dates.</p>` : ""}
        </div>
      </div>`;
  };
})();
