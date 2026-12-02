/* ==========================================================================
   DINNER RATINGS + PHOTOS
   One "rating" record per dinner night: { id: "rate_<date>", date, plan, recipe,
   scores: { ben: 5, brittney: 4, levi: 5 }, photo, note }
   Recipe stars = average of every family score ever given to that recipe.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;

  const dinnerOn = (iso) => L.planFor(iso).find((p) => p.slot === "dinner" && Store.get(p.recipe));
  const rateId = (iso) => "rate_" + iso;
  const raters = (iso) => { const d = (L.diners ? L.diners(iso, "dinner") : []); return (d.length ? d : H.members().filter((m) => !m.baby).map((m) => m.id)).map((id) => H.member(id)).filter(Boolean); };

  /* ---------- averages ---------- */
  H.recipeRating = (rid) => {
    let sum = 0, n = 0, nights = 0;
    Store.all("rating", (r) => r.recipe === rid).forEach((r) => { const v = Object.values(r.scores || {}).filter((x) => x > 0); if (v.length) nights++; v.forEach((x) => { sum += x; n++; }); });
    return { avg: n ? Math.round((sum / n) * 10) / 10 : 0, n, nights };
  };
  H.starsText = (avg) => (avg ? `★ ${avg.toFixed(1)}` : "");

  /* ---------- star row (big, touch-friendly) ---------- */
  const starRow = (iso, m, val) => `<div class="rate-row" style="--c:${U.esc(m.color)}">${ui.avatar(m, 40)}<span class="rr-n">${U.esc(m.name)}</span>
    <div class="stars" role="radiogroup" aria-label="${U.esc(m.name)}’s rating">${[1, 2, 3, 4, 5].map((n) => `<button class="star ${n <= val ? "on" : ""}" data-act="rateStar" data-date="${iso}" data-who="${m.id}" data-n="${n}" role="radio" aria-checked="${n === val}" aria-label="${n} star${n > 1 ? "s" : ""}">★</button>`).join("")}</div></div>`;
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
    else if (now.getHours() < 12 && dinnerOn(y) && unrated(y)) { iso = y; label = "How was dinner last night?"; }
    if (!iso) return "";
    const p = dinnerOn(iso), r = Store.get(p.recipe), rr = H.recipeRating(r.id);
    return `<section class="card col-12 ratecard" aria-label="Rate dinner">
      <div class="card-head"><div><div class="eyebrow">${label}</div><div class="h2">${r.emoji || "🍽️"} ${U.esc(r.name)}</div></div>${rr.n ? `<span class="chip">All-time ★ ${rr.avg.toFixed(1)} · ${U.plural(rr.nights, "night")}</span>` : ""}</div>
      ${rateBlock(iso)}
    </section>`;
  };

  /* ---------- actions ---------- */
  H.act("rateStar", (el) => {
    const iso = el.dataset.date, p = dinnerOn(iso); if (!p) return;
    const cur = Store.get(rateId(iso)) || { id: rateId(iso), date: iso, scores: {} };
    const n = +el.dataset.n, old = (cur.scores || {})[el.dataset.who];
    const scores = Object.assign({}, cur.scores, { [el.dataset.who]: old === n ? 0 : n });
    Store.put("rating", Object.assign({}, cur, { date: iso, plan: p.id, recipe: p.recipe, scores }));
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
