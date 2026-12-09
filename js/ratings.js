/* ==========================================================================
   DINNER RATINGS + PHOTOS
   One "rating" record per dinner night: { id: "rate_<date>", date, plan, recipe,
   scores: { ben: 5, brittney: 4.5, levi: 4.9 }, photo, note }   (scores go to one decimal, 0.1–5)
   Recipe stars = average of every family score ever given to that recipe.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;

  /* Nights we ate out aren't rated (nothing was cooked) */
  const dinnerOn = (iso) => L.planFor(iso).find((p) => p.slot === "dinner" && Store.get(p.recipe) && !(L.isOut && L.isOut(p)));
  const rateId = (iso) => "rate_" + iso;
  const raters = (iso) => { const d = (L.diners ? L.diners(iso, "dinner") : []); return (d.length ? d : H.members().filter((m) => !m.baby).map((m) => m.id)).map((id) => H.member(id)).filter(Boolean); };

  /* ---------- averages ---------- */
  H.recipeRating = (rid) => {
    if (rid === L.OUT_ID) return { avg: 0, n: 0, nights: 0 };
    let sum = 0, n = 0, nights = 0;
    Store.all("rating", (r) => r.recipe === rid).forEach((r) => { const v = Object.values(r.scores || {}).filter((x) => x > 0); if (v.length) nights++; v.forEach((x) => { sum += x; n++; }); });
    return { avg: n ? Math.round((sum / n) * 10) / 10 : 0, n, nights };
  };
  H.starsText = (avg) => (avg ? `★ ${avg.toFixed(1)}` : "");

  /* ---------- star row (big, touch-friendly) ---------- */
  /* Whole stars by tap, tenths with − / + (Levi’s 4.9 = tap 5 stars, then −). Stars fill partway for fractions. */
  const fmtScore = (v) => (v ? (Number.isInteger(v) ? String(v) : v.toFixed(1)) : "–");
  const starRow = (iso, m, val) => `<div class="rate-row" style="--c:${U.esc(m.color)}">${ui.avatar(m, 40)}<span class="rr-n">${U.esc(m.name)}</span>
    <div class="stars" role="radiogroup" aria-label="${U.esc(m.name)}’s rating">${[1, 2, 3, 4, 5].map((n) => { const f = Math.max(0, Math.min(1, val - (n - 1))); return `<button class="star ${f >= 1 ? "on" : f > 0 ? "part" : ""}" style="--f:${Math.round(f * 100)}%" data-act="rateStar" data-date="${iso}" data-who="${m.id}" data-n="${n}" role="radio" aria-checked="${n === Math.ceil(val)}" aria-label="${n} star${n > 1 ? "s" : ""}">★</button>`; }).join("")}</div>
    <div class="rr-fine"><button class="rr-nudge" data-act="rateNudge" data-date="${iso}" data-who="${m.id}" data-d="-1" ${val > 0.1 ? "" : "disabled"} aria-label="${U.esc(m.name)}: a tenth less">−</button><span class="rr-v num ${val ? "" : "empty"}" aria-live="polite">${fmtScore(val)}</span><button class="rr-nudge" data-act="rateNudge" data-date="${iso}" data-who="${m.id}" data-d="1" ${val && val < 5 ? "" : "disabled"} aria-label="${U.esc(m.name)}: a tenth more">+</button></div></div>`;
  const rateBlock = (iso, { compact = false } = {}) => {
    const p = dinnerOn(iso); if (!p) return "";
    const r = Store.get(p.recipe), rec = Store.get(rateId(iso)) || {}, sc = rec.scores || {};
    const people = raters(iso), done = people.filter((m) => sc[m.id]).length;
    const vals = Object.values(sc).filter(Boolean), avg = vals.length ? (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1) : "";
    return `<div class="rate ${compact ? "compact" : ""}">
      ${rec.photo ? `<img class="rate-photo" src="${U.esc(rec.photo)}" alt="Tonight’s dinner">` : ""}
      ${people.map((m) => starRow(iso, m, sc[m.id] || 0)).join("")}
      <div class="rate-foot"><span class="small muted">${done === people.length && avg ? `Family score <b>★ ${avg}</b>` : `${done} of ${people.length} rated`}</span>
        <label class="btn sm">${I.upload} ${rec.photo ? "New photo" : "Add a photo"}<input type="file" accept="image/*" capture="environment" hidden data-change="ratePhoto" data-date="${iso}"></label></div>
    </div>`;
  };
  H.rateBlock = rateBlock;

  /* ---------- Home card: tonight after 5 PM, last night until noon ---------- */
  H.dinnerRateCard = () => {
    const now = new Date(), today = U.iso(U.today()), y = U.iso(U.addDays(U.today(), -1));
    const unrated = (iso) => { const rec = Store.get(rateId(iso)); return !rec || raters(iso).some((m) => !(rec.scores || {})[m.id]); };
    let iso = null, label = "";
    if (now.getHours() >= 17 && dinnerOn(today)) { iso = today; label = "How was dinner tonight?"; }
    else for (let i = 1; i <= 3 && !iso; i++) {
      const d = U.iso(U.addDays(U.today(), -i));
      if (dinnerOn(d) && unrated(d) && !Store.local("rateSkip_" + d)) { iso = d; label = i === 1 ? "How was dinner last night?" : `How was dinner ${U.dayName(U.parse(d), "long")}?`; }
    }
    if (!iso) return "";
    const p = dinnerOn(iso), r = Store.get(p.recipe), rr = H.recipeRating(r.id);
    return `<section class="card col-12 ratecard" aria-label="Rate dinner">
      <div class="card-head"><div><div class="eyebrow">${label}</div><div class="h2">${r.emoji || "🍽️"} ${U.esc(r.name)}</div></div><div class="r">${rr.n ? `<span class="chip">All-time ★ ${rr.avg.toFixed(1)} · ${U.plural(rr.nights, "night")}</span>` : ""}${iso !== today ? `<button class="btn sm ghost" data-act="rateSkip" data-date="${iso}">Skip</button>` : ""}<button class="btn sm ghost" data-act="rateAny">Rate another</button></div></div>
      ${rateBlock(iso)}
    </section>`;
  };

  /* ---------- Rate any dinner, any time ---------- */
  const isRated = (iso) => { const rec = Store.get(rateId(iso)); return !!rec && raters(iso).every((m) => (rec.scores || {})[m.id]); };
  const dinnersBack = (days) => { const out = []; for (let i = 0; i <= days; i++) { const d = U.iso(U.addDays(U.today(), -i)); const p = dinnerOn(d); if (p) out.push({ iso: d, p, r: Store.get(p.recipe) }); } return out; };
  H.rateSheet = (iso0) => {
    let days = 14, open = iso0 || null;
    ui.sheet({
      title: "Rate a dinner", eyebrow: "Any night, any time", wide: true,
      body: `<div data-list></div>`,
      foot: `<button class="btn" data-close>Done</button>`,
      onMount: (el) => {
        const list = el.querySelector("[data-list]");
        const draw = () => {
          const rows = dinnersBack(days).filter((x) => x.iso <= U.iso(U.today()));
          const todo = rows.filter((x) => !isRated(x.iso)), done = rows.filter((x) => isRated(x.iso));
          const row = (x) => { const rec = Store.get(rateId(x.iso)) || {}, v = Object.values(rec.scores || {}).filter(Boolean), avg = v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : "";
            const d = U.parse(x.iso), when = x.iso === U.iso(U.today()) ? "Tonight" : U.daysBetween(d, U.today()) === 1 ? "Last night" : U.fmtDate(d, { weekday: "long", month: "short", day: "numeric" });
            return `<div class="rs-item ${open === x.iso ? "open" : ""}"><button class="rs-h" data-open="${x.iso}" aria-expanded="${open === x.iso}"><span class="rs-e">${x.r.emoji || "🍽️"}</span><span class="rs-t"><b>${U.esc(x.r.name)}</b><span class="small muted">${when}</span></span><span class="chip ${avg && isRated(x.iso) ? "ok" : ""}">${avg ? `★ ${avg}${isRated(x.iso) ? "" : " · partial"}` : "Not rated"}</span></button>${open === x.iso ? `<div class="rs-b">${rateBlock(x.iso, { compact: true })}</div>` : ""}</div>`; };
          list.innerHTML = (rows.length ? `${todo.length ? `<div class="rs-sec">Needs a rating · ${todo.length}</div>${todo.map(row).join("")}` : `<div class="small muted" style="margin:4px 4px 12px">All caught up. Every dinner here is rated 🎉</div>`}
            ${done.length ? `<div class="rs-sec">Rated</div>${done.map(row).join("")}` : ""}` : `<div class="empty">No dinners in the last ${days} days.</div>`)
            + `<button class="btn ghost" data-more style="margin-top:12px;width:100%">Show older dinners</button>`;
        };
        list.addEventListener("click", (e) => {
          const h = e.target.closest("[data-open]"); if (h) { open = open === h.dataset.open ? null : h.dataset.open; draw(); return; }
          if (e.target.closest("[data-more]")) { days += 30; draw(); }
        });
        H._rateOff = Store.on(() => draw());          // stars update in place as you tap
        draw();
      },
      onClose: () => { H._rateOff && H._rateOff(); H._rateOff = null; },
    });
  };
  /* Rate a specific recipe: opens the rating list at its most recent past dinner */
  H.rateRecipe = (rid) => {
    const past = dinnersBack(120).find((x) => x.r.id === rid);
    if (past) return H.rateSheet(past.iso);
    ui.toast("This recipe hasn’t been on the dinner plan yet. Add it to a night, then rate it.");
  };
  H.act("rateAny", () => H.rateSheet());
  H.act("rateRecipe", (el) => { ui.closeAll && ui.closeAll(); H.rateRecipe(el.dataset.id); });
  /* Star rows shown inside an open sheet (dinner recipe page) refresh in place after each tap */
  Store.on(() => document.querySelectorAll("[data-rate-live]").forEach((box) => { box.innerHTML = rateBlock(box.dataset.rateLive, { compact: true }); }));
  H.act("rateSkip", (el) => { Store.local("rateSkip_" + el.dataset.date, 1); H.render(); });

  /* ---------- actions ---------- */
  const setScore = (iso, who, next) => {
    const p = dinnerOn(iso); if (!p) return null;
    const cur = Store.get(rateId(iso)) || { id: rateId(iso), date: iso, scores: {} };
    const val = next(+((cur.scores || {})[who]) || 0);
    const scores = Object.assign({}, cur.scores, { [who]: val > 0 ? Math.round(Math.min(5, val) * 10) / 10 : 0 });
    Store.put("rating", Object.assign({}, cur, { date: iso, plan: p.id, recipe: p.recipe, scores }));
    return { p, scores };
  };
  H.act("rateNudge", (el) => { setScore(el.dataset.date, el.dataset.who, (v) => (v ? Math.max(0.1, v + 0.1 * +el.dataset.d) : 0)); });
  H.act("rateStar", (el) => {
    const iso = el.dataset.date, n = +el.dataset.n;
    const res = setScore(iso, el.dataset.who, (old) => (old === n ? 0 : n)); if (!res) return;
    const { p, scores } = res;
    const people = raters(iso);
    if (people.every((m) => scores[m.id])) { const v = people.map((m) => scores[m.id]), avg = v.reduce((a, b) => a + b, 0) / v.length;
      if (avg >= 4.5) ui.celebrate("A family favorite!", "🏆", "Saved to favorites ❤️"), Store.patch(p.recipe, { fav: true });
      else ui.toast(`Family score ★ ${avg.toFixed(1)}`); }
  });
  H.act("ratePhoto", async (el) => {
    const f = el.files && el.files[0]; if (!f) return;
    const iso = el.dataset.date, p = dinnerOn(iso); if (!p) return;
    try {
      const src = await ui.readImage(f, 1100, 0.8);
      const cur = Store.get(rateId(iso)) || { id: rateId(iso), date: iso, scores: {} };
      Store.put("rating", Object.assign({}, cur, { date: iso, plan: p.id, recipe: p.recipe, photo: src }));
      const r = Store.get(p.recipe);
      if (r && !r.photo) { Store.patch(r.id, { photo: src }); ui.toast("Photo saved. It’s now the recipe photo too"); }
      else ui.toast("Photo saved");
    } catch (e) { ui.toast("Couldn’t read that photo"); }
  });
  H.act("recipePhoto", async (el) => {
    const f = el.files && el.files[0]; if (!f) return;
    try { const src = await ui.readImage(f, 1100, 0.8); Store.patch(el.dataset.id, { photo: src }); ui.closeAll(); ui.toast("Recipe photo saved"); }
    catch (e) { ui.toast("Couldn’t read that photo"); }
  });
  H.recipePhotos = (rid) => Store.all("rating", (r) => r.recipe === rid && r.photo).sort((a, b) => (a.date < b.date ? 1 : -1));
})();
