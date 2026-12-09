/* ==========================================================================
   LEVI'S TAB: everything a 7-year-old needs, big pictures, few words, nothing he can break.
   Sections: my week (kid wording only), birthday countdown, chores + stars (reuses the kid board),
   tonight's dinner, tomorrow's school lunch (he picks from kid-friendly options), steps ring.
   Read-only except: checking off his own chores, picking his school lunch, redeeming (asks a grown-up).
   His birthday comes from the private family file (never in public code).
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;
  const KID = "levi";

  /* Sleeps until a date (kid-friendly countdown) */
  const sleepsUntil = (d) => Math.max(0, U.daysBetween(U.today(), d));
  const nextBirthday = (m) => {
    if (!m || !m.birthday) return null;
    const [by, bm, bd] = m.birthday.split("-").map(Number), t = U.today();
    let next = new Date(t.getFullYear(), bm - 1, bd);
    if (next < t) next = new Date(t.getFullYear() + 1, bm - 1, bd);
    return { date: next, age: next.getFullYear() - by, days: sleepsUntil(next) };
  };

  /* My week: "Home with us" or "Dad's week" + how many sleeps until it switches. No times, no legal words. */
  const myWeek = () => {
    if (!L.plan || !L.plan()) return "";
    const side = L.sideNow(), nx = L.nextHandoff();
    const home = side === "home";
    const n = nx ? sleepsUntil(U.parse(U.iso(nx.at))) : null;
    const when = n === null ? "" : n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} sleeps`;
    return `<section class="lv-card lv-week ${home ? "home" : "dad"}">
      <div class="lv-big">${home ? "🏡" : "🚙"}</div>
      <div><div class="lv-h">${home ? "You’re home with us!" : "It’s Dad’s week"}</div>
      ${nx ? `<div class="lv-s">${nx.to === "home" ? "Coming home" : "Going to Dad’s"} ${when}</div>` : ""}</div>
    </section>`;
  };

  const birthday = () => {
    const b = nextBirthday(H.member(KID)); if (!b) return "";
    return `<section class="lv-card lv-bday">
      <div class="lv-big">🎂</div>
      <div><div class="lv-h">${b.days === 0 ? `Happy birthday! You’re ${b.age}! 🎉` : `${b.days} ${b.days === 1 ? "sleep" : "sleeps"} until you turn ${b.age}!`}</div>
      <div class="lv-s">${U.fmtDate(b.date, { weekday: "long", month: "long", day: "numeric" })}</div></div>
    </section>`;
  };

  const tonight = () => {
    const iso = U.iso(U.today()), p = L.planFor(iso).find((x) => x.slot === "dinner"), r = p && Store.get(p.recipe);
    const th = L.themeFor && L.themeFor(iso);
    return `<section class="lv-card lv-dinner">
      <div class="lv-big">${r ? r.emoji || "🍽️" : "🤔"}</div>
      <div><div class="lv-lbl">${th ? th.name + "!" : "Tonight’s dinner"}</div><div class="lv-h">${r ? U.esc(r.name) : "Mom and Dad are deciding"}</div></div>
    </section>`;
  };

  /* School lunch: tomorrow (or the next school day), Levi picks */
  const nextSchoolDay = () => { for (let i = 1; i <= 7; i++) { const d = U.addDays(U.today(), i), iso = U.iso(d); if (L.needsSchoolLunch && L.needsSchoolLunch(iso)) return { d, iso }; } return null; };
  const lunch = () => {
    const nd = nextSchoolDay(); if (!nd) return "";
    const p = L.planFor(nd.iso).find((x) => x.slot === "school"), r = p && Store.get(p.recipe);
    const label = U.daysBetween(U.today(), nd.d) === 1 ? "Tomorrow’s lunch" : `${U.dayName(nd.d, "long")}’s lunch`;
    return `<section class="lv-card lv-lunch">
      <div class="lv-big">${r ? r.emoji || "🎒" : "🎒"}</div>
      <div class="grow"><div class="lv-lbl">${label}</div><div class="lv-h">${r ? U.esc(r.name) : "Pick your lunch!"}</div></div>
      <button class="lv-btn" data-act="levLunch" data-date="${nd.iso}">${r ? "Change" : "Pick"}</button>
    </section>`;
  };

  const steps = () => {
    const n = L.steps(KID), g = L.stepGoal(KID), pct = Math.min(100, Math.round((n / g) * 100));
    return `<section class="lv-card lv-steps">
      <div class="ring" style="--p:${pct};--c:var(--levi);--s:92px"><span class="num" style="font-size:20px">${pct}%</span></div>
      <div><div class="lv-lbl">My steps</div><div class="lv-h">${U.nf(n)} <span class="lv-of">of ${U.nf(g)}</span></div><div class="lv-s">${n >= g ? "You did it! 🎉" : `${U.nf(g - n)} to go`}</div></div>
    </section>`;
  };

  H.view("levi", () => {
    const m = H.member(KID); if (!m) return `<div class="empty">Levi isn’t set up on this device yet.</div>`;
    return `<div class="levi-tab">
      <div class="lv-top">${myWeek()}${birthday()}</div>
      ${H.kidBoard ? H.kidBoard(KID) : ""}
      <div class="lv-row">${tonight()}${lunch()}${steps()}</div>
    </div>`;
  });

  /* Lunch picker: big tiles, school-lunch recipes only, no editing */
  H.act("levLunch", (el) => {
    const iso = el.dataset.date;
    const opts = Store.all("recipe", (r) => (r.tags || []).includes("school-lunch")).sort((a, b) => a.name.localeCompare(b.name));
    const s = ui.sheet({
      title: "What do you want for lunch?", eyebrow: U.fmtDate(U.parse(iso), { weekday: "long" }), wide: true,
      body: `<div class="lv-pick">${opts.map((r) => `<button class="lv-opt" data-r="${r.id}"><span>${r.emoji || "🎒"}</span><b>${U.esc(r.name)}</b></button>`).join("") || `<div class="empty">Ask Mom or Dad to add some lunch ideas.</div>`}</div>`,
      onMount: (box) => box.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
        const cur = L.planFor(iso).find((x) => x.slot === "school");
        if (cur) Store.patch(cur.id, { recipe: b.dataset.r, cook: "family" }); else Store.put("plan", { date: iso, slot: "school", recipe: b.dataset.r, cook: "family" });
        s.close(); ui.celebrate("Great pick!", (Store.get(b.dataset.r) || {}).emoji || "🎒", "Your lunch is set.");
      })),
    });
  });
})();
