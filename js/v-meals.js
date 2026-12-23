/* ==========================================================================
   MEALS — weekly planner (drag & drop), recipes, prep
   GROCERY — auto-combined list, manual items, shopping mode, carry-over
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;
  /* Meals and Grocery share one week: pickup day → the day before the next pickup (Wed → Tue by default). */
  const mst = { tab: "week", full: true, get monday() { return gst.monday; }, set monday(v) { gst.monday = v; } };

  const photo = (r, big) => r.photo ? `<img src="${U.esc(r.photo)}" alt="">` : `<span>${r.emoji || "🍽️"}</span>`;

  /* ---------- Weekly routine: 1 Pick dinners → 2 Order on Fry's → 3 Pick up ---------- */
  const md = (iso) => U.fmtDate(U.parse(iso), { weekday: "short", month: "short", day: "numeric" });
  const tm = (hhmm) => (hhmm ? U.fmtHM(hhmm) : "");
  const FRYS = "https://www.frysfood.com/";
  const frysSearch = (name) => `https://www.frysfood.com/search?query=${encodeURIComponent(String(name).replace(/\s*\(.*?\)\s*/g, " ").trim())}`;
  const emptyDinners = (startIso) => [...Array(7)].map((_, i) => U.iso(U.addDays(U.parse(startIso), i))).filter((d) => !L.planFor(d).some((p) => p.slot === "dinner" && Store.get(p.recipe)));
  /* step: 1 plan, 2 order, 3 pick up, 4 done */
  const tripState = (startIso) => {
    const rec = L.tripRec(startIso), empty = emptyDinners(startIso);
    const step = rec && rec.pickedAt ? 4 : rec ? 3 : empty.length ? 1 : 2;
    return { start: startIso, end: U.iso(U.addDays(U.parse(startIso), 6)), rec, empty, step, late: rec ? L.tripMeals(startIso).filter((p) => !L.inOrder(p) && p.date >= U.iso(U.today())) : [] };
  };
  H.tripState = tripState;
  /* Dinners stay drafts until that week's Fry's order is placed; ordering locks them in. */
  const orderByFor = (startIso) => U.addDays(U.parse(startIso), -1);        /* week starts on pickup day; order the day before */
  const orderByText = (startIso) => {
    const d = orderByFor(startIso), n = U.daysBetween(U.today(), d);
    if (startIso < U.iso(U.today())) return "";   /* pickup day has passed: this week can't be ordered any more, so no "due" nag */
    return n < 0 ? "Order is due now" : n === 0 ? "Order today" : n === 1 ? "Order by tomorrow" : `Order by ${U.fmtDate(d, { weekday: "short", month: "short", day: "numeric" })}`;
  };
  const draftDinners = (startIso) => {
    if (L.tripRec(startIso)) return [];
    const today = U.iso(U.today());
    return [...Array(7)].map((_, i) => U.iso(U.addDays(U.parse(startIso), i))).filter((d) => d >= today)
      .map((d) => L.planFor(d).find((p) => p.slot === "dinner")).filter((p) => p && !p.leftover && Store.get(p.recipe) && !L.isOut(p));
  };
  H.draftDinners = draftDinners;
  const pickupText = (rec) => rec && rec.pickupDate ? `${U.relDayIn(U.parse(rec.pickupDate))}${rec.pickupTime ? " at " + tm(rec.pickupTime) : ""}` : "";

  /* Compact status for Home and Meals: one line, one button */
  H.groceryBanner = ({ compact = false } = {}) => {
    const cur = L.trip().start, t = tripState(cur), today = U.iso(U.today());
    let tone = "warn", icon = "🛒", head = "", sub = "", btn = "";
    if (t.step === 3 && t.rec.pickupDate === today) { tone = "bad"; icon = "🚗"; head = `Fry’s pickup today${t.rec.pickupTime ? " at " + tm(t.rec.pickupTime) : ""}`; const st = H.groceryItems(U.parse(cur)).filter((g) => isInStore(g) && !g.got && !g.staple); sub = st.length ? `🏪 Also grab in store: ${st.map((g) => U.esc(g.name)).join(", ")}` : "Tap when the groceries are home."; btn = `<button class="btn primary" data-act="gPicked" data-trip="${cur}">${I.check} Picked up</button>`; }
    else if (t.step === 3) { tone = "good"; icon = "📦"; head = `Fry’s order placed${t.rec.pickupDate ? ` · pickup ${pickupText(t.rec)}` : ""}`; sub = t.late.length ? `${U.plural(t.late.length, "meal")} added after ordering. Check the pantry.` : "This week’s meals are covered."; btn = `<a class="btn" href="#grocery">Open</a>`; }
    else if (t.step === 4) { const nx = tripState(U.iso(U.addDays(U.parse(cur), 7))); tone = "good"; icon = "✅"; head = "Groceries are home for this week"; sub = nx.rec ? "Next week is ordered too." : `Next order: ${md(nx.start)}`; btn = `<button class="btn" data-act="wkGo" data-to="grocery" data-d="1">Next week ›</button>`; }
    else if (t.step === 2) { const dr = draftDinners(cur).length; head = dr ? `${U.plural(dr, "dinner")} need review${orderByText(cur) ? ` · ${orderByText(cur)}` : ""}` : "Ready to order on Fry’s"; sub = `Dinners for ${md(t.start)} – ${md(t.end)} are drafts until you order on Fry’s.`; btn = `<a class="btn primary" href="#grocery">Order groceries</a>`; }
    else { head = `${U.plural(t.empty.length, "dinner")} still to pick`; sub = `For ${md(t.start)} – ${md(t.end)}. Then order on Fry’s.`; btn = `<a class="btn primary" href="#meals">Pick dinners</a>`; }
    return `<div class="gbanner ${tone} ${compact ? "compact" : ""}"><span class="gb-i" aria-hidden="true">${icon}</span><div class="grow"><div class="gb-h">${head}</div><div class="small muted">${sub}</div></div><div class="gb-b">${btn}</div></div>`;
  };

  /* Before you order: last week's bought-not-cooked meals, cleared in one tap each, plus the most-skipped meal.
     Shown on Home + Meals while this week isn't ordered yet and last week has uncleared skips. */
  const lastWeekSkips = () => {
    const cur = L.trip().start, prev = U.iso(U.addDays(U.parse(cur), -7));
    return L.tripMeals(prev).filter((p) => p.slot === "dinner" && L.skippedRecipe(p));
  };
  H.orderCheck = () => {
    const t = tripState(L.trip().start), skips = lastWeekSkips();
    if (t.rec || !skips.length || Store.local("orderCheckDone_" + t.start)) return "";
    const m30 = L.outStats(U.iso(U.addDays(U.today(), -29)), U.iso(U.today()));
    const top = Object.entries(m30.wastedRecipes.reduce((a, id) => ((a[id] = (a[id] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1])[0];
    const topR = top && top[1] >= 2 && Store.get(top[0]);
    return `<section class="card ocheck" aria-label="Before you order">
      <div class="card-head"><div class="h2"><span class="ico">🧾</span>Before you order</div><button class="btn sm ghost" data-act="orderCheckDone" data-trip="${t.start}">Done</button></div>
      <p class="small muted" style="margin:-6px 0 10px">Last week ${skips.length === 1 ? "this was" : "these were"} bought but not cooked. Used the groceries anyway? Tap it.</p>
      <div class="oc-list">${skips.map((p) => { const w = Store.get(L.skippedRecipe(p)); return `<button class="oc-item" data-act="groceriesUsed" data-id="${p.id}"><span>🛒 ${U.esc(w ? w.name : "A dinner")}</span><span class="small muted">${U.dayName(U.parse(p.date))} · tap if used</span></button>`; }).join("")}</div>
      ${topR ? `<div class="oc-tip">🔁 <b>${U.esc(topR.name)}</b> was skipped ${U.plural(top[1], "time")} this month. Leave it off this week?</div>` : ""}
    </section>`;
  };
  H.act("orderCheckDone", (el) => { Store.local("orderCheckDone_" + el.dataset.trip, true); H.render(); });

  /* Step 2 → 3: order placed (asks pickup day + time, adds it to the calendar) */
  const orderPlaced = (trip) => {
    const t = tripState(trip), today = U.iso(U.today()), rec = t.rec || {};
    const SLOTS = [["09:00", "Morning"], ["12:00", "Midday"], ["15:00", "Afternoon"], ["17:00", "Evening"]];
    ui.sheet({
      title: rec.at ? "Change pickup" : "Order placed! 🎉", eyebrow: `Fry’s pickup · ${md(t.start)} – ${md(t.end)}`,
      body: `<p class="muted" style="margin-top:0">When are you picking it up? We’ll put it on the calendar and remind you on Home.</p>
        <div class="field"><label>Pickup day</label><input class="input big" type="date" id="pd" min="${today}" value="${rec.pickupDate || (trip > today ? trip : today)}"></div>
        <div class="field"><span class="lbl">Pickup time</span><div class="pick text" id="pts">${SLOTS.map(([v, l]) => `<button type="button" data-v="${v}" class="${rec.pickupTime === v ? "on" : ""}">${l}<br><span class="tiny">${tm(v)}</span></button>`).join("")}</div>
          <input class="input big" type="time" id="pt" value="${rec.pickupTime || ""}" style="margin-top:10px" aria-label="Exact pickup time"></div>`,
      foot: `${rec.at ? `<button class="btn ghost" data-undo>Undo order</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${I.check} Save</button></div>`,
      onMount: (el, s) => {
        const pt = el.querySelector("#pt");
        el.querySelectorAll("#pts button").forEach((b) => (b.onclick = () => { pt.value = b.dataset.v; el.querySelectorAll("#pts button").forEach((x) => x.classList.toggle("on", x === b)); }));
        el.querySelector("[data-save]").onclick = () => {
          const pickupDate = el.querySelector("#pd").value || today, pickupTime = pt.value || "";
          const meals = L.tripMeals(trip);
          Store.put("trip", Object.assign({}, rec, { id: "trip_" + trip, start: trip, at: rec.at || Date.now(), by: rec.by || H.me(), meals: rec.meals || meals.map((p) => p.id), recipes: rec.recipes || L.snapshot(trip), pickupDate, pickupTime }));
          if (!rec.at) H.groceryItems(U.parse(trip)).forEach((g) => { if (isInStore(g)) return; if (g.source === "plan") savePlanItem(g, { got: true }); else { Store.patch(g.id, { got: true, gotAt: Date.now() }); if (g.stockId && Store.get(g.stockId)) Store.patch(g.stockId, { lastBoughtAt: Date.now() }); } });
          const [h, m] = (pickupTime || "00:00").split(":").map(Number);
          Store.put("event", { id: "ev_pickup_" + trip, title: "Fry’s grocery pickup", emoji: "🛒", date: pickupDate, allDay: !pickupTime, start: pickupTime, endTime: pickupTime ? `${U.pad(Math.min(23, h + 1))}:${U.pad(m)}` : "", who: ["family"], category: "meal", notes: "Groceries for " + md(trip) + " – " + md(t.end) });
          s.close(); ui.toast(rec.at ? "Pickup updated" : "Order saved · pickup is on the calendar");
        };
        const u = el.querySelector("[data-undo]"); if (u) u.onclick = () => { s.close(); undoOrder(trip); };
      },
    });
  };
  const undoOrder = async (trip) => {
    if (!(await ui.confirm("Undo this Fry’s order?", { ok: "Undo", danger: false, detail: "The list goes back to “not ordered” and the pickup comes off the calendar." }))) return;
    Store.del("trip_" + trip); Store.del("ev_pickup_" + trip);
    H.groceryItems(U.parse(trip)).forEach((g) => (g.source === "plan" ? savePlanItem(g, { got: false }) : Store.patch(g.id, { got: false })));
  };
  /* Ordered weeks stay put: changing a meal whose groceries were already ordered asks first. */
  /* Fixing a day that's already over (you cooked something else) never affects the order, so no warning. */
  H.orderedGuard = async (dates) => {
    const todayIso = U.iso(U.today());
    const hit = [].concat(dates).filter(Boolean).filter((d) => d >= todayIso).some((d) => { const t = L.tripRec(L.trip(U.parse(d)).start); return !!t && !(U.iso(U.today()) > t.start && U.daysBetween(U.parse(t.start), U.today()) > 6); });
    if (!hit) return true;
    return ui.confirm("These groceries are already ordered", { ok: "Change anyway", danger: false, detail: "This week’s Fry’s order was built from these meals. If you change one, you may be missing ingredients, and the hub will flag it." });
  };
  H.act("gOrdered", (el) => orderPlaced(el.dataset.trip));
  H.act("gMarkOrdered", (el) => orderPlaced(el.dataset.trip));
  H.act("gUndoOrder", (el) => undoOrder(el.dataset.trip));
  H.act("gPicked", (el) => {
    const rec = L.tripRec(el.dataset.trip); if (!rec) return;
    Store.patch(rec.id, { pickedAt: Date.now() });
    ui.celebrate("Groceries are home!", "🛍️", "Cold things in the fridge first.");
  });
  H.act("gUnpick", (el) => { const rec = L.tripRec(el.dataset.trip); if (rec) Store.patch(rec.id, { pickedAt: null }); });
  H.act("wkNav", (el) => { const d = +el.dataset.d; gst.monday = d ? U.addDays(gst.monday, 7 * d) : L.tripStart(U.today()); H.render(); });
  H.act("wkGo", (el) => { gst.monday = U.addDays(L.tripStart(U.today()), 7 * (+el.dataset.d || 0)); H.go(el.dataset.to); H.render(); });
  /* Week switcher shared by Meals and Grocery */
  const weekSwitch = () => {
    const s = gst.monday, sIso = U.iso(s), eIso = U.iso(U.addDays(s, 6)), cur = L.tripStart(U.today()), diff = Math.round(U.daysBetween(cur, s) / 7);
    const label = diff === 0 ? "This grocery week" : diff === 1 ? "Next grocery week" : diff === -1 ? "Last grocery week" : diff > 0 ? `In ${diff} weeks` : `${-diff} weeks ago`;
    const rec = L.tripRec(sIso), ob = orderByText(sIso);
    const status = rec ? (rec.pickedAt ? `<span class="ws-st ok">✓ Picked up</span>` : `<span class="ws-st ok">🔒 Ordered</span>`) : ob ? `<span class="ws-st due">${ob}</span>` : `<span class="ws-st">Not ordered</span>`;
    return `<div class="wswitch"><button class="btn icon" data-act="wkNav" data-d="-1" aria-label="Previous grocery week">${I.left}</button>
      <div class="ws-t"><div class="ws-l">${label}</div>
        <div class="ws-r">${md(sIso)} – ${md(eIso)}</div>
        <div class="ws-m">🛒 Pickup ${md(sIso)} ${status}</div></div>
      <button class="btn icon" data-act="wkNav" data-d="1" aria-label="Next grocery week">${I.right}</button>
      ${diff ? `<button class="btn sm ghost ws-back" data-act="wkNav" data-d="0">Back to this week</button>` : ""}</div>`;
  };

  /* Fill empty days: favorites + meals we haven't had lately; leftovers become next-day lunch */
  const fillWeek = async () => {
    const start = gst.monday, days = [...Array(7)].map((_, i) => U.addDays(start, i));
    const empty = days.filter((d) => !L.planFor(U.iso(d)).some((p) => p.slot === "dinner" && Store.get(p.recipe)));
    if (!empty.length) { ui.toast("Every dinner is already picked"); return; }
    if (!(await ui.confirm(`Pick ${U.plural(empty.length, "dinner")} for me?`, { ok: "Pick for me", danger: false, detail: "Favorites and meals you haven’t had in a while. Leftovers fill the next day’s lunch. Tap any dinner to swap it." }))) return;
    const lastUsed = {}; Store.all("plan", (p) => p.slot === "dinner").forEach((p) => { if (!lastUsed[p.recipe] || p.date > lastUsed[p.recipe]) lastUsed[p.recipe] = p.date; });
    const pool = Store.all("recipe", (r) => (r.tags || []).includes("dinner") && (r.ingredients || []).length && !/dinner out/i.test(r.name));
    const used = new Set(days.map((d) => (L.planFor(U.iso(d)).find((p) => p.slot === "dinner") || {}).recipe).filter(Boolean));
    const themed = (d) => { const t = L.themeNight(d); return t && (pool.find((r) => r.id === t.prefer) || pool.find((r) => t.re.test(r.name))); };
    const eggs = Store.get("recipe_m_eggbites"), bfast = Store.all("recipe", (r) => (r.tags || []).includes("breakfast") && r.id !== "recipe_m_eggbites" && !(r.tags || []).includes("holiday"));
    let n = 0;
    empty.forEach((d, k) => {
      const iso = U.iso(d);
      const ranked = pool.filter((r) => !used.has(r.id)).sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || ((H.recipeRating ? H.recipeRating(b.id).avg : 0) >= 4) - ((H.recipeRating ? H.recipeRating(a.id).avg : 0) >= 4) || (lastUsed[a.id] || "0").localeCompare(lastUsed[b.id] || "0"));
      const th = themed(d), r = th && !used.has(th.id) ? th : ranked[0] || pool[k % pool.length]; if (!r) return;
      used.add(r.id); n++;
      Store.put("plan", { date: iso, slot: "dinner", recipe: r.id, cook: "family", auto: true });
      const nd = U.iso(U.addDays(d, 1));
      if (!L.planFor(nd).some((p) => p.slot === "lunch")) Store.put("plan", { date: nd, slot: "lunch", recipe: r.id, leftover: true, cook: "family", auto: true });
      if (!L.planFor(iso).some((p) => p.slot === "breakfast")) { const wk = d.getDay() >= 1 && d.getDay() <= 5, b = wk && eggs ? eggs : bfast[(d.getDate()) % Math.max(1, bfast.length)]; if (b) Store.put("plan", { date: iso, slot: "breakfast", recipe: b.id, cook: "family", auto: true }); }
    });
    ui.toast(`Picked ${U.plural(n, "dinner")}. Tap any to swap.`);
  };
  H.act("fillWeek", fillWeek);
  H.act("swapPlan", async (el, e) => { e && e.stopPropagation && e.stopPropagation(); const p = Store.get(el.dataset.id); if (!p || !(await H.orderedGuard(p.date))) return; H.mealPick({ date: p.date, slot: p.slot, planId: p.id }); });
  H.act("mealsFull", () => { mst.full = !mst.full; H.render(); });

  H.view("meals", () => {
    const head = `<div class="page-head"><div><div class="eyebrow">Meals</div><h1 class="display">What’s for dinner?</h1></div>
      <div class="actions"><button class="btn" data-act="rateAny">★ Rate dinners</button><button class="btn" data-act="mealsTab" data-t="${mst.tab === "week" ? "recipes" : "week"}">${mst.tab === "week" ? "📖 Recipes" : "🗓️ This week’s meals"}</button>${mst.tab === "recipes" ? `<button class="btn primary" data-act="newRecipe">${I.plus} New recipe</button>` : ""}</div></div>`;
    if (mst.tab === "recipes") return head + recipeBox();
    const start = mst.monday, days = [...Array(7)].map((_, i) => U.addDays(start, i)), today = U.today(), tIso = U.iso(today);
    const plans = L.planWeek(start), t = tripState(U.iso(start));
    const inWeek = days.some((d) => U.iso(d) === tIso);
    const dn = (iso) => (L.planFor(iso).find((p) => p.slot === "dinner") || null);
    const tonight = inWeek ? dn(tIso) : null, tr = tonight && Store.get(tonight.recipe);
    const tmw = inWeek ? dn(U.iso(U.addDays(today, 1))) : null, tmr = tmw && Store.get(tmw.recipe);
    const meat = tmr && !tmw.leftover ? (tmr.ingredients || []).filter((g) => g.aisle === "meat" && !/deli|bacon|sausage/i.test(g.item)).map((g) => g.item.toLowerCase().replace(/,.*$/, "")) : [];
    /* Bought-but-not-cooked tag is tappable: "we used those groceries anyway" clears it from the waste count */
    const skipTag = (p) => { const w = Store.get(L.skippedRecipe(p)); return `<button class="dc-ord miss dc-skip" data-act="groceriesUsed" data-id="${p.id}" title="Groceries were bought for ${U.esc(w ? w.name : "this dinner")}. Tap if you used them anyway.">🛒 Bought: ${U.esc(w ? w.name : "another meal")}</button>`; };
    const outTag = (p) => (L.skippedRecipe(p) ? skipTag(p) : `<span class="dc-ord">${p.ateOut ? "Ate out" : "Planned night out"}</span>`);
    const ord = (p, d) => (!p || p.leftover ? "" : !L.tripRec(L.trip(d).start) ? (p.date >= tIso ? `<span class="dc-ord draft" title="Not locked in yet. Order the groceries to lock in this week.">Draft</span>` : "") : L.inOrder(p) ? `<span class="dc-ord ok" title="Groceries ordered for this dinner">🔒 Locked in</span>` : p.date < tIso ? (L.skippedRecipe(p) ? skipTag(p) : `<span class="dc-ord">✎ Updated</span>`) : `<span class="dc-ord miss">Not in order</span>`);
    const time = (r) => (r.prep || 0) + (r.cook || 0);
    const nextStep = t.step === 1
      ? `<div class="nextstep"><div class="ns-n">1</div><div class="grow"><div class="ns-h">${U.plural(t.empty.length, "dinner")} to pick</div><div class="small muted">Pick them yourself, or let the hub choose favorites you haven’t had lately. ${orderByText(t.start) ? `${orderByText(t.start)} to lock in the week.` : ""}</div></div><button class="btn primary big" data-act="fillWeek">✨ Pick for me</button></div>`
      : t.step === 2 ? (() => { const dr = draftDinners(t.start).length; if (!orderByText(t.start)) return ""; return `<div class="nextstep review"><div class="ns-n">✎</div><div class="grow"><div class="ns-h">${dr ? `${dr} of 7 dinners need review` : "All dinners picked"} · ${orderByText(t.start)}</div><div class="small muted">These are drafts. Swap anything you want, then order on Fry’s to lock in the week.</div></div><a class="btn primary big" href="#grocery">${I.cart} Review & order</a></div>`; })()
      : H.groceryBanner();
    return `${head}
      ${weekSwitch()}
      ${tr ? `<section class="tonight" data-act="openPlan" data-id="${tonight.id}" role="button">
          <div class="tn-e">${ui.recipeThumb(tr)}</div>
          <div class="grow"><div class="eyebrow">Tonight</div><div class="tn-t">${tonight.leftover ? "Leftovers: " : ""}${U.esc(tr.name)}</div>
            <div class="tn-s">${time(tr) ? `⏱️ ${H.fmtMin(time(tr))}` : ""}${L.servings(tonight) ? ` · Serves ${L.servings(tonight)}` : ""}${tonight.cook && tonight.cook !== "family" ? ` · ${U.esc((H.member(tonight.cook) || {}).name || "")} cooks` : ""}</div>
            ${tmr ? `<div class="tn-next">Tomorrow: <b>${U.esc(tmr.name)}</b>${meat.length ? ` · 🧊 If the ${U.esc(meat[0])} is frozen, move it to the fridge tonight.` : ""}</div>` : ""}</div>
          <span class="btn primary">Recipe</span></section>${new Date().getHours() >= 17 && H.rateBlock ? `<section class="card tonight-rate"><div class="h3" style="margin-bottom:6px">How was it? ⭐</div>${H.rateBlock(tIso)}</section>` : ""}` : ""}
      ${nextStep}
      ${inWeek && H.orderCheck ? H.orderCheck() : ""}
      ${outKpis(start)}
      <div class="sec-h"><h2 class="h2">Dinners</h2><span class="small muted">Tap for the recipe · hold and drag to move a dinner</span></div>
      <section class="dinners">${days.map((d) => {
        const iso = U.iso(d), p = dn(iso), r = p && Store.get(p.recipe), isT = iso === tIso, shop = d.getDay() === (L.shopDay ? L.shopDay() : 3);
        return `<article class="dcard ${isT ? "today" : ""} ${r ? "" : "empty"}" data-drop="${iso}|dinner">
          <div class="dc-day"><span class="dc-dw">${isT ? "Today" : U.dayName(d, "long")}</span><span class="dc-dt">${U.fmtDate(d, { month: "short", day: "numeric" })}</span>${(() => { const th = L.themeFor(iso); return th ? `<span class="theme-chip t-${th.key}">${th.emoji} ${th.name}</span>` : ""; })()}${shop ? `<span class="dc-shop" title="Grocery day">🛒</span>` : ""}</div>
          ${r ? `<button class="dc-main" data-act="openPlan" data-id="${p.id}" ${p.leftover ? "" : `draggable="true" data-drag="${p.id}"`}><span class="dc-e">${ui.recipeThumb(r)}</span><span class="dc-txt"><span class="dc-t">${p.leftover ? "Leftovers: " : ""}${U.esc(r.name)}</span><span class="dc-s">${(() => { const rr = H.recipeRating ? H.recipeRating(r.id) : { avg: 0 }; return [rr.avg ? `<b class="dc-star">★ ${rr.avg.toFixed(1)}</b>` : "", time(r) ? H.fmtMin(time(r)) : L.isOut(p) ? "No cooking" : "", p.cook && p.cook !== "family" ? U.esc((H.member(p.cook) || {}).name || "") : ""].filter(Boolean).join(" · "); })()}</span></span></button>
              <div class="dc-foot">${L.isOut(p) ? outTag(p) : ord(p, d)}${iso <= tIso && !L.isOut(p) ? `<button class="btn sm ghost" data-act="ateOut" data-date="${iso}" data-id="${p.id}">🍽️ Ate out</button>` : ""}<button class="btn sm ghost" data-act="swapPlan" data-id="${p.id}">${iso < tIso ? "Change" : L.tripRec(L.trip(d).start) ? "🔒 Change" : "Swap"}</button></div>`
            : `<button class="dc-add" data-act="planSlot" data-date="${iso}" data-slot="dinner">${I.plus}<span>Pick dinner</span></button>`}
        </article>`; }).join("")}</section>

      ${(() => {
        const slDays = days.filter((d) => L.needsSchoolLunch(U.iso(d)));
        if (!slDays.length) return "";
        return `<section class="card" style="margin-bottom:14px"><div class="card-head"><div class="h2"><span class="ico">🎒</span>Levi’s school lunches</div><span class="small muted">Tap a day for Levi to pick</span></div>
          <div class="tb-days">${slDays.map((d) => {
            const iso = U.iso(d), p = (plans[iso] || []).find((x) => x.slot === "school"), r = p && Store.get(p.recipe);
            return `<div class="tb-day ${U.sameDay(d, today) ? "today" : ""}"><div class="tb-dn"><span class="eyebrow">${U.dayName(d)}</span><b>${d.getDate()}</b></div>
              ${r ? `<button class="tb-meal" data-act="openPlan" data-id="${p.id}"><span>${r.emoji || "🎒"}</span><span class="tb-mt">${U.esc(r.name)}</span></button>` : `<button class="tb-meal empty" data-act="planSlot" data-date="${iso}" data-slot="school">${I.plus} Pick lunch</button>`}</div>`;
          }).join("")}</div></section>`;
      })()}
      <button class="more-toggle" data-act="mealsFull" aria-expanded="${mst.full}">${mst.full ? "▾" : "▸"} Full week: Breakfast, lunch &amp; snacks <span class="small muted">(${Object.values(plans).flat().filter((p) => p.slot !== "dinner").length} planned)</span></button>
      ${mst.full ? fullWeek(start, days, plans, today) : ""}`;
  });
  /* Eating-out KPI: this week, last 30 days, and the skipped dinners (groceries bought, food not cooked) */
  const outKpis = (mon) => {
    const tIso = U.iso(U.today()), wkEnd = U.iso(U.addDays(mon, 6)) < tIso ? U.iso(U.addDays(mon, 6)) : tIso;
    const wk = U.iso(mon) <= tIso ? L.outStats(U.iso(mon), wkEnd) : { dinners: 0, out: 0, skipped: 0 };
    const m30 = L.outStats(U.iso(U.addDays(U.today(), -29)), tIso);
    if (!m30.dinners) return "";
    const kpi = (e, l, v, sub, warn) => `<div class="card kpi ${warn ? "kpi-warn" : ""}"><div class="kpi-e" aria-hidden="true">${e}</div><div class="eyebrow">${l}</div><div class="kpi-v num">${v}</div><div class="small muted">${sub}</div></div>`;
    const top = Object.entries(m30.wastedRecipes.reduce((a, id) => ((a[id] = (a[id] || 0) + 1), a), {})).sort((a, b) => b[1] - a[1])[0];
    const topR = top && Store.get(top[0]);
    return `<div class="grid fit-kpis out-kpis">
      ${kpi("🍽️", U.iso(mon) === U.iso(L.tripStart(U.today())) ? "Ate out this week" : "Ate out that week", `${wk.out}<span class="kpi-of"> of ${wk.dinners}</span>`, !wk.dinners ? "Week hasn’t started" : wkEnd === U.iso(U.addDays(mon, 6)) ? "dinners" : "dinners so far")}
      ${kpi("📆", "Last 30 days", m30.pct + "%", `${m30.out} of ${m30.dinners} dinners out`)}
      ${kpi("🛒", "Bought, not cooked", m30.skipped, m30.skipped ? [m30.skippedOut ? `${m30.skippedOut} ate out` : "", m30.swapped ? `${m30.swapped} swapped` : ""].filter(Boolean).join(" · ") + " · 30 days" : "Nothing wasted. Nice!", m30.skipped >= 3)}
      ${kpi("🔁", "Most skipped", topR ? `<span style="font-size:20px">${topR.emoji || ""} ${U.esc(topR.name)}</span>` : "–", topR ? `${U.plural(top[1], "time")} in 30 days` : "Cook what you buy 👏")}
    </div>`;
  };
  /* The complete grid (all meals, drag & drop) lives behind “Breakfast, lunch & snacks” */
  const fullWeek = (mon, days, plans, today) => {
    const prepTasks = Store.all("prep", (t) => (t.date && t.date >= U.iso(mon) && t.date <= U.iso(days[6])) || t.week === U.iso(mon)).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    return `<div class="card" style="padding:16px;margin-bottom:var(--gap)">
        <div class="mweek" role="grid" aria-label="Meal plan">
          <div></div>${days.map((d) => `<div class="dh ${U.sameDay(d, today) ? "today" : ""}"><div class="eyebrow">${U.dayName(d)}</div><div class="d">${d.getDate()}</div></div>`).join("")}
          ${L.SLOTS.map(([slot, label, emoji]) => `<div class="rh">${emoji} ${label}</div>` + days.map((d) => {
            const iso = U.iso(d), p = (plans[iso] || []).find((x) => x.slot === slot), r = p && Store.get(p.recipe);
            if (slot === "school" && !L.needsSchoolLunch(iso) && !r) return `<div class="slot"><div class="empty" style="padding:12px;font-size:12px">—</div></div>`;
            return `<div class="slot" data-drop="${iso}|${slot}">${r ? `<button class="mcard" draggable="true" data-drag="${p.id}" data-act="openPlan" data-id="${p.id}" style="${r.g ? `--g:${r.g}` : ""}">
                <div class="ph">${photo(r)}</div><div class="tx"><div class="title">${U.esc(r.name)}</div><div class="tiny">${p.leftover ? "Leftovers" : L.servings(p) ? "Serves " + L.servings(p) : ""}</div></div>${r.fav ? `<span class="fav">❤️</span>` : ""}</button>`
              : `<button class="btn ghost" style="width:100%;height:100%;min-height:96px;color:var(--ink-3)" data-act="planSlot" data-date="${iso}" data-slot="${slot}" aria-label="Plan ${label} ${U.dayName(d, "long")}">${I.plus}</button>`}</div>`;
          }).join("")).join("")}
        </div>
        <p class="tiny faint" style="margin:10px 0 0">Drag a meal to another day to move it.</p>
        <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn sm" data-act="copyWeek">${I.copy} Copy last week</button><button class="btn sm soft" data-act="newPrep">${I.plus} Prep task</button>${prepTasks.length ? "" : `<button class="btn sm ghost" data-act="suggestPrep">Suggest prep</button>`}</div>
        ${prepTasks.length ? `<div class="list" style="margin-top:12px">${prepTasks.map((t) => `<div class="item ${t.done ? "done" : ""}"><input type="checkbox" class="check" ${t.done ? "checked" : ""} data-act="togglePrep" data-id="${t.id}" aria-label="${U.esc(t.title)}"><div class="grow"><div class="title">${U.esc(t.title)}</div><div class="small muted">${t.date ? U.relDay(U.parse(t.date)) : "Any day"}${t.mins ? ` · ${H.fmtMin(t.mins)}` : ""}</div></div><button class="btn sm icon ghost" data-act="editPrep" data-id="${t.id}" aria-label="Edit">${I.edit}</button></div>`).join("")}</div>` : ""}
      </div>`;
  };
  H.act("mealsTab", (el) => { mst.tab = el.dataset.t; H.render(); });
  H.act("mealWeek", (el) => { const d = +el.dataset.d; gst.monday = d ? U.addDays(gst.monday, 7 * d) : L.tripStart(U.today()); H.render(); });

  /* Drag & drop between slots (mouse + touch via pointer events) */
  let drag = null;
  document.addEventListener("dragstart", (e) => {
    const p = e.target.closest("[data-drag]"), r = e.target.closest("[data-dragrecipe]");
    if (!p && !r) return;
    drag = p ? { plan: p.dataset.drag } : { recipe: r.dataset.dragrecipe };
    e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", "x");
    (p || r).classList.add("dragging");
  });
  document.addEventListener("dragend", (e) => { ui.$$(".dragging").forEach((x) => x.classList.remove("dragging")); ui.$$(".drop").forEach((x) => x.classList.remove("drop")); });
  document.addEventListener("dragover", (e) => { const s = e.target.closest("[data-drop]"); if (!s || !drag) return; e.preventDefault(); ui.$$(".drop").forEach((x) => x !== s && x.classList.remove("drop")); s.classList.add("drop"); });
  document.addEventListener("drop", (e) => { const s = e.target.closest("[data-drop]"); if (!s || !drag) return; e.preventDefault(); dropOn(s.dataset.drop); drag = null; });
  // Touch drag: long-press a meal card, then drag
  let touch = null;
  document.addEventListener("touchstart", (e) => {
    const card = e.target.closest("[data-drag]"); if (!card) return;
    touch = { id: card.dataset.drag, card, t: setTimeout(() => { touch.active = true; card.classList.add("dragging"); navigator.vibrate && navigator.vibrate(10); }, 350) };
  }, { passive: true });
  document.addEventListener("touchmove", (e) => {
    if (!touch) return;
    if (!touch.active) { clearTimeout(touch.t); touch = null; return; }
    e.preventDefault();
    const t = e.touches[0], el = document.elementFromPoint(t.clientX, t.clientY), s = el && el.closest("[data-drop]");
    ui.$$(".drop").forEach((x) => x !== s && x.classList.remove("drop")); if (s) s.classList.add("drop"); touch.over = s;
  }, { passive: false });
  /* If iOS cancels the gesture (scroll, notification), reset so nothing stays stuck mid-drag. */
  document.addEventListener("touchcancel", () => { if (!touch) return; clearTimeout(touch.t); touch.card.classList.remove("dragging"); ui.$$(".drop").forEach((x) => x.classList.remove("drop")); touch = null; });
  /* Long-press opens the iOS context menu on images; suppress it on meal cards so drag works. */
  document.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-drag]")) e.preventDefault(); });
  document.addEventListener("touchend", (e) => {
    if (!touch) return; clearTimeout(touch.t);
    if (touch.active) { e.preventDefault(); touch.card.classList.remove("dragging"); if (touch.over) { drag = { plan: touch.id }; dropOn(touch.over.dataset.drop); drag = null; } ui.$$(".drop").forEach((x) => x.classList.remove("drop")); }
    touch = null;
  });
  const dropOn = async (key) => {
    const [date, slot] = key.split("|");
    const target = L.planFor(date).find((x) => x.slot === slot);
    const dp = drag.plan, dr = drag.recipe;
    if (dp) {
      const src = Store.get(dp); if (!src || (src.date === date && src.slot === slot)) return;
      if (src.leftover) { ui.toast("Leftovers follow their dinner. Move the dinner instead."); return; }
      /* Rearranging inside one shopping week only reshuffles groceries already bought, so no warning. */
      const sameTrip = L.trip(U.parse(src.date)).start === L.trip(U.parse(date)).start;
      if (!sameTrip && !(await H.orderedGuard([date, src.date]))) return;
      const a = { ...src }, b = target && { ...target };
      /* Find each dinner's leftover lunch before anything moves, so they can't be confused mid-swap */
      const leftOf = (d) => d && d.slot === "dinner" && L.planFor(U.iso(U.addDays(U.parse(d.date), 1))).find((x) => x.slot === "lunch" && x.leftover && x.recipe === d.recipe);
      const la = leftOf(a), lb = leftOf(b);
      if (target) Store.patch(target.id, { date: a.date, slot: a.slot });
      Store.patch(src.id, { date, slot });
      const follow = (left, dinner) => {
        if (!left) return;
        if (!dinner || dinner.slot !== "dinner") { Store.del(left.id); return; }
        const nd = U.iso(U.addDays(U.parse(dinner.date), 1));
        const clash = L.planFor(nd).find((x) => x.slot === "lunch" && x.id !== left.id && x.id !== (la && la.id) && x.id !== (lb && lb.id));
        if (clash && !clash.leftover) { Store.del(left.id); return; }   // never replace a lunch someone chose
        if (clash) Store.del(clash.id);
        Store.patch(left.id, { date: nd });
      };
      follow(la, Store.get(src.id)); if (target) follow(lb, Store.get(target.id));
      ui.toast((target ? "Swapped meals" : `Moved to ${U.dayName(U.parse(date), "long")}`) + (la || lb ? " · leftovers moved too" : ""));
    } else if (dr) {
      if (!(await H.orderedGuard(date))) return;
      const before = target && { ...target };
      if (target) Store.patch(target.id, { recipe: dr, demo: false }); else Store.put("plan", { date, slot, recipe: dr, cook: "family" });
      if (before && before.slot === "dinner" && !before.leftover) L.syncLeftovers(before, Store.get(before.id));
      ui.toast("Added to the plan");
    }
  };

  /* Pick a recipe for a slot */
  /* Leftovers default: a planned dinner becomes the next day's lunch unless a lunch is already chosen. */
  const autoLeftover = (dinner) => {
    if (!dinner || dinner.slot !== "dinner" || dinner.leftover || !dinner.recipe || dinner.recipe === L.OUT_ID || !Store.get(dinner.recipe)) return false;
    const nd = U.iso(U.addDays(U.parse(dinner.date), 1));
    if (L.planFor(nd).some((x) => x.slot === "lunch")) return false;
    Store.put("plan", { date: nd, slot: "lunch", recipe: dinner.recipe, leftover: true, cook: "family", auto: true });
    return true;
  };
  H.autoLeftover = autoLeftover;
  const mpDiets = new Set();   /* diet filters in the meal picker; stay on between picks until cleared */
  H.mealPick = ({ date, slot, planId }) => {
    const all = H.recipesList().filter((r) => !/^dinner out$/i.test(r.name) || slot === "dinner").sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name));
    const sl = L.SLOTS.find((x) => x[0] === slot);
    const cur = planId ? Store.get(planId) : L.planFor(date).find((x) => x.slot === slot);
    const past = date < U.iso(U.today());
    const s = ui.sheet({
      title: `${sl[1]} · ${U.fmtDate(U.parse(date), { weekday: "long", month: "short", day: "numeric" })}`, eyebrow: past && cur ? "What did you actually have?" : "", wide: true,
      body: `<input class="input big" id="rq" type="search" placeholder="Search recipes or ingredients…" style="margin-bottom:10px">
        <div class="frow" id="mpf" style="margin-bottom:12px"><button type="button" class="fchip" data-f="quick">⏱️ 30 min or less</button><button type="button" class="fchip" data-f="fav">❤️ Favorites</button><button type="button" class="fchip" data-f="all">Show all meals</button></div>
        <div class="frow mp-diets" id="mpd" role="group" aria-label="Diet filters"><span class="flbl">🥗 Diet</span>${((H.RB || {}).DIETS || []).map(([v, l, e]) => `<button type="button" class="fchip ${mpDiets.has(v) ? "on" : ""}" data-d="${v}" aria-pressed="${mpDiets.has(v)}">${e} ${l}</button>`).join("")}</div>
        <div class="mp-count small muted" id="mpc" aria-live="polite"></div>
        ${(() => {
          if (slot !== "lunch") return "";
          const prev = L.planFor(U.iso(U.addDays(U.parse(date), -1))).find((x) => x.slot === "dinner" && !x.leftover);
          const pr = prev && prev.recipe !== L.OUT_ID && Store.get(prev.recipe); if (!pr) return "";
          const isCur = cur && cur.leftover && cur.recipe === pr.id;
          return `<button type="button" class="lo-pick ${isCur ? "on" : ""}" data-leftover="${pr.id}" aria-pressed="${!!isCur}">
            <span class="lo-thumb">${ui.recipeThumb(pr)}</span>
            <span class="lo-tx"><span class="lo-k">🍱 Leftovers${isCur ? " · planned" : " · suggested"}</span><b>${U.esc(pr.name)}</b><span class="small muted">From ${prev.date === U.iso(U.today()) ? "tonight’s" : prev.date === U.iso(U.addDays(U.today(), -1)) ? "last night’s" : `${U.esc(U.dayName(U.parse(prev.date), "long"))}’s`} dinner · no extra groceries</span></span>
            <span class="lo-go">${isCur ? I.check : "Use"}</span></button>`;
        })()}
        ${slot === "dinner" && !(cur && L.isOut(cur)) ? `<button type="button" class="btn ateout-pick" data-ateout>🍽️ ${past ? "We ate out instead" : "We’re eating out"}</button>` : ""}
        <div class="field"><span class="lbl">Who’s cooking?</span>${ui.whoPicker("cook", (cur && cur.cook) || "family")}</div>
        <div id="rlist" class="grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px"></div>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn soft" data-new>${I.plus} New recipe</button></div>`,
      onMount: (el) => {
        const q = el.querySelector("#rq"), list = el.querySelector("#rlist");
        const f = new Set();
        el.querySelectorAll("#mpf [data-f]").forEach((b) => (b.onclick = () => { f.has(b.dataset.f) ? f.delete(b.dataset.f) : f.add(b.dataset.f); b.classList.toggle("on"); draw(); }));
        el.querySelectorAll("#mpd [data-d]").forEach((b) => (b.onclick = () => { const v = b.dataset.d; mpDiets.has(v) ? mpDiets.delete(v) : mpDiets.add(v); b.classList.toggle("on", mpDiets.has(v)); b.setAttribute("aria-pressed", mpDiets.has(v)); draw(); }));
        const draw = () => {
          const t = q.value.trim().toLowerCase();
          const matchTag = slot === "school" ? "school-lunch" : slot;
          const fits = (r) => (r.tags || []).includes(matchTag) || (slot === "dinner" && (r.tags || []).includes("side")) || (slot === "lunch" && (r.tags || []).includes("dinner"));
          const rs = all.filter((r) => {
            const m = H.recipeMeta ? H.recipeMeta(r) : { mins: 0 };
            if (t && !(r.name.toLowerCase().includes(t) || (r.ingredients || []).some((g) => (g.item || "").toLowerCase().includes(t)))) return false;
            if (!f.has("all") && !t && !fits(r)) return false;
            if (f.has("quick") && m.mins > 30) return false;
            if (f.has("fav") && !r.fav) return false;
            if (mpDiets.size && (r.id === L.OUT_ID || ![...mpDiets].every((d) => (m.diets || []).includes(d)))) return false;
            return true;
          });
          const lbl = [...mpDiets].map((d) => (((H.RB || {}).DIETS || []).find((x) => x[0] === d) || [, d])[1]).join(" + ");
          el.querySelector("#mpc").innerHTML = mpDiets.size ? `${U.plural(rs.length, "meal")} · ${U.esc(lbl)} <button type="button" class="link" data-cleard>Clear diet</button>` : "";
          const cd = el.querySelector("[data-cleard]"); if (cd) cd.onclick = () => { mpDiets.clear(); el.querySelectorAll("#mpd [data-d]").forEach((b) => { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); }); draw(); };
          const bySlot = rs.filter((r) => (r.tags || []).includes(matchTag)), rest = rs.filter((r) => !(r.tags || []).includes(matchTag));
          list.innerHTML = [...bySlot, ...rest].map((r) => `<button class="mcard" data-r="${r.id}" style="cursor:pointer;${r.g ? `--g:${r.g}` : ""}"><div class="ph" style="height:70px">${photo(r)}</div><div class="tx"><div class="title">${U.esc(r.name)}</div><div class="tiny">${r.prep + r.cook ? H.fmtMin(r.prep + r.cook) + " · " : ""}serves ${r.serves || "?"}</div></div>${r.fav ? '<span class="fav">❤️</span>' : ""}</button>`).join("") || `<div class="empty">No recipes match.</div>`;
          list.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
            if (slot === "dinner" && b.dataset.r === L.OUT_ID) { s.close(); H.markAteOut(date, planId); return; }
            const cook = el.querySelector("input[name=cook]").value || "family";
            const existing = planId ? Store.get(planId) : L.planFor(date).find((x) => x.slot === slot);
            const before = existing && { ...existing };
            if (existing) Store.patch(existing.id, { recipe: b.dataset.r, cook, demo: false, leftover: false, auto: true }); else Store.put("plan", { date, slot, recipe: b.dataset.r, cook, auto: true });
            let lo = before && before.slot === "dinner" && !before.leftover ? L.syncLeftovers(before, Store.get(before.id)) : null;
            if (slot === "dinner" && !lo && autoLeftover(L.planFor(date).find((x) => x.slot === "dinner"))) lo = "added";
            /* A rating belongs to what was actually eaten, so it moves with the change */
            const rt = slot === "dinner" && Store.get("rate_" + date);
            if (rt && rt.recipe !== b.dataset.r) Store.patch(rt.id, { recipe: b.dataset.r });
            s.close(); ui.toast(past ? `${U.relDay(U.parse(date)) === "Yesterday" ? "Yesterday’s" : U.dayName(U.parse(date), "long") + "’s"} meal updated${lo === "updated" ? " · leftover lunch too" : ""}` : lo === "updated" ? "Meal planned · tomorrow’s leftover lunch updated" : lo === "added" ? "Dinner planned · 🍱 leftovers set for tomorrow’s lunch" : "Meal planned");
          }));
        };
        q.addEventListener("input", draw); draw();
        const ao = el.querySelector("[data-ateout]"); if (ao) ao.onclick = () => { s.close(); H.markAteOut(date, planId); };
        const lo = el.querySelector("[data-leftover]"); if (lo) lo.onclick = () => {
          const rid = lo.dataset.leftover, existing = planId ? Store.get(planId) : L.planFor(date).find((x) => x.slot === slot);
          if (existing) Store.patch(existing.id, { recipe: rid, leftover: true, cook: "family", demo: false, auto: true });
          else Store.put("plan", { date, slot, recipe: rid, leftover: true, cook: "family", auto: true });
          s.close(); ui.toast(`🍱 Leftovers for lunch: ${(Store.get(rid) || {}).name || ""}`);
        };
        el.querySelector("[data-new]").onclick = () => { s.close(); H.recipeForm({ tags: [slot] }, { date, slot }); };
      },
    });
  };
  H.act("planSlot", (el) => H.mealPick({ date: el.dataset.date, slot: el.dataset.slot }));

  /* We ate out instead. Remembers what was planned and whether its groceries were already bought (the waste KPI). */
  const ensureOut = () => Store.get(L.OUT_ID) || Store.put("recipe", { id: L.OUT_ID, name: "Dinner out", emoji: "🍽️", serves: 4, prep: 0, cook: 0, tags: ["dinner"], ingredients: [], steps: "No cooking tonight. Enjoy!" });
  H.markAteOut = (date, planId) => {
    ensureOut();
    const existing = planId ? Store.get(planId) : L.planFor(date).find((x) => x.slot === "dinner");
    if (existing && L.isOut(existing)) return;
    const before = existing && { ...existing };
    const bought = !!(before && before.recipe && L.tripRec(L.trip(U.parse(date)).start) && L.inOrder(before));
    const ateOut = { at: Date.now(), wasted: before ? before.recipe : null, bought };
    const rec = existing ? Store.patch(existing.id, { recipe: L.OUT_ID, cook: "family", leftover: false, ateOut })
      : Store.put("plan", { date, slot: "dinner", recipe: L.OUT_ID, cook: "family", ateOut });
    const lo = before && !before.leftover ? L.syncLeftovers(before, null) : null;
    const rt = Store.get("rate_" + date); if (rt) Store.patch(rt.id, { recipe: L.OUT_ID }); // stops counting toward the skipped recipe's stars
    const was = before && Store.get(before.recipe);
    ui.toast(`Marked as ate out${was ? ` (instead of ${was.name})` : ""}${lo === "removed" ? " · leftover lunch removed" : ""}`, {
      ms: 6000,
      undo: () => {
        if (before) { Store.put("plan", Object.assign({}, before, { ateOut: null })); }
        else Store.del(rec.id);
      },
    });
  };
  H.act("groceriesUsed", async (el, e) => {
    e && e.stopPropagation && e.stopPropagation();
    const p = Store.get(el.dataset.id), w = p && Store.get(L.skippedRecipe(p)); if (!p) return;
    if (!(await ui.confirm(`Did you use the ${w ? w.name.toLowerCase() : "groceries"} groceries anyway?`, { ok: "Yes, we used them", danger: false, detail: "Maybe you cooked it on another night or used the ingredients for something else. It won’t count as wasted." }))) return;
    Store.patch(p.id, { groceriesUsed: true });
    ui.toast("Got it. Not counted as wasted", { undo: () => Store.patch(p.id, { groceriesUsed: false }) });
  });
  H.act("ateOut", (el, e) => { e && e.stopPropagation && e.stopPropagation(); H.markAteOut(el.dataset.date, el.dataset.id); });

  /* Plan detail: recipe + actions */
  H.act("openPlan", (el, e) => {
    if (drag) return;
    const p = Store.get(el.dataset.id), r = p && Store.get(p.recipe); if (!r) return;
    const sl = L.SLOTS.find((x) => x[0] === p.slot);
    const s = ui.sheet({
      title: r.name, eyebrow: `${sl[1]} · ${U.fmtDate(U.parse(p.date), { weekday: "long", month: "short", day: "numeric" })}`, wide: true,
      body: `<div class="recipe-ph" style="${r.g ? `--g:${r.g}` : ""}">${photo(r, true)}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:16px">${r.prep ? `<span class="chip">⏱️ Prep ${r.prep} min</span>` : ""}${r.cook ? `<span class="chip">🔥 Cook ${r.cook} min</span>` : ""}<span class="chip">🍽️ ${p.leftover ? `Leftovers for ${L.leftoverServings(p)}` : L.servings(p) ? `Cooking for ${L.servings(p)}${p.slot === "dinner" && L.servings(p) > L.diners(p.date, p.slot).length ? " (includes tomorrow’s lunch)" : ""}` : `Serves ${r.serves || "?"}`}</span>${p.cook && p.cook !== "family" ? ui.pchip(p.cook, "👩‍🍳 " + (H.member(p.cook) || {}).name) : ""}${ui.demo(r)}</div>
        <div class="grid" style="grid-template-columns:1fr 1.3fr;gap:20px">
          <div><div class="h3" style="margin-bottom:8px">Ingredients</div>${(r.ingredients || []).length ? `<ul style="margin:0;padding-left:18px;line-height:1.9">${r.ingredients.map((g) => { const sv = L.servings(p), k = sv && r.serves && g.q != null ? sv / r.serves : 1; return `<li>${U.esc(L.qtyText(g.q != null ? Math.round(g.q * k * 4) / 4 : null, g.unit))} ${U.esc(g.item)}</li>`; }).join("")}${p.leftover ? `<li class="faint">Reheat from last night</li>` : ""}</ul>` : `<p class="faint">None listed.</p>`}</div>
          <div><div class="h3" style="margin-bottom:8px">Steps</div>${r.steps ? `<ol style="margin:0;padding-left:20px;line-height:1.7">${r.steps.split("\n").filter(Boolean).map((x) => `<li style="margin-bottom:6px">${U.esc(x)}</li>`).join("")}</ol>` : `<p class="faint">No steps yet.</p>`}
            ${p.notes || r.notes ? `<div class="h3" style="margin:14px 0 6px">Notes</div><p class="muted">${U.esc(p.notes || r.notes)}</p>` : ""}
            ${p.slot === "dinner" && !p.leftover && p.date <= U.iso(U.today()) && H.rateBlock ? `<div class="h3" style="margin:14px 0 6px">How was it? ⭐</div><div data-rate-live="${p.date}">${H.rateBlock(p.date, { compact: true })}</div>` : ""}</div>
        </div>`,
      foot: `<button class="btn danger" data-a="remove">${I.trash} Remove</button><div class="r"><button class="btn" data-a="fav">${r.fav ? I.heartFill : I.heart} ${r.fav ? "Favorite" : "Save favorite"}</button><button class="btn" data-a="dup">${I.copy} Duplicate</button>${p.slot === "dinner" && !p.leftover && p.date <= U.iso(U.today()) && !L.isOut(p) ? `<button class="btn" data-a="out">🍽️ Ate out</button>` : ""}<button class="btn" data-a="swap">Change</button><button class="btn primary" data-a="edit">${I.edit} Edit recipe</button></div>`,
      onMount: (el2) => el2.querySelectorAll("[data-a]").forEach((b) => (b.onclick = async () => {
        const a = b.dataset.a; s.close();
        if ((a === "remove" || a === "swap") && !(await H.orderedGuard(p.date))) return;
        if (a === "remove") {
          const before = { ...p };
          ui.softDelete(p.id, "Meal removed");
          if (before.slot === "dinner" && !before.leftover) L.syncLeftovers(before, null);
        }
        if (a === "fav") { Store.patch(r.id, { fav: !r.fav }); ui.toast(r.fav ? "Removed from favorites" : "Saved to favorites ❤️"); }
        if (a === "swap") H.mealPick({ date: p.date, slot: p.slot, planId: p.id });
        if (a === "out") H.markAteOut(p.date, p.id);
        if (a === "edit") H.recipeForm(r);
        if (a === "dup") dupPlan(p);
      })),
    });
  });
  const dupPlan = (p) => {
    const mon = U.monday(U.parse(p.date));
    ui.sheet({
      title: "Duplicate to…", body: `<div class="pick text" data-pick="d" data-multi="1"><input type="hidden" name="d" value="">${[...Array(7)].map((_, i) => { const d = U.addDays(mon, i); return `<button type="button" data-v="${U.iso(d)}">${U.dayName(d)} ${d.getDate()}</button>`; }).join("")}</div>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-go>Duplicate</button></div>`,
      onMount: (el, s) => el.querySelector("[data-go]").onclick = () => {
        const ds = el.querySelector("input[name=d]").value.split(",").filter(Boolean);
        ds.forEach((date) => { const t = L.planFor(date).find((x) => x.slot === p.slot); if (t) Store.patch(t.id, { recipe: p.recipe, cook: p.cook, demo: false }); else Store.put("plan", { date, slot: p.slot, recipe: p.recipe, cook: p.cook }); });
        s.close(); ui.toast(`Copied to ${U.plural(ds.length, "day")}`);
      },
    });
  };
  H.act("copyWeek", async () => {
    if (!(await H.orderedGuard(U.iso(gst.monday)))) return;
    const prev = U.addDays(mst.monday, -7), src = Object.values(L.planWeek(prev)).flat();
    if (!src.length) { ui.toast("Last week has no meals to copy"); return; }
    if (Object.values(L.planWeek(mst.monday)).flat().length && !(await ui.confirm("Replace this week’s meals with last week’s?", { ok: "Replace", danger: false }))) return;
    Object.values(L.planWeek(mst.monday)).flat().forEach((p) => Store.del(p.id));
    src.forEach((p) => Store.put("plan", { date: U.iso(U.addDays(U.parse(p.date), 7)), slot: p.slot, recipe: p.recipe, cook: p.cook }));
    ui.toast(`Copied ${src.length} meals`);
  });

  /* Recipe box */
  /* ---------- Family recipe book: search + filters (time, meal, diet) ---------- */
  const rbs = { q: "", time: 0, meal: "", diets: new Set(), fav: false, top: false, more: false, sort: "best", sel: false, picked: new Set() };
  const RBX = () => H.RB || { DIETS: [], TIME: [] };
  /* Fill in diets for recipes that don't have them (menu recipes, family additions) */
  const totalMin = (r) => (r.prep || 0) + (r.cook || 0);
  /* Keto = low-carb plus none of the starchy veg / sweet sauces / regular milk that low-carb still allows. A best guess from ingredients. */
  const NOT_KETO = /carrot|\bpeas?\b|beet|parsnip|butternut|acorn squash|plantain|ketchup|bbq sauce|barbecue sauce|teriyaki|hoisin|sweet chili|\bjam\b|jelly|syrup|\bdates?\b|raisin|cranberr|\bmilk\b|\byogurt\b/;
  const ketoOk = (items) => !!items && !NOT_KETO.test(items.replace(/(almond|coconut|cashew|oat|soy) milk|greek yogurt|sugar[- ]free|keto[- ]friendly [a-z ]*sugar/g, ""));
  const dietsOf = (r) => {
    const items = (r.ingredients || []).map((g) => (g.item || "").toLowerCase()).join(" | ");
    if (r.diets) return r.dietsSet || r.diets.includes("keto") || !r.diets.includes("low-carb") || !ketoOk(items) ? r.diets : [...r.diets, "keto"];
    const out = [];
    const meat = /chicken|turkey|beef|steak|pork|ham|sausage|bacon|salmon|cod|shrimp|fish|tuna|meat/.test(items);
    const gluten = /bread|bun|tortilla|pasta|spaghetti|penne|ziti|orzo|linguine|macaroni|rotini|flour|crust|breadcrumb|panko|wonton|cracker|soy sauce|brioche|challah|noodle/.test(items) && !/gluten-free|corn tortilla|coconut aminos/.test(items);
    const dairy = /cheese|milk|cream|butter|yogurt|parmesan|mozzarella|feta|ricotta|cheddar/.test(items) && !/almond milk|coconut milk/.test(items);
    const carbs = /pasta|spaghetti|rice|potato|bread|bun|tortilla|oats|quinoa|flour|sugar|maple|honey|banana|apple|grape|mango|corn|bean|lentil|chickpea|hummus|crust|noodle|orzo|couscous|cracker|granola|juice|chips|pizza/.test(items);
    if (!carbs) out.push("low-carb"); if (!carbs && ketoOk(items)) out.push("keto"); if (!gluten) out.push("gluten-free"); if (!dairy) out.push("dairy-free");
    if (!meat && items) out.push("vegetarian");
    if (/chicken|turkey|beef|steak|pork|salmon|cod|shrimp|eggs|greek yogurt|cottage/.test(items) && meat !== false) out.push("high-protein");
    if ((r.tags || []).includes("kid-favorite")) out.push("kid-friendly");
    return out;
  };
  H.recipeMeta = (r) => ({ diets: dietsOf(r), mins: totalMin(r) });
  /* One card per recipe: hide leftover starter samples that duplicate a real recipe */
  H.recipesList = () => { const all = Store.all("recipe"), real = new Set(all.filter((r) => !r.demo).map((r) => r.name.toLowerCase())); return all.filter((r) => !(r.demo && real.has(r.name.toLowerCase()))); };
  /* 90 → "1 hr 30 min", 120 → "2 hr", 45 → "45 min" */
  const fmtMin = (m) => { m = Math.round(m || 0); const h = Math.floor(m / 60), r = m % 60; return h ? `${h} hr${r ? ` ${r} min` : ""}` : `${r} min`; };
  H.fmtMin = fmtMin;
  const recipeBox = () => {
    const X = RBX(), q = rbs.q.trim().toLowerCase();
    const all = H.recipesList().filter((r) => !/^dinner out$/i.test(r.name));
    const list = all.filter((r) => {
      const m = H.recipeMeta(r);
      if (q && !(r.name.toLowerCase().includes(q) || (r.ingredients || []).some((g) => (g.item || "").toLowerCase().includes(q)))) return false;
      if (rbs.time && (rbs.time === 9999 ? m.mins <= 60 : m.mins > rbs.time)) return false;
      if (rbs.meal && !(r.tags || []).includes(rbs.meal)) return false;
      if (rbs.fav && !r.fav) return false;
      if (rbs.top && !(H.recipeRating && H.recipeRating(r.id).avg >= 4)) return false;
      for (const d of rbs.diets) if (!m.diets.includes(d)) return false;
      return true;
    }).sort((a, b) => {
      if (rbs.sort === "az") return a.name.localeCompare(b.name);
      if (rbs.sort === "quick") return (H.recipeMeta(a).mins || 999) - (H.recipeMeta(b).mins || 999) || a.name.localeCompare(b.name);
      const ra = H.recipeRating ? H.recipeRating(a.id).avg : 0, rb = H.recipeRating ? H.recipeRating(b.id).avg : 0;
      return (rbs.top ? rb - ra : 0) || (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || rb - ra || (b.photo ? 1 : 0) - (a.photo ? 1 : 0) || (b.source ? 1 : 0) - (a.source ? 1 : 0) || a.name.localeCompare(b.name);
    });
    const advCount = (rbs.time ? 1 : 0) + rbs.diets.size;
    const active = advCount || rbs.meal || rbs.fav || rbs.top || q;
    const chip = (act, val, label, on) => `<button class="fchip ${on ? "on" : ""}" data-act="${act}" data-v="${val}" aria-pressed="${!!on}">${label}</button>`;
    const showFilters = rbs.more || advCount > 0;
    return `<div class="rb">
      <div class="rb-bar">
        <div class="rb-search"><input class="input big" id="rbq" type="search" placeholder="Search recipes or ingredients… (chicken, sweet potato)" value="${U.esc(rbs.q)}" aria-label="Search recipes">${q ? `<button class="rb-search-clear" data-act="rbClearQ" aria-label="Clear search">×</button>` : ""}</div>
        <button class="rb-filter-btn ${showFilters ? "on" : ""}" data-act="rbMore" aria-expanded="${showFilters}">🎛️ Filters${advCount ? `<span class="rb-badge">${advCount}</span>` : ""}</button>
      </div>
      <div class="rb-quick">
        ${chip("rbAll", 1, "All", !rbs.meal && !rbs.fav && !rbs.top)}
        ${[["dinner", "Dinner"], ["breakfast", "Breakfast"], ["lunch", "Lunch"], ["school-lunch", "🎒 School lunch"], ["soup", "Soups"], ["side", "Sides"], ["snack", "Snacks"], ["dessert", "🍰 Desserts"]].map(([v, l]) => chip("rbMeal", v, l, rbs.meal === v)).join("")}
        ${chip("rbFav", 1, "❤️ Favorites", rbs.fav)}
        ${chip("rbTop", 1, "⭐ 4+ stars", rbs.top)}
      </div>
      ${showFilters ? `<div class="rb-filters">
        <div class="frow"><span class="flbl">⏱️ Time</span>${X.TIME.map(([v, l]) => chip("rbTime", v, l, rbs.time === v)).join("")}</div>
        <div class="frow"><span class="flbl">🥗 Diet</span>${X.DIETS.map(([v, l, e]) => chip("rbDiet", v, `${e} ${l}`, rbs.diets.has(v))).join("")}</div>
      </div>` : ""}
      <div class="rb-count">
        <div class="rb-count-l"><b>${rbs.sel ? `${rbs.picked.size} selected` : U.plural(list.length, "recipe")}</b>${rbs.sel ? `<button class="link" data-act="rbSelAll">${list.length && list.every((r) => rbs.picked.has(r.id)) ? "Clear selection" : `Select all ${list.length}`}</button>` : active ? ` <button class="link" data-act="rbClear">Clear filters</button>` : ""}</div>
        <button class="btn sm ${rbs.sel ? "primary" : ""} rb-selbtn" data-act="rbSel" aria-pressed="${rbs.sel}">${rbs.sel ? "Done" : "Select"}</button>
        <div class="rb-sort" role="group" aria-label="Sort recipes">${[["best", "Best"], ["az", "A–Z"], ["quick", "Quickest"]].map(([k, l]) => `<button class="${rbs.sort === k ? "on" : ""}" data-act="rbSort" data-v="${k}">${l}</button>`).join("")}</div>
      </div>
      ${list.length ? `<div class="rb-grid">${list.map((r) => { const m = H.recipeMeta(r); const on = rbs.picked.has(r.id); return `<div class="rcard-w ${rbs.sel ? "selecting" : ""} ${on ? "picked" : ""}"><button class="rcard" data-act="${rbs.sel ? "rbPick" : "viewRecipe"}" data-id="${r.id}" ${rbs.sel ? `role="checkbox" aria-checked="${on}"` : ""}>${rbs.sel ? `<span class="rc-check" aria-hidden="true">${on ? I.check : ""}</span>` : ""}
        <div class="rc-ph ${r.photo ? "has-photo" : ""}" style="${r.g ? `--g:${r.g}` : ""}">${photo(r)}${r.fav ? `<span class="rc-fav">❤️</span>` : ""}${r.source && /family/i.test(r.source) ? `<span class="rc-fam">Family</span>` : ""}</div>
        <div class="rc-tx"><div class="rc-t">${U.esc(r.name)}</div>
          ${(() => { const rr = H.recipeRating ? H.recipeRating(r.id) : { avg: 0 }; return rr.avg ? `<div class="rc-stars" aria-label="Family rating ${rr.avg} of 5">${"★".repeat(Math.round(rr.avg))}<span class="faint">${"★".repeat(5 - Math.round(rr.avg))}</span> <b>${rr.avg.toFixed(1)}</b> <span class="small muted">· ${U.plural(rr.nights, "night")}</span></div>` : ""; })()}<div class="rc-m"><span>⏱️ ${fmtMin(m.mins)}</span><span>👥 ${r.serves || "?"}</span></div>
          ${m.diets.length ? `<div class="rc-d">${m.diets.slice(0, 3).map((d) => { const x = X.DIETS.find((y) => y[0] === d); return x ? `<span title="${x[1]}">${x[2]} ${x[1]}</span>` : ""; }).join("")}</div>` : ""}</div></button>${rbs.sel ? "" : `<button class="rc-del" data-act="deleteRecipe" data-id="${r.id}" aria-label="Delete ${U.esc(r.name)}" title="Delete recipe">${I.trash}</button>`}</div>`; }).join("")}</div>`
      : `<div class="card empty" style="padding:40px"><div class="art">🔎</div>No recipes match. <button class="link" data-act="rbClear">Clear filters</button></div>`}
      ${rbs.sel ? `<div class="rb-selbar" role="toolbar" aria-label="Selected recipes"><span class="rb-sel-n"><b>${rbs.picked.size}</b> selected</span><button class="btn" data-act="rbSel">Cancel</button><button class="btn danger" data-act="rbDelPicked" ${rbs.picked.size ? "" : "disabled"}>${I.trash} Delete${rbs.picked.size ? ` ${rbs.picked.size}` : ""}</button></div>` : ""}
    </div>`;
  };
  const toggle = (k, v) => { rbs[k] = rbs[k] === v ? (typeof v === "number" ? 0 : "") : v; H.render(); };
  H.act("rbTime", (el) => toggle("time", +el.dataset.v));
  H.act("rbMeal", (el) => toggle("meal", el.dataset.v));
  H.act("rbAll", () => { rbs.meal = ""; rbs.fav = false; rbs.top = false; H.render(); });
  H.act("rbFav", () => { rbs.fav = !rbs.fav; H.render(); });
  H.act("rbTop", () => { rbs.top = !rbs.top; H.render(); });
  H.act("rbDiet", (el) => { const v = el.dataset.v; rbs.diets.has(v) ? rbs.diets.delete(v) : rbs.diets.add(v); H.render(); });
  H.act("rbMore", () => { rbs.more = !rbs.more; H.render(); });
  H.act("rbSort", (el) => { rbs.sort = el.dataset.v; H.render(); });
  H.act("rbClearQ", () => { rbs.q = ""; H.render(); });
  H.act("rbClear", () => { Object.assign(rbs, { q: "", time: 0, meal: "", fav: false, top: false }); rbs.diets.clear(); H.render(); });
  document.addEventListener("input", (e) => { if (e.target.id !== "rbq") return; rbs.q = e.target.value; const pos = e.target.selectionStart; clearTimeout(rbs._t); rbs._t = setTimeout(() => { H.render(); const n = document.getElementById("rbq"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 250); });

  /* Delete a recipe (book card or Edit screen): confirm first; Undo brings back the recipe AND its planned meals */
  H.deleteRecipe = async (r) => {
    if (!r) return false;
    const today = U.iso(U.today()), plans = Store.all("plan", (p) => p.recipe === r.id);
    const upcoming = plans.filter((p) => p.date >= today).length, past = plans.length - upcoming;
    const detail = [upcoming ? `It’s on the meal plan ${U.plural(upcoming, "time")} from today on. Those days will be empty.` : "",
      past ? `${U.plural(past, "past meal")} and ${past === 1 ? "its rating" : "their ratings"} will be removed too.` : "",
      (r.tags || []).includes("school-lunch") ? "It’s also one of Levi’s school-lunch choices." : ""].filter(Boolean).join(" ") || "You can undo this right after.";
    if (!(await ui.confirm(`Delete “${r.name}”?`, { ok: "Delete recipe", detail }))) return false;
    const snaps = plans.map((p) => Store.del(p.id)).filter(Boolean), snap = Store.del(r.id);
    if (snap) ui.toast("Recipe deleted", { undo: () => { Store.restore(snap); snaps.forEach((x) => Store.restore(x)); } });
    return true;
  };
  H.act("deleteRecipe", (el) => H.deleteRecipe(Store.get(el.dataset.id)));
  /* Multi-select delete: Select → tap cards → Delete N → one confirm → one Undo for everything */
  H.act("rbSel", () => { rbs.sel = !rbs.sel; rbs.picked.clear(); H.render(); });
  H.act("rbPick", (el) => { const id = el.dataset.id; rbs.picked.has(id) ? rbs.picked.delete(id) : rbs.picked.add(id); H.render(); });
  H.act("rbSelAll", () => {
    const shown = [...document.querySelectorAll(".rb-grid [data-act=rbPick]")].map((b) => b.dataset.id);
    const all = shown.length && shown.every((id) => rbs.picked.has(id));
    shown.forEach((id) => (all ? rbs.picked.delete(id) : rbs.picked.add(id))); H.render();
  });
  H.act("rbDelPicked", async () => {
    const recs = [...rbs.picked].map((id) => Store.get(id)).filter(Boolean); if (!recs.length) return;
    const today = U.iso(U.today()), ids = new Set(recs.map((r) => r.id)), plans = Store.all("plan", (p) => ids.has(p.recipe));
    const upcoming = plans.filter((p) => p.date >= today).length, past = plans.length - upcoming, lunch = recs.filter((r) => (r.tags || []).includes("school-lunch")).length;
    const names = recs.slice(0, 4).map((r) => r.name).join(", ") + (recs.length > 4 ? ` and ${recs.length - 4} more` : "");
    const detail = [names + ".", upcoming ? `${U.plural(upcoming, "planned day")} from today on will be empty.` : "", past ? `${U.plural(past, "past meal")} and ${past === 1 ? "its rating" : "their ratings"} go too.` : "",
      lunch ? (lunch === 1 ? "1 is one of Levi’s school-lunch choices." : `${lunch} are Levi’s school-lunch choices.`) : ""].filter(Boolean).join(" ");
    if (!(await ui.confirm(`Delete ${U.plural(recs.length, "recipe")}?`, { ok: `Delete ${recs.length}`, detail }))) return;
    const snaps = [...plans.map((p) => Store.del(p.id)), ...recs.map((r) => Store.del(r.id))].filter(Boolean);
    rbs.sel = false; rbs.picked.clear(); H.render();
    ui.toast(`${U.plural(recs.length, "recipe")} deleted`, { undo: () => snaps.forEach((x) => Store.restore(x)), ms: 8000 });
  });

  /* Read-only recipe card with big type; Edit / Add to a day / Favorite */
  H.act("viewRecipe", (el) => {
    const r = Store.get(el.dataset.id); if (!r) return; const m = H.recipeMeta(r), X = RBX();
    const steps = (r.steps || "").split("\n").filter(Boolean);
    const s = ui.sheet({ title: `${r.emoji || "🍽️"} ${U.esc(r.name)}`, eyebrow: r.source ? U.esc(r.source) : "Recipe book", wide: true,
      body: `${(() => { const rr = H.recipeRating ? H.recipeRating(r.id) : { avg: 0 }, pics = H.recipePhotos ? H.recipePhotos(r.id) : [];
          const hero = r.photo ? `<div class="rv-hero"><img src="${U.esc(r.photo)}" alt=""></div>` : "";
          const gal = pics.length ? `<div class="rv-gal">${pics.slice(0, 8).map((x) => `<figure><img src="${U.esc(x.photo)}" alt=""><figcaption>${U.fmtDate(U.parse(x.date), { month: "short", day: "numeric" })}</figcaption></figure>`).join("")}</div>` : "";
          const stars = `<div class="rv-rate">${rr.avg ? `<span class="rv-big">★ ${rr.avg.toFixed(1)}</span><span class="muted">family rating · ${U.plural(rr.nights, "night")}</span>` : `<span class="muted">Not rated yet</span>`}<button class="btn sm" data-act="rateRecipe" data-id="${r.id}" style="margin-left:auto">★ Rate it</button></div>`;
          const cm = H.recipeComments ? H.recipeComments(r.id).slice(0, 6) : [];
          const cmts = cm.length ? `<div class="rv-cmts"><div class="h3" style="margin-bottom:6px">💬 Family comments</div>${cm.map((c) => { const who = H.member(c.who); return `<div class="rv-cmt">${ui.avatar(who, 26)}<div><div class="small muted">${U.esc((who && who.name) || "")} · ${U.fmtDate(U.parse(c.date), { month: "short", day: "numeric" })}${c.score ? ` · ★ ${c.score.toFixed(1)}` : ""}</div><div>${U.esc(c.text)}</div></div></div>`; }).join("")}</div>` : "";
          return hero + stars + cmts + gal; })()}
        <div class="rv-meta"><span class="chip">⏱️ ${fmtMin(m.mins)}${r.prep && r.cook ? ` (${fmtMin(r.prep)} prep + ${fmtMin(r.cook)} cook)` : ""}</span><span class="chip">👥 Serves ${r.serves || "?"}</span>${m.diets.map((d) => { const x = X.DIETS.find((y) => y[0] === d); return x ? `<span class="chip">${x[2]} ${x[1]}</span>` : ""; }).join("")}</div>
        <div class="rv">
          <div><div class="h3">Ingredients</div><ul class="rv-ing">${(r.ingredients || []).map((g) => `<li><b>${U.esc(L.qtyText(g.q, g.unit))}</b> ${U.esc(g.item)}</li>`).join("") || "<li class='muted'>None listed</li>"}</ul></div>
          <div><div class="h3">Steps</div><ol class="rv-steps">${steps.map((x) => `<li>${U.esc(x)}</li>`).join("") || "<li class='muted'>No steps yet</li>"}</ol>
            ${r.notes ? `<div class="rv-note">💡 ${U.esc(r.notes)}</div>` : ""}</div>
        </div>`,
      foot: `<button class="btn" data-a="edit">${I.edit} Edit</button><label class="btn">${I.upload} ${r.photo ? "Change photo" : "Add photo"}<input type="file" accept="image/*" hidden data-change="recipePhoto" data-id="${r.id}"></label><div class="r"><button class="btn" data-a="fav">${r.fav ? "❤️ Favorite" : "🤍 Favorite"}</button><button class="btn primary" data-a="plan">${I.plus} Add to a day</button></div>`,
      onMount: (el2) => el2.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
        const a = b.dataset.a; s.close();
        if (a === "edit") H.recipeForm(r);
        if (a === "fav") { Store.patch(r.id, { fav: !r.fav }); ui.toast(r.fav ? "Removed from favorites" : "Saved to favorites ❤️"); }
        if (a === "plan") planRecipe(r);
      })) });
  });
  /* Pick a day + meal for a recipe (respects ordered weeks) */
  const planRecipe = (r) => {
    const start = gst.monday, slot0 = (r.tags || []).find((t) => ["breakfast", "lunch", "dinner", "snack"].includes(t)) || "dinner";
    ui.sheet({ title: `Add “${U.esc(r.name)}”`, eyebrow: "Pick a day",
      body: `<div class="field"><span class="lbl">Meal</span>${ui.textPicker("slot", slot0, L.SLOTS.map(([k, l, e]) => [k, `${e} ${l}`]))}</div>
        <div class="field"><span class="lbl">Day <span class="faint">(${U.fmtDate(start, { month: "short", day: "numeric" })} – ${U.fmtDate(U.addDays(start, 13), { month: "short", day: "numeric" })})</span></span>
        <div class="pick text daypick" data-pick="day" data-multi="0"><input type="hidden" name="day" value="">${[...Array(14)].map((_, i) => { const d = U.addDays(start, i); return `<button type="button" data-v="${U.iso(d)}">${U.dayName(d)}<br><b>${d.getDate()}</b></button>`; }).join("")}</div></div>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-go>Add</button></div>`,
      onMount: (el, sh) => el.querySelector("[data-go]").onclick = async () => {
        const date = el.querySelector("input[name=day]").value, slot = el.querySelector("input[name=slot]").value || slot0;
        if (!date) { ui.toast("Pick a day"); return; }
        if (!(await H.orderedGuard(date))) return;
        const ex = L.planFor(date).find((x) => x.slot === slot);
        const before = ex && { ...ex };
        if (ex) Store.patch(ex.id, { recipe: r.id, leftover: false, auto: true }); else Store.put("plan", { date, slot, recipe: r.id, cook: "family", auto: true });
        const synced = before && before.slot === "dinner" && !before.leftover ? L.syncLeftovers(before, Store.get(before.id)) : null;
        if (slot === "dinner" && !synced) autoLeftover(L.planFor(date).find((x) => x.slot === "dinner"));
        sh.close(); ui.toast(`Added to ${U.dayName(U.parse(date), "long")}`);
      } });
  };

  H.act("editRecipe", (el) => H.recipeForm(Store.get(el.dataset.id)));
  H.act("newRecipe", () => H.recipeForm({}));

  /* Recipe form + Paste-from-Claude / website importer */
  /* Any duration → minutes: 45, "45 min", "1 HR 30 MINS", "1h30m", "1.5 hours", "PT1H30M" */
  const toMin = (v) => {
    if (typeof v === "number") return Math.max(0, Math.round(v));
    const s = String(v || "").toLowerCase().trim(); if (!s) return 0;
    const iso = s.match(/^p(?:(\d+)d)?(?:t(?:(\d+)h)?(?:(\d+)m)?)?$/);
    if (iso) return (+iso[1] || 0) * 1440 + (+iso[2] || 0) * 60 + (+iso[3] || 0);
    const h = s.match(/([\d.]+)\s*(?:hours?|hrs?|h)(?![a-z])/), m = s.match(/(\d+)\s*(?:minutes?|mins?|m)(?![a-z])/);
    if (!h && !m) { const n = parseFloat(s); return isNaN(n) ? 0 : Math.round(n); }
    return Math.round((h ? +h[1] * 60 : 0) + (m ? +m[1] : 0));
  };
  /* Food icons, grouped: breakfast · drinks · mains · meat & fish · veggies · fruit · desserts */
  const EMO = ["🍽️", "🍳", "🥞", "🧇", "🥓", "🥚", "🥯", "🥐", "🍞", "🥖", "🧀", "🥣", "🥛", "☕", "🍵", "🧃", "🥤", "🧋",
    "🥗", "🥪", "🌯", "🌮", "🫔", "🍔", "🌭", "🍕", "🍟", "🥙", "🧆", "🍝", "🍜", "🍲", "🥘", "🍛", "🍚", "🍙", "🍱", "🍣", "🥟", "🥡", "🍤", "🫕",
    "🍗", "🍖", "🥩", "🦃", "🐖", "🐄", "🐔", "🐟", "🐠", "🦐", "🦀", "🦞",
    "🥦", "🥕", "🌽", "🥔", "🍠", "🍅", "🫑", "🌶️", "🥒", "🥬", "🧅", "🧄", "🍄", "🫘", "🥜", "🫛", "🥑", "🍆", "🫒",
    "🍎", "🍏", "🍌", "🍓", "🫐", "🍇", "🍉", "🍊", "🍋", "🍑", "🍒", "🍍", "🥭", "🥝", "🍐", "🥥",
    "🍰", "🎂", "🧁", "🍪", "🍩", "🥧", "🍫", "🍮", "🍨", "🍦", "🍬", "🍭", "🍯", "🥨", "🍿"];
  /* Best-guess icon from a recipe name (most specific first) */
  const EMOJI_GUESS = [[/birthday cake/, "🎂"], [/cheesecake|cake/, "🍰"], [/cupcake|muffin/, "🧁"], [/cookie/, "🍪"], [/brownie|fudge|chocolate/, "🍫"], [/pot pie/, "🍲"], [/\bpie\b|cobbler/, "🥧"], [/donut|doughnut/, "🍩"],
    [/ice cream|gelato/, "🍨"], [/pudding|custard|flan/, "🍮"], [/pancake/, "🥞"], [/waffle/, "🧇"], [/omelet|scramble|frittata/, "🍳"], [/egg/, "🥚"], [/bacon/, "🥓"], [/bagel/, "🥯"], [/oat|granola|cereal|porridge/, "🥣"],
    [/smoothie|shake/, "🥤"], [/salad/, "🥗"], [/sandwich|panini|melt/, "🥪"], [/burrito|wrap/, "🌯"], [/taco/, "🌮"], [/burger|slider/, "🍔"], [/hot dog/, "🌭"], [/pizza|flatbread/, "🍕"],
    [/pasta|spaghetti|penne|lasagna|ziti|mac\b|macaroni|alfredo|orzo/, "🍝"], [/ramen|noodle|pho|lo mein/, "🍜"], [/soup|stew|chili|chowder/, "🍲"], [/curry|tikka|masala/, "🍛"], [/sushi/, "🍣"], [/dumpling|potsticker/, "🥟"],
    [/stir.?fry|fried rice/, "🥡"], [/rice|risotto/, "🍚"], [/shrimp|prawn/, "🍤"], [/salmon|fish|cod|tilapia|tuna|halibut/, "🐟"], [/crab/, "🦀"], [/lobster/, "🦞"], [/turkey/, "🦃"],
    [/chicken|wings?\b/, "🍗"], [/steak|beef|brisket/, "🥩"], [/pork|ribs|ham\b/, "🍖"], [/sweet potato/, "🍠"], [/potato|fries/, "🥔"], [/broccoli/, "🥦"], [/carrot/, "🥕"], [/corn/, "🌽"],
    [/avocado|guac/, "🥑"], [/strawberr/, "🍓"], [/berr/, "🫐"], [/banana/, "🍌"], [/apple/, "🍎"], [/lemon/, "🍋"], [/bread|toast/, "🍞"]];
  const CROCK = /\bcrock[- ]?pot\b|\bslow[- ]?cooker\b/i;
  const guessEmoji = (name) => { const t = (name || "").toLowerCase(); const hit = EMOJI_GUESS.find(([re]) => re.test(t)); return hit ? hit[1] : ""; };

  const parseRecipeText = (raw) => {
    const txt = (raw || "").trim();
    if (!txt) return null;
    const FRAC = { "½": 0.5, "¼": 0.25, "¾": 0.75, "⅓": 1 / 3, "⅔": 2 / 3, "⅛": 0.125, "⅜": 0.375, "⅝": 0.625, "⅞": 0.875 };
    const UNITS = { tbsp: "tbsp", tablespoon: "tbsp", tablespoons: "tbsp", tbs: "tbsp", tsp: "tsp", teaspoon: "tsp", teaspoons: "tsp", cup: "cups", cups: "cups", c: "cups", lb: "lb", lbs: "lb", pound: "lb", pounds: "lb", oz: "oz", ounce: "oz", ounces: "oz", g: "g", kg: "kg", ml: "ml", l: "l", can: "cans", cans: "cans", pack: "packs", packs: "packs", package: "packs", packages: "packs", pkg: "packs", block: "blocks", blocks: "blocks", stick: "sticks", sticks: "sticks", clove: "cloves", cloves: "cloves", bunch: "bunches", bunches: "bunches", slice: "slices", slices: "slices", head: "heads", heads: "heads", pinch: "pinch", dash: "dash", sprig: "sprigs", sprigs: "sprigs", stalk: "stalks", stalks: "stalks" };
    const guessAisle = (s) => {
      const t = s.toLowerCase();
      if (/\b(flour|baking soda|baking powder|extract|cooking spray|salt|sugar|swerve|cocoa|spice|seasoning|broth|stock|bouillon|olive oil|vinegar|soy sauce|worcestershire|mustard|ketchup|mayo|mayonnaise|honey|maple syrup|paprika|cumin|oregano|thyme|rosemary|cinnamon|nutmeg|peppercorn|garlic powder|onion powder)\b/.test(t)) return "pantry";
      if (/\b(black|white|cayenne|red|chili|crushed red)\s+pepper(s| flakes)?\b/.test(t)) return "pantry";
      if (/\b(tomato paste|tomato sauce|sun-dried tomato(es)?|(crushed|diced|stewed|whole peeled) tomato(es)?)\b/.test(t)) return "pantry";
      if (/\b(almond|oat|coconut|soy) milk\b/.test(t)) return "dairy";
      if (/\b(chicken|beef|steak|pork|sausage|bacon|turkey|salmon|shrimp|fish|tuna|lamb|ham|meatball)\b|\bground\s+(beef|turkey|chicken|pork|lamb|meat|sausage)\b/.test(t)) return "meat";
      if (/\b(milk|butter|cheese|cheddar|mozzarella|parmesan|cream|yogurt|egg|eggs|sour cream|ricotta|feta|ghee)\b/.test(t)) return "dairy";
      if (/\b(frozen|ice cream|edamame)\b/.test(t)) return "frozen";
      if (/\b(bread|bun|buns|tortilla|tortillas|bagel|roll|rolls|pita|croissant|brioche)\b/.test(t)) return "bakery";
      if (/\b(onion|garlic|tomato|tomatoes|potato|potatoes|carrot|celery|broccoli|spinach|kale|lettuce|pepper|peppers|jalapeno|avocado|lemon|lime|apple|banana|berry|berries|mushroom|zucchini|squash|cucumber|cilantro|parsley|basil|ginger|scallion|green onion|asparagus|cabbage|cauliflower|chard)\b/.test(t)) return "produce";
      if (/\b(chip|chips|cracker|crackers|pretzel|popcorn|nuts|almond|pecan|walnut)\b/.test(t)) return "snacks";
      if (/\b(coffee|tea|juice|soda|water|sparkling|wine|beer)\b/.test(t)) return "beverages";
      return "pantry";
    };
    const parseQty = (s) => {
      let t = s.trim();
      for (const [k, v] of Object.entries(FRAC)) t = t.replace(new RegExp(k, "g"), " " + v);
      t = t.trim();
      const mix = t.match(/^(\d+)\s+(\d+)\/(\d+)$/); if (mix) return +mix[1] + (+mix[2] / +mix[3]);
      const frac = t.match(/^(\d+)\/(\d+)$/); if (frac) return +frac[1] / +frac[2];
      const dec = t.match(/^(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)$/); if (dec) return +dec[1] + +dec[2];
      const n = parseFloat(t); return isNaN(n) ? null : n;
    };
    const parseIng = (line) => {
      const s = line.replace(/^(?:[-*•·]\s*|\d+[.)]\s+)/, "").replace(/\*\*/g, "").trim();
      if (!s) return null;
      const m = s.match(/^((?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[½¼¾⅓⅔⅛⅜⅝⅞])(?:\s*[-–to]+\s*(?:\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?|[½¼¾⅓⅔⅛⅜⅝⅞]))?)\s*(.*)$/);
      let q = null, rest = s;
      if (m && m[1]) { q = parseQty(m[1].split(/[-–]|to/i)[0]); rest = m[2].trim(); }
      rest = rest.replace(/^\([^)]*\)\s*/, ""); /* "(8-oz.) blocks…", "(1 stick) butter" */
      const wm = rest.match(/^([a-zA-Z]+)\.?\s+(.*)$/);
      let unit = "", item = rest;
      if (wm && UNITS[wm[1].toLowerCase()]) { unit = UNITS[wm[1].toLowerCase()]; item = wm[2].replace(/^of\s+/i, "").replace(/^\([^)]*\)\s*/, "").trim(); }
      return { q: q !== null ? Math.round(q * 1000) / 1000 : null, unit, item, aisle: guessAisle(item) };
    };
    const DESSERT = /\b(desserts?|cakes?|cheesecake|cupcakes?|cookies?|brownies?|blondies?|fudge|pudding|cobbler|tarts?|truffles?|ice cream|frosting|buttercream|sweet treats?)\b|\bpie\b(?<!pot pie)/;

    /* 1) JSON: our own format, or schema.org Recipe (what most recipe websites embed) */
    const jsonMatch = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const maybeJson = jsonMatch ? jsonMatch[1].trim() : txt;
    if (maybeJson.startsWith("{") || maybeJson.startsWith("[")) {
      try {
        let j = JSON.parse(maybeJson);
        const isRecipe = (x) => x && [].concat(x["@type"] || []).includes("Recipe");
        if (Array.isArray(j)) j = j.find(isRecipe) || j[0];
        if (j["@graph"]) j = j["@graph"].find(isRecipe) || j;
        const ingredients = j.recipeIngredient ? j.recipeIngredient.map((s) => parseIng(String(s))).filter((g) => g && g.item)
          : (j.ingredients || []).map((g) => typeof g === "string" ? parseIng(g) : Array.isArray(g) ? { q: g[0], unit: g[1] || "", item: g[2] || "", aisle: g[3] || "other" } : { q: g.q ?? g.qty ?? null, unit: g.unit || "", item: g.item || "", aisle: g.aisle || "other" }).filter((g) => g && g.item);
        const stepList = j.recipeInstructions ? [].concat(j.recipeInstructions).flatMap((s) => typeof s === "string" ? [s] : s.itemListElement ? s.itemListElement.map((x) => x.text || "") : [s.text || ""]) : [].concat(j.steps || j.instructions || []);
        let prep = toMin(j.prep ?? j.prepTime), cook = toMin(j.cook ?? j.cookTime);
        const total = toMin(j.total ?? j.totalTime);
        if (!cook && total > prep) cook = total - prep;
        const name = j.name || j.title || "";
        const tags = Array.isArray(j.tags) ? j.tags : [];
        if (DESSERT.test(`${name} ${[].concat(j.recipeCategory || []).join(" ")}`.toLowerCase()) && !tags.includes("dessert")) tags.push("dessert");
        if (CROCK.test(`${name} ${stepList.join(" ")}`) && !tags.includes("crock-pot")) tags.push("crock-pot");
        return {
          name, emoji: j.emoji || "", serves: parseInt([].concat(j.serves ?? j.servings ?? j.recipeYield ?? 3)[0], 10) || 3, prep, cook,
          diets: Array.isArray(j.diets) ? j.diets : Array.isArray(j.diet) ? j.diet : [], tags, ingredients,
          steps: stepList.map((s) => String(s).trim()).filter(Boolean).join("\n"), notes: j.notes || "",
        };
      } catch {}
    }

    /* 2) Plain text, Markdown, or a whole copied web page */
    const JUNK = /^(skip to (main )?content|newsletter|search|sign in|log ?in|sign up|subscribe|menu|home|save|saved|print|share|pin( it)?|jump to (recipe|video)|i made it|rate( this( recipe)?| it)?|reviews?|\d+(\.\d+)?|\d+ (ratings?|reviews?)|be the first to rate|see all nutritional information|advertisement.*|updated:?.*|approved by.*)$/i;
    const END = /^(you'?ll also love|readers also read|you may also like|related( recipes)?|more recipes|we'?ve got more|advertisement|rate it|comments?|reviews?|nutrition( facts| info(rmation)?)?|see all nutritional information|leave a (comment|review))\b/i;
    const ING_H = /^(ingredients|what you('ll)? need)\b\s*(\(.*\))?\s*:?$/i;
    const STEP_H = /^(instructions|directions|steps|method|preparation|how to make( it)?)\s*:?$/i;
    const NOTE_H = /^(notes|tips|chef'?s? notes?|cook'?s? notes?)\s*:?$/i;
    const clean = (l) => l.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|__/g, "").replace(/\t+/g, " ").replace(/^#+\s*/, "").replace(/^[\s•·◦▪*–-]+(?=\S)/, "").replace(/\s{2,}/g, " ").trim();
    const lines = txt.split(/\r?\n/).map(clean).filter((l) => /[\p{L}\p{N}]/u.test(l));
    let headEnd = lines.findIndex((l) => ING_H.test(l) || STEP_H.test(l)); if (headEnd < 0) headEnd = lines.length;
    const head = lines.slice(0, headEnd), flat = head.join(" ");

    /* Title: the line just above "By <author>" on most sites, else the first title-like line */
    const isTitle = (l) => !JUNK.test(l) && l.length >= 3 && l.length <= 90 && !/^(prep|cook|total|serves|servings|yields?|makes|cooking for)\b/i.test(l) && !/^(breakfast|lunch|dinner|snack)\s*[·•|–-]/i.test(l) && !/^\p{Extended_Pictographic}/u.test(l) && !/[.!?:]$/.test(l);
    let nameLine = "";
    const byIdx = head.findIndex((l) => /^[Bb]y\s+\p{Lu}/u.test(l));
    if (byIdx > 0) for (let i = byIdx - 1; i >= 0 && !nameLine; i--) if (isTitle(head[i])) nameLine = head[i];
    const mixed = (l) => isTitle(l) && l !== l.toUpperCase() && !/^\d+\s/.test(l); /* skip ALL-CAPS nav links + breadcrumbs */
    if (!nameLine) nameLine = head.find(mixed) || head.find(isTitle) || lines.find(isTitle) || "";
    let name = nameLine, emoji = "";
    const em = nameLine.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*(.*)$/u); if (em) { emoji = em[1]; name = em[2]; }

    /* Times + servings: labels and numbers may sit on separate lines ("PREP TIME:" / "15 MINS") */
    const DUR = "([\\d.]+\\s*(?:(?:hours?|hrs?|h|minutes?|mins?|m|and)\\.?\\s*[\\d.]*\\s*){0,3})";
    const grab = (label) => { const m = flat.match(new RegExp(`\\b${label}\\s*:?[^\\d]{0,12}?${DUR}`, "i")); return m ? toMin(m[1]) : 0; };
    const prep = grab("prep(?:aration)?(?:\\s*time)?"), total = grab("total(?:\\s*time)?");
    let cook = grab("(?:cook(?:ing)?|bake|baking)(?:\\s*time)?");
    if (!cook && total > prep) cook = total - prep;
    const sv = flat.match(/\b(?:serves|servings?|yields?|makes|cooking\s+for)\s*:?\s*(\d+)/i) || flat.match(/(\d+)\s*servings?\b/i);
    const serves = sv ? +sv[1] : 3;

    let sec = "skip";
    const ings = [], steps = [], notes = [];
    for (const l of lines.slice(headEnd)) {
      if (ING_H.test(l)) { sec = "ing"; continue; }
      if (STEP_H.test(l)) { sec = "step"; continue; }
      if (NOTE_H.test(l)) { sec = "note"; continue; }
      if (END.test(l)) { sec = "skip"; continue; }
      if (sec === "ing") {
        const subHead = (/^for (the )?/i.test(l) && !/\d/.test(l)) || (/:$/.test(l) && l.length < 40) || (l === l.toUpperCase() && /\p{Lu}/u.test(l) && !/\d/.test(l));
        if (subHead || JUNK.test(l)) continue;
        const g = parseIng(l); if (g && g.item) ings.push(g);
      } else if (sec === "step") {
        if (/^(\d+\s*)?step\s*\d+\s*:?$/i.test(l) || JUNK.test(l)) continue;
        const s = l.replace(/^(?:step\s*\d+\s*[.:)-]?|\d+\s*[.)])\s*/i, "").trim(); if (s) steps.push(s);
      } else if (sec === "note") notes.push(l);
    }
    const headBody = [name, ...head].join(" \n").toLowerCase();
    const body = [headBody, ...ings.map((g) => g.item), ...steps, ...notes].join(" \n").toLowerCase();
    const diets = [["low-carb", /\blow[- ]?carb\b|\bketo\b/], ["keto", /\bketo\b/], ["gluten-free", /\bgluten[- ]?free\b/], ["dairy-free", /\bdairy[- ]?free\b/], ["vegetarian", /\bvegetarian\b/], ["high-protein", /\bhigh[- ]?protein\b/], ["kid-friendly", /\bkid[- ]?friendly\b/]].filter(([, re]) => re.test(body)).map(([k]) => k);
    const tags = [
      ...["breakfast", "lunch", "dinner", "side", "snack"].filter((t) => new RegExp(`\\b${t}\\b`).test(headBody)),
      ...["instant-pot", "quick"].filter((t) => new RegExp(`\\b${t.replace("-", "[- ]?")}\\b`).test(body)),
    ];
    if (DESSERT.test(name.toLowerCase()) || /\bdesserts?\b/.test(body)) tags.push("dessert");
    if (CROCK.test(body)) tags.push("crock-pot");
    return { name, emoji, serves, prep, cook, diets, tags, ingredients: ings, steps: steps.join("\n"), notes: notes.join("\n") };
  };

  H.recipeForm = (r = {}, planAfter) => {
    const isNew = !r.id;
    const goodFor = [...(r.tags || [])]; if (!goodFor.includes("crock-pot") && CROCK.test(`${r.name || ""} ${r.steps || ""}`)) goodFor.push("crock-pot");
    const ing = (r.ingredients && r.ingredients.length ? r.ingredients : [{}, {}, {}]);
    const row = (g = {}) => `<div class="ing-row"><input class="input" name="q" inputmode="decimal" placeholder="Qty" value="${g.q ?? ""}"><input class="input" name="unit" placeholder="Unit" value="${U.esc(g.unit || "")}"><input class="input" name="item" placeholder="Ingredient" value="${U.esc(g.item || "")}">
      <select class="input aisle" name="aisle">${L.AISLES.map(([k, l]) => `<option value="${k}" ${g.aisle === k ? "selected" : ""}>${l}</option>`).join("")}</select><button type="button" class="btn sm icon ghost" data-rm aria-label="Remove">${I.close}</button></div>`;
    ui.sheet({
      title: isNew ? "New recipe" : "Edit recipe", eyebrow: r.demo ? "Sample recipe" : "", wide: true,
      body: `<form id="recf">
        ${isNew ? `<details class="paste-box"><summary>📋 Paste a recipe from Claude or a website</summary><div class="paste-in"><textarea class="input" id="rpaste" rows="5" placeholder="Paste recipe text (Title, Ingredients, Instructions) or JSON here…"></textarea><div style="display:flex;justify-content:flex-end;margin-top:8px"><button type="button" class="btn sm primary" id="fillFromPaste">Fill form</button></div></div></details>` : ""}
        <div class="recipe-ph" id="rph" style="height:150px;${r.g ? `--g:${r.g}` : ""}">${photo(r, true)}<label class="btn sm" style="position:absolute;right:12px;bottom:12px">${I.upload} Photo<input type="file" accept="image/*" hidden id="rphoto"></label></div>
        <input type="hidden" name="photo" value="${U.esc(r.photo || "")}">
        <div class="field"><label>Meal name</label><input class="input" name="name" required value="${U.esc(r.name || "")}" placeholder="Grandma’s chili"></div>
        <div class="field"><span class="lbl">Icon <span class="faint">(scroll for more)</span></span><div class="emo-scroll">${ui.emojiPicker("emoji", r.emoji || "🍽️", EMO.includes(r.emoji || "🍽️") ? EMO : [r.emoji, ...EMO])}</div></div>
        <div class="time-row">
          <div class="field"><label>Serves</label><input class="input" type="number" name="serves" min="1" inputmode="numeric" value="${r.serves || 3}"></div>
          ${[["prep", "Prep"], ["cook", "Cook"]].map(([k, l]) => { const v = r[k] || 0; return `<div class="field"><span class="lbl">${l} time</span><div class="hm"><label class="hm-f"><input class="input" type="number" name="${k}H" min="0" inputmode="numeric" value="${Math.floor(v / 60) || ""}" placeholder="0" aria-label="${l} hours"><span>hr</span></label><label class="hm-f"><input class="input" type="number" name="${k}M" min="0" max="59" inputmode="numeric" value="${v % 60 || ""}" placeholder="0" aria-label="${l} minutes"><span>min</span></label></div></div>`; }).join("")}
        </div>
        <div class="total-time" id="rtotal" aria-live="polite"></div>
        <div class="field"><span class="lbl">Diet</span><div class="pick text" data-pick="diets" data-multi="1"><input type="hidden" name="diets" value="${(H.recipeMeta ? H.recipeMeta(r).diets : []).join(",")}">${((H.RB || {}).DIETS || []).map(([v, l, e]) => `<button type="button" class="${(H.recipeMeta ? H.recipeMeta(r).diets : []).includes(v) ? "on" : ""}" data-v="${v}">${e} ${l}</button>`).join("")}</div></div>
        <div class="field"><span class="lbl">Good for</span><div class="pick text" data-pick="tags" data-multi="1"><input type="hidden" name="tags" value="${goodFor.join(",")}">${["breakfast", "lunch", "school-lunch", "dinner", "side", "snack", "dessert", "make-ahead", "leftovers", "kid-favorite", "quick", "instant-pot", "crock-pot"].map((t) => `<button type="button" class="${goodFor.includes(t) ? "on" : ""}" data-v="${t}">${t}</button>`).join("")}</div></div>
        <div class="field"><span class="lbl">Ingredients <span class="faint">(these build the grocery list)</span></span><div id="ings">${ing.map(row).join("")}</div><button type="button" class="btn sm soft" id="addIng">${I.plus} Add ingredient</button></div>
        <div class="field"><label>Steps <span class="faint">(one per line)</span></label><textarea class="input" name="steps" rows="6">${U.esc(r.steps || "")}</textarea></div>
        <div class="field"><label>Notes</label><textarea class="input" name="notes">${U.esc(r.notes || "")}</textarea></div>
      </form>`,
      foot: `${!isNew ? `<button class="btn danger" data-del>${I.trash} Delete</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${isNew ? "Save recipe" : "Save"}</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#recf"), ings = el.querySelector("#ings");
        const getTime = (k) => (+f[k + "H"].value || 0) * 60 + (+f[k + "M"].value || 0);
        const showTotal = () => { const p = getTime("prep"), c = getTime("cook"); el.querySelector("#rtotal").innerHTML = p + c ? `⏱️ Total time <b>${fmtMin(p + c)}</b>` : `<span class="faint">⏱️ Add prep and cook time so the total shows on the recipe card</span>`; };
        const setTime = (k, mins) => { if (!mins) return; f[k + "H"].value = Math.floor(mins / 60) || ""; f[k + "M"].value = mins % 60 || ""; showTotal(); };
        f.addEventListener("input", (e) => { if (/^(prep|cook)[HM]$/.test(e.target.name)) showTotal(); });
        showTotal();
        const fillBtn = el.querySelector("#fillFromPaste");
        if (fillBtn) fillBtn.onclick = () => {
          const p = parseRecipeText(el.querySelector("#rpaste").value);
          if (!p || (!p.name && !p.ingredients.length && !p.steps)) { ui.toast("Couldn’t find a recipe in that text"); return; }
          if (p.name) f.name.value = p.name;
          if (p.serves) f.serves.value = p.serves;
          setTime("prep", p.prep); setTime("cook", p.cook);
          if (p.steps) f.steps.value = p.steps;
          if (p.notes) f.notes.value = p.notes;
          const setMulti = (key, vals) => {
            const wrap = f.querySelector(`[data-pick="${key}"]`); if (!wrap || !vals.length) return;
            wrap.querySelector("input").value = vals.join(",");
            wrap.querySelectorAll("button").forEach((b) => b.classList.toggle("on", vals.includes(b.dataset.v)));
          };
          setMulti("diets", p.diets); setMulti("tags", p.tags);
          const emo = p.emoji || guessEmoji(p.name);
          if (emo) { const hit = f.querySelector(`[data-pick="emoji"] button[data-v="${emo}"]`); if (hit) { hit.click(); hit.scrollIntoView({ block: "nearest", inline: "center" }); } }
          if (p.ingredients.length) ings.innerHTML = p.ingredients.map(row).join("");
          el.querySelector(".paste-box").open = false;
          ui.toast(`Filled: ${U.plural(p.ingredients.length, "ingredient")}, ${U.plural(p.steps ? p.steps.split("\n").length : 0, "step")}${p.prep + p.cook ? `, ${fmtMin(p.prep + p.cook)}` : ""}. Review and tap Save`);
        };
        el.querySelector("#addIng").onclick = () => { ings.insertAdjacentHTML("beforeend", row()); ings.lastElementChild.querySelector("[name=q]").focus(); };
        ings.addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (b) b.parentElement.remove(); });
        el.querySelector("#rphoto").onchange = async (e) => { const file = e.target.files[0]; if (!file) return; const src = await ui.readImage(file, 800, 0.72); f.photo.value = src; el.querySelector("#rph").firstElementChild.outerHTML = `<img src="${src}" alt="">`; };
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          const ingredients = ui.$$(".ing-row", ings).map((rw) => ({ q: rw.querySelector("[name=q]").value.trim() === "" ? null : parseFloat(rw.querySelector("[name=q]").value.replace(/[^\d./]/g, "").replace(/^(\d+)\/(\d+)$/, (_, a, b) => a / b)) || null, unit: rw.querySelector("[name=unit]").value.trim(), item: rw.querySelector("[name=item]").value.trim(), aisle: rw.querySelector("[name=aisle]").value })).filter((g) => g.item);
          const rec = Store.put("recipe", Object.assign({}, r, { name: d.name, emoji: d.emoji, serves: +d.serves || 1, prep: getTime("prep"), cook: getTime("cook"), tags: d.tags ? d.tags.split(",") : [], diets: d.diets ? d.diets.split(",") : [], dietsSet: true, ingredients, steps: d.steps, notes: d.notes, photo: d.photo, demo: false }));
          s.close(); ui.toast(isNew ? "Recipe saved" : "Recipe updated");
          if (planAfter) Store.put("plan", { date: planAfter.date, slot: planAfter.slot, recipe: rec.id, cook: "family" });
        };
        const del = el.querySelector("[data-del]");
        if (del) del.onclick = async () => { if (await H.deleteRecipe(r)) s.close(); };
      },
    });
  };

  /* Prep tasks */
  const prepForm = (t = {}) => {
    ui.sheet({
      title: t.id ? "Edit prep task" : "New prep task",
      body: `<form id="pf"><div class="field"><label>Task</label><input class="input" name="title" required value="${U.esc(t.title || "")}" placeholder="Chop veggies for the week"></div>
        <div class="row2"><div class="field"><label>Day</label><input class="input" type="date" name="date" value="${t.date || U.iso(U.addDays(mst.monday, 6))}"></div><div class="field"><label>Minutes</label><input class="input" type="number" name="mins" min="0" value="${t.mins || 20}"></div></div>
        <div class="field"><span class="lbl">Who</span>${ui.whoPicker("who", t.who || "family")}</div>
        <div class="field"><label>Ingredients needed</label><textarea class="input" name="notes">${U.esc(t.notes || "")}</textarea></div></form>`,
      foot: `${t.id ? `<button class="btn danger" data-del>${I.trash}</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#pf");
        el.querySelector("[data-save]").onclick = () => { if (!f.reportValidity()) return; const d = ui.formData(f); Store.put("prep", Object.assign({}, t, d, { week: U.iso(gst.monday), mins: +d.mins || 0 })); s.close(); };
        const del = el.querySelector("[data-del]"); if (del) del.onclick = () => { s.close(); ui.softDelete(t.id, "Prep task removed"); };
      },
    });
  };
  H.act("newPrep", () => prepForm());
  H.act("editPrep", (el) => prepForm(Store.get(el.dataset.id)));
  H.act("togglePrep", (el) => { const t = Store.get(el.dataset.id); Store.patch(t.id, { done: !t.done, doneAt: Date.now() }); if (!t.done) ui.toast("Prep done ✓"); });
  H.act("suggestPrep", () => {
    const plans = Object.values(L.planWeek(mst.monday)).flat(), sun = U.iso(U.addDays(mst.monday, 6)), seen = new Set();
    plans.forEach((p) => { const r = Store.get(p.recipe); if (!r || seen.has(r.id) || !(r.tags || []).some((t) => ["make-ahead", "instant-pot"].includes(t))) return; seen.add(r.id); Store.put("prep", { week: U.iso(gst.monday), title: `Make ${r.name.toLowerCase()}`, date: U.iso(U.addDays(U.parse(p.date), -1)) < U.iso(mst.monday) ? U.iso(mst.monday) : U.iso(U.addDays(U.parse(p.date), -1)), mins: r.prep + r.cook, who: "family" }); });
    Store.put("prep", { week: U.iso(gst.monday), title: "Wash & chop produce for the week", date: U.iso(mst.monday), mins: 30, who: "family" });
    ui.toast("Prep plan created");
  });

  /* ==========================================================================
     GROCERY
     ========================================================================== */
  const gst = { monday: L.tripStart(U.today()), show: "all", hcEdit: false };
  const planId = (monday, g) => `gp_${U.iso(monday)}_${(g.name + "|" + g.unit).toLowerCase().replace(/[^a-z0-9|]+/g, "-")}`;
  const fromPlan = (monday) => {
    return L.combine(monday, 7).map((g) => {
      const id = planId(monday, g);
      const sv = Store.get(id) || {};
      return { id, name: g.name, qty: g.qty, unit: g.unit, buy: L.buyText(g.name, g.qty, g.unit), cat: g.cat, staple: g.staple, need: !!sv.need, meals: g.meals, source: "plan", week: U.iso(monday), inStore: sv.inStore, got: !!sv.got, gotAt: sv.gotAt || 0, gotBy: sv.gotBy || "", hidden: !!sv.hidden, note: sv.note || "", who: sv.who || "", adj: sv.adj || 0 };
    }).filter((g) => !g.hidden && (!g.staple || g.need));
  };
  const planStaples = (monday = gst.monday) => {
    return L.combine(monday, 7).filter((g) => g.staple).map((g) => {
      const id = planId(monday, g), sv = Store.get(id) || {};
      return { id, name: g.name, unit: g.unit, cat: g.cat, staple: true, need: !!sv.need, meals: g.meals, source: "plan", week: U.iso(monday) };
    });
  };
  const manual = (monday = gst.monday) => {
    const tripIso = U.iso(monday), curIso = L.trip().start;
    return Store.all("grocery").filter((g) => {
      if (g.hidden) return false;
      if (g.trip) return g.trip === tripIso || (!g.got && g.trip < tripIso && tripIso >= curIso);
      return !g.got || tripIso === curIso;
    });
  };
  H.groceryItems = (monday = gst.monday) => [...fromPlan(monday), ...manual(monday)];

  /* That week's dinners, swipeable, at the top of the grocery screen */
  const menuStrip = () => {
    const start = gst.monday, today = U.iso(U.today());
    return `<div class="tb-days" role="list" aria-label="This week’s dinners">${[...Array(7)].map((_, i) => {
      const d = U.addDays(start, i), iso = U.iso(d), p = L.planFor(iso).find((x) => x.slot === "dinner"), r = p && Store.get(p.recipe);
      return `<div class="tb-day ${iso === today ? "today" : ""}" role="listitem"><div class="tb-dn"><span class="eyebrow">${U.dayName(d)}</span><b>${d.getDate()}</b></div>
        ${r ? `<button class="tb-meal" data-act="openPlan" data-id="${p.id}"><span>${r.emoji || "🍽️"}</span><span class="tb-mt">${p.leftover ? "Leftovers: " : ""}${U.esc(r.name)}</span></button>` : `<button class="tb-meal empty" data-act="planSlot" data-date="${iso}" data-slot="dinner">${I.plus} Dinner</button>`}</div>`;
    }).join("")}</div>`;
  };
  /* The three steps, with exactly one big next action */
  const steps = (t, items) => {
    const left = items.filter((g) => !g.got).length;
    const pickupDay = t.start;                   /* grocery weeks start on pickup day */
    const forRange = `<div class="small" style="font-weight:600;color:var(--forest);margin:2px 0 8px">📅 Groceries for ${md(t.start)} – ${md(t.end)} · 🛒 ${t.rec && t.rec.pickupDate ? `Pickup ${U.esc(pickupText(t.rec))}` : `Wed pickup ${md(pickupDay)}`}</div>`;
    const pill = (n, label, done, on) => `<li class="${done ? "done" : ""} ${on ? "on" : ""}"><span class="sp-n">${done ? "✓" : n}</span>${label}</li>`;
    let body = "";
    if (t.step === 1) body = `<div class="ns-h">Pick ${U.plural(t.empty.length, "more dinner")} first</div>${forRange}<div class="small muted">The list builds itself from the dinners you pick.</div>
      <div class="st-b"><a class="btn primary big" href="#meals">🍽️ Pick dinners</a><button class="btn ghost" data-act="gSkipPlan" data-trip="${t.start}">I already ordered</button></div>`;
    else if (t.step === 2) body = `<div class="ns-h">Order on Fry’s</div>${forRange}
      <ol class="howto"><li><b>Copy the list</b> (or tap 🔍 next to each item to find it on Fry’s)</li><li><b>Add it all</b> to your Fry’s pickup cart</li><li>Come back and tap <b>I placed the order</b></li></ol>
      <div class="st-b"><button class="btn big" data-act="copyList">${I.copy} Copy list</button><a class="btn big" href="${FRYS}" target="_blank" rel="noopener">Open Fry’s ↗</a><button class="btn primary big" data-act="gOrdered" data-trip="${t.start}">${I.check} I placed the order</button></div>
      <div class="small muted">${left ? `${U.plural(left, "item")} on the list` : "Everything’s checked off"}</div>`;
    else if (t.step === 3) body = `<div class="ns-h">Pick up${t.rec.pickupDate ? ` ${U.esc(pickupText(t.rec))}` : ""}</div>${forRange}${(() => { const st = items.filter((g) => isInStore(g) && !g.got && !g.staple); return st.length ? `<div class="g-store-note">🏪 Also pick out in store: <b>${st.map((g) => U.esc(g.name)).join(", ")}</b></div>` : ""; })()}<div class="small muted">${t.rec.pickupDate ? "It’s on the calendar, and Home will remind you that day." : "Add the pickup time so it shows on the calendar."}${t.late.length ? ` · ⚠️ Not in the order: ${t.late.map((p) => U.esc((Store.get(p.recipe) || {}).name || "")).join(", ")}` : ""}</div>
      <div class="st-b"><button class="btn primary big" data-act="gPicked" data-trip="${t.start}">${I.check} Picked up</button><button class="btn" data-act="gOrdered" data-trip="${t.start}">${t.rec.pickupDate ? "Change pickup" : "Add pickup time"}</button></div>`;
    else body = `<div class="ns-h">Done! Groceries are home 🎉</div>${forRange}<div class="small muted">Picked up ${U.relDayIn(new Date(t.rec.pickedAt))}. Nice work.</div>
      <div class="st-b"><button class="btn primary big" data-act="wkNav" data-d="1">Plan next week ›</button><button class="btn ghost" data-act="gUnpick" data-trip="${t.start}">Not picked up yet</button></div>`;
    return `<section class="steps card"><ol class="step-pills">${pill(1, "Pick dinners", t.step > 1, t.step === 1)}${pill(2, "Order on Fry’s", t.step > 2, t.step === 2)}${pill(3, "Pick up", t.step > 3, t.step === 3)}</ol><div class="st-body">${body}</div></section>`;
  };

  const orderCountdown = () => {
    const todayD = U.today();
    let target = L.tripStart(todayD);
    for (let i = 0; i < 4; i++) {
      if (tripState(U.iso(target)).step < 3 && U.iso(target) >= U.iso(todayD)) break;   /* skip ordered weeks and missed pickups */
      target = U.addDays(target, 7);
    }
    const pickup = target;                       /* grocery weeks start on pickup day */
    const orderBy = U.addDays(pickup, -1);
    const daysLeft = U.daysBetween(todayD, orderBy);
    const due = daysLeft < 0, soon = daysLeft <= 1;
    const big = due ? "Now" : daysLeft === 0 ? "Today" : `${daysLeft}d`;
    const lbl = due ? "Order due now" : daysLeft === 0 ? "Order today" : daysLeft === 1 ? "Order tomorrow" : `Order by ${U.fmtDate(orderBy, { weekday: "short", month: "short", day: "numeric" })}`;
    const sub = `for ${U.fmtDate(pickup, { weekday: "short", month: "short", day: "numeric" })} pickup`;
    return `<button type="button" class="g-cd ${due ? "due" : soon ? "soon" : ""}" data-act="gJumpTrip" data-trip="${U.iso(target)}"><span class="g-cd-n num">${big}</span><span><b>${lbl}</b><span class="small muted">${sub}</span></span></button>`;
  };

  const DEFAULT_STOCK = [
    ["tp", "🧻", "Toilet paper", "household"],
    ["pt", "🧻", "Paper towels", "household"],
    ["wipes", "🧽", "Disinfecting wipes & spray", "household"],
    ["dish", "🧴", "Dish soap", "household"],
    ["pods", "🫧", "Dishwasher pods", "household"],
    ["hand", "🧼", "Hand soap", "household"],
    ["trash", "🗑️", "Trash bags", "household"],
    ["laundry", "🧺", "Laundry detergent", "household"],
    ["diapers", "🍼", "Diapers", "baby"],
    ["babywipes", "🧻", "Baby wipes", "baby"],
  ];
  const ensureStock = () => {
    if (Store.meta.stockSeeded) return;
    if (!Store.all("stockitem").length) {
      DEFAULT_STOCK.forEach(([k, emoji, name, cat], i) => Store.put("stockitem", { id: "si_" + k, emoji, name, cat, order: i }));
    }
    Store.meta.stockSeeded = true;
  };
  const stockList = () => {
    ensureStock();
    return Store.all("stockitem").sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || (a.createdAt || 0) - (b.createdAt || 0));
  };
  const stockKey = (it) => (it.id || "").replace(/^si_/, "");
  const shortDate = (ms) => (ms ? U.fmtDate(new Date(ms), { month: "short", day: "numeric" }) : "");
  const stockMeta = (it) => {
    const bits = [];
    if (it.lastBoughtAt) bits.push(`Bought ${shortDate(it.lastBoughtAt)}`);
    else if (it.lastCheckedAt) bits.push(`Checked ${shortDate(it.lastCheckedAt)}`);
    if (it.note) bits.push(it.note);
    return bits.length ? bits.join(" · ") : "Tap to add note (how much is left)";
  };
  const pantryCheck = (t) => {
    const trip = t.start, stock = stockList(), staples = planStaples(gst.monday);
    const rows = stock.map((it) => {
      const k = stockKey(it), rec = Store.get(`hc_${trip}_${k}`), st = rec ? rec.status : "";
      return `<div class="hc-row ${st ? "done" : ""}">
        <span class="hc-e">${it.emoji || "📦"}</span>
        <button type="button" class="hc-main" data-act="hcNote" data-id="${it.id}" data-trip="${trip}">
          <span class="hc-n">${U.esc(it.name)}</span>
          <span class="hc-sub">${U.esc(stockMeta(it))}</span>
        </button>
        <div class="hc-acts">
          ${gst.hcEdit ? `<button type="button" class="btn sm icon ghost" data-act="hcDel" data-id="${it.id}" aria-label="Remove ${U.esc(it.name)}">${I.trash}</button>`
            : st === "added" ? `<button type="button" class="btn sm soft" data-act="hcReset" data-trip="${trip}" data-k="${k}">Added ✓</button>`
            : st === "ok" ? `<button type="button" class="btn sm soft" style="color:var(--good)" data-act="hcReset" data-trip="${trip}" data-k="${k}">✓ Have enough</button>`
            : st === "skipped" ? `<button type="button" class="btn sm soft" data-act="hcReset" data-trip="${trip}" data-k="${k}">Skipped</button>`
            : `<button type="button" class="btn sm" data-act="hcOk" data-trip="${trip}" data-k="${k}" data-id="${it.id}">✓ Good</button><button type="button" class="btn sm soft" data-act="hcAdd" data-trip="${trip}" data-k="${k}" data-id="${it.id}">+ Add</button>`}
        </div>
      </div>`;
    });
    const checked = stock.filter((it) => Store.get(`hc_${trip}_${stockKey(it)}`)).length;
    const allDone = stock.length > 0 && checked === stock.length;
    const stapleChips = staples.map((s) => `<button type="button" class="hc-staple ${s.need ? "on" : ""}" data-act="stToggle" data-id="${s.id}"><span>${s.need ? "✓ Added:" : "+ Need"} <b>${U.esc(s.name)}</b></span><span class="tiny">${U.esc(s.meals.join(", "))}</span></button>`).join("");
    return `<details class="card hc-card" ${allDone && !gst.hcEdit ? "" : "open"}>
      <summary class="card-head" style="cursor:pointer;list-style:none;margin-bottom:${allDone && !gst.hcEdit ? "0" : "8px"}"><div><div class="h2"><span class="ico">🧻</span>Pantry &amp; weekly check</div><div class="small muted">Outside the recipes — make sure we have enough</div></div><span class="chip ${allDone ? "ok" : ""}">${allDone ? "All checked ✓" : `${checked} of ${stock.length} checked`}</span></summary>
      <div class="hc-bar">
        ${!allDone && !gst.hcEdit ? `<button type="button" class="btn sm soft" data-act="hcRestOk" data-trip="${trip}">✓ Rest are good</button>` : ""}
        <button type="button" class="btn sm soft" data-act="hcNew">${I.plus} Add to check</button>
        <button type="button" class="btn sm ghost" data-act="hcManage">${gst.hcEdit ? "Done editing" : "Edit list"}</button>
      </div>
      <div class="hc-list scrollbox" data-keep-scroll="hc_list" style="--max:min(50vh, 420px)">${rows.length ? rows.join("") : `<div class="small muted" style="padding:10px 2px">No weekly items yet. Tap “Add to check” to add one.</div>`}</div>
      ${staples.length ? `<div class="hc-staples"><div class="hc-st-h">🧂 Recipe pantry staples <span class="muted">(assumed on hand — tap if you’re out)</span></div><div class="hc-st-list">${stapleChips}</div></div>` : ""}
    </details>`;
  };

  H.view("grocery", () => {
    const t = tripState(U.iso(gst.monday)), items = H.groceryItems();
    const left = items.filter((g) => !g.got), got = items.filter((g) => g.got);
    const mealItems = items.filter((g) => g.source === "plan"), otherItems = items.filter((g) => g.source !== "plan");
    const shown = gst.show === "got" ? got : gst.show === "left" ? left : gst.show === "meals" ? mealItems : gst.show === "other" ? otherItems : items;
    const byCat = (list) => L.AISLES.map(([k, l, e]) => [k, l, e, list.filter((g) => g.cat === k)]).filter((x) => x[3].length);
    const ordered = t.step >= 3;
    const leftMeals = left.filter((g) => g.source === "plan").length, leftOther = left.length - leftMeals;
    const leftSum = left.length ? [leftMeals ? `${leftMeals} for meals` : "", leftOther ? `${leftOther} other` : ""].filter(Boolean).join(" · ") + " · tap to check off" : "All checked off";
    return `
      <div class="page-head"><div><div class="eyebrow">Groceries</div><h1 class="display">${t.step === 4 ? "All set this week" : t.step === 3 ? "Ready for pickup" : "Let’s get groceries"}</h1></div>${orderCountdown()}</div>
      ${weekSwitch()}
      ${menuStrip()}
      ${steps(t, items)}
      ${pantryCheck(t)}
      ${(() => { const st = ordered ? items.filter((g) => isInStore(g) && !g.staple) : []; if (!st.length) return "";   /* before ordering they're in the list below */ const n = st.filter((g) => !g.got).length;
          return `<section class="card instore-card"><div class="card-head"><div class="h3">🏪 Pick out in the store</div><span class="chip ${n ? "" : "ok"}">${n ? `${n} to get` : "✓ All set"}</span></div>
            <div class="small muted" style="margin:-4px 0 10px">Not in the Fry’s order. Grab ${st.length === 1 ? "it" : "these"} when you’re at the store${t.rec && t.rec.pickupDate ? ` (pickup ${U.esc(pickupText(t.rec))})` : ""}.</div>
            ${st.map((g) => gRow(g)).join("")}</section>`; })()}
      ${ordered ? `<details class="card ordered-list"><summary class="h3">📦 What we ordered <span class="chip">${items.length}</span></summary><div style="margin-top:12px">${byCat(items).map(([k, l, e, list]) => `<div class="gcat"><div class="gcat-h"><span class="e">${e}</span><div class="h3">${l}</div></div>${list.map((g) => gRow(g, true)).join("")}</div>`).join("")}</div></details>
          <div class="small muted" style="margin:12px 4px">Need something extra? Switch to next week to add it.</div>`
      : `<div class="sec-h"><div><h2 class="h2">Shopping list</h2><div class="small muted">For ${md(t.start)} – ${md(t.end)}</div></div><span class="small muted">${leftSum}</span></div>
      ${items.length ? `<div class="seg gshow" role="tablist" aria-label="Show">${[["all", `All ${items.length}`], ["left", `To get ${left.length}`], ["meals", `For meals ${mealItems.length}`], ["other", `Other ${otherItems.length}`], ["got", `Checked ${got.length}`]].map(([k, l]) => `<button role="tab" class="${gst.show === k ? "on" : ""}" aria-selected="${gst.show === k}" data-act="gShow" data-s="${k}">${l}</button>`).join("")}</div>` : ""}
      <form class="add-bar" id="gadd" autocomplete="off"><input class="input big" name="name" placeholder="Add a one-time item… (2 lb grapes, birthday candles)" aria-label="Add one-time grocery item"><button class="btn primary big">${I.plus} Add</button></form>
      ${shown.length ? `<div class="gcats">${byCat(shown).map(([k, l, e, list]) => { const n = list.filter((g) => !g.got).length; return ui.fold("gcat_" + k, `<span class="e">${e}</span><div class="h3">${l}</div><span class="chip ${n ? "" : "ok"}">${n ? n : "✓"}</span>`, list.map((g) => gRow(g)).join(""), { cls: "gcat", max: "min(55vh, 460px)", open: n > 0 }); }).join("")}</div>` : `<div class="card empty"><div class="art">🧺</div>${!items.length ? "No groceries yet. Pick some dinners and the list fills in." : gst.show === "got" ? "Nothing checked off yet." : gst.show === "other" ? "No other items added this week." : gst.show === "meals" ? "No meal items on the list." : "Everything’s checked off. 🎉"}</div>`}
            <p class="small muted" style="margin:18px 4px">Shopping in the store instead? <button class="link" data-act="shopMode" ${left.length ? "" : "disabled"}>Open the big-button store list</button></p>`}`;
  });
  H.act("gSkipPlan", (el) => orderPlaced(el.dataset.trip));
  H.act("gShow", (el) => { gst.show = el.dataset.s; H.render(); });
  H.act("gJumpTrip", (el) => { gst.monday = U.parse(el.dataset.trip); H.render(); });
  H.act("hcOk", (el) => {
    Store.put("tripcheck", { id: `hc_${el.dataset.trip}_${el.dataset.k}`, trip: el.dataset.trip, key: el.dataset.k, status: "ok" });
    if (el.dataset.id && Store.get(el.dataset.id)) Store.patch(el.dataset.id, { lastCheckedAt: Date.now() });
  });
  H.act("hcAdd", (el) => {
    const it = el.dataset.id && Store.get(el.dataset.id); if (!it) return;
    Store.put("tripcheck", { id: `hc_${el.dataset.trip}_${el.dataset.k}`, trip: el.dataset.trip, key: el.dataset.k, status: "added" });
    Store.put("grocery", { name: it.name, qty: 1, unit: "", cat: it.cat || "household", trip: el.dataset.trip, stockId: it.id, stockKey: el.dataset.k, source: "manual", got: false });
    ui.toast(`Added ${it.name} to list`);
  });
  H.act("hcReset", (el) => {
    const k = el.dataset.k, trip = el.dataset.trip;
    Store.del(`hc_${trip}_${k}`);
    Store.all("grocery", (g) => g.trip === trip && g.stockKey === k).forEach((g) => Store.del(g.id));
  });
  H.act("hcRestOk", (el) => {
    const trip = el.dataset.trip, now = Date.now();
    let n = 0;
    stockList().forEach((it) => {
      const k = stockKey(it);
      if (Store.get(`hc_${trip}_${k}`)) return;
      Store.put("tripcheck", { id: `hc_${trip}_${k}`, trip, key: k, status: "ok" });
      Store.patch(it.id, { lastCheckedAt: now });
      n++;
    });
    if (n) ui.toast(`Marked ${U.plural(n, "item")} as good`);
  });
  H.act("hcManage", () => { gst.hcEdit = !gst.hcEdit; H.render(); });
  H.act("hcDel", async (el) => {
    const it = Store.get(el.dataset.id); if (!it) return;
    if (!(await ui.confirm(`Remove “${it.name}” from weekly check?`, { ok: "Remove", detail: "It won’t show up in your weekly pantry check anymore." }))) return;
    Store.del(it.id);
    ui.toast(`Removed ${it.name}`);
  });
  H.act("hcNew", () => {
    ui.sheet({
      title: "Add to weekly check", eyebrow: "Recurring pantry & household item",
      body: `<form id="hcn"><div class="row2"><div class="field" style="flex:0 0 84px"><label>Icon</label><input class="input big" name="emoji" value="📦" style="text-align:center"></div><div class="field" style="flex:1"><label>Item name</label><input class="input big" name="name" required placeholder="Dog food, Coffee, Paper plates…"></div></div>
        <div class="field"><label>Aisle (when added to list)</label><select class="input" name="cat">${L.AISLES.map(([k, l]) => `<option value="${k}" ${k === "household" ? "selected" : ""}>${l}</option>`).join("")}</select></div>
        <div class="field"><label>Current stock note <span class="faint">(optional)</span></label><input class="input" name="note" placeholder="Half bag left, 2 boxes in garage…"></div></form>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-save>${I.plus} Save</button></div>`,
      onMount: (el, s) => el.querySelector("[data-save]").onclick = () => {
        const f = el.querySelector("#hcn"); if (!f.reportValidity()) return;
        const d = ui.formData(f), cat = d.cat || guessCat(d.name) || "household";
        Store.put("stockitem", { emoji: (d.emoji || "📦").trim(), name: d.name.trim(), cat, note: (d.note || "").trim(), order: stockList().length });
        s.close(); ui.toast(`Added ${d.name.trim()} to weekly check`);
      },
    });
  });
  H.act("hcNote", (el) => {
    const it = Store.get(el.dataset.id); if (!it) return;
    const trip = el.dataset.trip, k = stockKey(it), rec = Store.get(`hc_${trip}_${k}`);
    ui.sheet({
      title: `${it.emoji || "📦"} ${it.name}`, eyebrow: it.lastBoughtAt ? `Last bought ${shortDate(it.lastBoughtAt)}` : it.lastCheckedAt ? `Last checked ${shortDate(it.lastCheckedAt)}` : "Weekly pantry check",
      body: `<form id="hcnote"><div class="field"><label>How much do we have?</label><input class="input big" name="note" value="${U.esc(it.note || "")}" placeholder="e.g. ~4 rolls left, half bottle, 2 packs"></div></form>`,
      foot: `${!rec ? `<button type="button" class="btn ghost" data-skip>Skip this week</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save note</button></div>`,
      onMount: (el2, s) => {
        const f = el2.querySelector("#hcnote");
        el2.querySelector("[data-save]").onclick = () => { const d = ui.formData(f); Store.patch(it.id, { note: (d.note || "").trim() }); s.close(); ui.toast("Saved"); };
        const sk = el2.querySelector("[data-skip]");
        if (sk) sk.onclick = () => { Store.put("tripcheck", { id: `hc_${trip}_${k}`, trip, key: k, status: "skipped" }); s.close(); ui.toast(`Skipped ${it.name} this week`); };
      },
    });
  });
  H.act("stToggle", (el) => {
    const g = planStaples(gst.monday).find((x) => x.id === el.dataset.id); if (!g) return;
    const next = !g.need;
    savePlanItem(g, { need: next, got: false, hidden: false });
    ui.toast(next ? `Added ${g.name} to list` : `Removed ${g.name} from list`);
  });
  H.act("gHave", (el) => {
    const g = findItem(el.dataset.id); if (!g) return;
    if (g.source === "plan") {
      savePlanItem(g, { hidden: true });
      ui.toast(`Off the list — we have ${g.name}`, { undo: () => savePlanItem(g, { hidden: false }) });
    } else {
      if (g.stockKey && g.trip) Store.del(`hc_${g.trip}_${g.stockKey}`);
      ui.softDelete(g.id, `Off the list — we have ${g.name}`);
    }
  });
  H.views.grocery.after = (root) => {
    const f = root.querySelector("#gadd");
    if (f) f.onsubmit = (e) => { e.preventDefault(); const d = ui.formData(f); if (!d.name) return; addManual(d.name, "", U.iso(gst.monday)); f.name.value = ""; f.name.focus(); };
  };
  const parseItem = (txt) => { const m = txt.match(/^\s*(\d+(?:\.\d+)?|\d+\/\d+)\s*([a-zA-Z]+\.?)?\s+(.+)$/); if (!m) return { name: txt.trim(), qty: 1, unit: "" }; const units = ["lb", "lbs", "oz", "cup", "cups", "bag", "bags", "box", "boxes", "can", "cans", "jar", "jars", "pack", "packs", "dozen", "gal", "bunch", "head", "heads", "loaf"]; const q = m[1].includes("/") ? m[1].split("/").reduce((a, b) => a / b) : +m[1]; if (m[2] && units.includes(m[2].toLowerCase().replace(".", ""))) return { name: m[3].trim(), qty: q, unit: m[2].toLowerCase() }; return { name: ((m[2] || "") + " " + m[3]).trim(), qty: q, unit: "" }; };
  const guessCat = (n) => { n = n.toLowerCase(); const map = [["baby", /diaper|wipe|formula|baby|pacifier/], ["household", /paper|towel|soap|detergent|trash bag|foil|cleaner|tissue/], ["beverages", /water|juice|coffee|tea|soda|milk(?!.*almond)/], ["produce", /apple|banana|berr|grape|lettuce|spinach|onion|tomato|potato|carrot|pepper|avocado|lemon|lime|herb|cilantro|broccoli|zucchini|cucumber/], ["meat", /chicken|beef|turkey|pork|salmon|fish|shrimp|steak|bacon|sausage/], ["dairy", /egg|cheese|yogurt|butter|cream|milk/], ["bakery", /bread|bun|bagel|tortilla|muffin/], ["frozen", /frozen|ice cream/], ["snacks", /chip|cracker|cookie|bar|popcorn|pretzel/]]; const hit = map.find(([, re]) => re.test(n)); return hit ? hit[0] : null; };
  const addManual = (txt, cat, trip = U.iso(gst.monday)) => { const p = parseItem(txt); const c = cat && cat !== "other" ? cat : guessCat(p.name) || cat || "other"; Store.put("grocery", { name: p.name, qty: p.qty, unit: p.unit, cat: c, trip, source: "manual", got: false }); ui.toast(`Added ${p.name}`); };
  H.groceryAdd = () => {
    ui.sheet({
      title: "Add one-time groceries", eyebrow: "For this week’s list", body: `<form id="ga"><div class="field"><label>Items <span class="faint">(one per line)</span></label><textarea class="input" name="items" rows="5" placeholder="Bananas&#10;2 lb grapes&#10;Diapers size 2"></textarea></div>
        <div class="field"><span class="lbl">Who’s shopping?</span>${ui.whoPicker("who", "family")}</div></form>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-save>Add to list</button></div>`,
      onMount: (el, s) => el.querySelector("[data-save]").onclick = () => { const f = el.querySelector("#ga"), d = ui.formData(f); const lines = d.items.split("\n").map((x) => x.trim()).filter(Boolean); const trip = L.trip().start; lines.forEach((t) => { const p = parseItem(t); Store.put("grocery", { name: p.name, qty: p.qty, unit: p.unit, cat: guessCat(p.name) || "other", trip, who: d.who === "family" ? "" : d.who, source: "manual", got: false }); }); s.close(); ui.toast(`Added ${U.plural(lines.length, "item")}`); },
    });
  };
  /* "Pick out in store": items you'd rather choose yourself (steaks, produce). Remembered by name for future weeks;
     a per-item choice wins. They're left off the copied Fry's list and stay unchecked when the order is placed. */
  const storeKey = (name) => String(name || "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z]+/g, " ").trim();
  const isInStore = (g) => !!g && (g.inStore === true || (g.inStore !== false && (Store.settings().inStoreItems || []).includes(storeKey(g.name))));
  H.isInStore = isInStore;
  const qtyLabel = (g) => { const q = (g.qty || 0) + (g.adj || 0); if (g.staple) return g.need ? "Restock pantry" : "Check the pantry"; const need = L.qtyText(q || null, g.unit); const buy = !g.adj && g.buy; return buy ? `Buy ${buy}` : need; };
  const gotLine = (g) => { const who = g.gotBy && g.gotBy !== "family" && H.member(g.gotBy); const at = g.gotAt ? new Date(g.gotAt) : null;
    const when = at ? (U.iso(at) === U.iso(U.today()) ? U.fmtTime(at) : U.fmtDate(at, { weekday: "short" }) + " " + U.fmtTime(at)) : "";
    return `<div class="g-got">✓ Checked${who ? ` by ${U.esc(who.name)}` : ""}${when ? ` · ${when}` : ""}</div>`; };
  const usedFor = (g) => (g.meals && g.meals.length ? `<div class="g-for">For ${g.meals.map((m) => U.esc(m)).join(" · ")}</div>` : `<div class="g-for">${g.stockId ? "From weekly check" : "One-time item"}</div>`);
  const gRow = (g, ro) => `<div class="gitem ${g.got ? "got" : ""} ${isInStore(g) ? "instore" : ""}">
      ${ro ? "" : `<input type="checkbox" class="check" ${g.got ? "checked" : ""} data-act="gToggle" data-id="${g.id}" aria-label="${U.esc(g.name)}">`}
      <div class="grow" ${ro ? "" : `data-act="gToggle" data-id="${g.id}" role="button"`}><div class="title">${U.esc(g.name)}${isInStore(g) ? ` <span class="g-store">🏪 In store</span>` : ""}</div><div class="sub">${U.esc(qtyLabel(g))}${g.note ? ` · ${U.esc(g.note)}` : ""}</div>${usedFor(g)}${!ro && g.got ? gotLine(g) : ""}</div>
      ${ro ? "" : `<a class="btn sm icon ghost" href="${frysSearch(g.name)}" target="_blank" rel="noopener" aria-label="Find ${U.esc(g.name)} on Fry’s" title="Find on Fry’s">🔍</a>
      <button class="btn sm icon ghost g-store-btn ${isInStore(g) ? "on" : ""}" data-act="gInStore" data-id="${g.id}" aria-pressed="${isInStore(g)}" aria-label="Pick out ${U.esc(g.name)} in the store" title="Pick out in store (not in the Fry’s order)">🏪</button>
      <button class="btn sm icon ghost" data-act="gHave" data-id="${g.id}" aria-label="We have ${U.esc(g.name)}" title="We have it">🏠</button>
      <button class="btn sm icon ghost" data-act="gEdit" data-id="${g.id}" aria-label="Change ${U.esc(g.name)}">${I.edit}</button>`}</div>`;
  const findItem = (id) => H.groceryItems().find((g) => g.id === id) || H.groceryItems(U.addDays(gst.monday, -7)).find((g) => g.id === id);
  const savePlanItem = (g, patch) => Store.put("gstate", Object.assign({ id: g.id, week: g.week, got: g.got, note: g.note, who: g.who, adj: g.adj, need: g.need, inStore: g.inStore }, patch));
  const upd = (g, patch) => (g.source === "plan" ? savePlanItem(g, patch) : Store.patch(g.id, patch));
  H.act("gToggle", (el) => {
    const g = findItem(el.dataset.id); if (!g) return;
    const was = g.got; upd(g, { got: !was, gotAt: Date.now(), gotBy: was ? null : H.me() });
    if (!was && g.stockId && Store.get(g.stockId)) Store.patch(g.stockId, { lastBoughtAt: Date.now() });
    if (!was) ui.toast(`Checked off ${g.name}`, { undo: () => { const x = findItem(g.id); if (x) upd(x, { got: false }); } });
  });
  H.act("gInStore", (el) => {
    const g = findItem(el.dataset.id); if (!g) return;
    const on = !isInStore(g), key = storeKey(g.name), keep = new Set(Store.settings().inStoreItems || []);
    on ? keep.add(key) : keep.delete(key);
    Store.set({ inStoreItems: [...keep] });
    upd(g, on ? { inStore: true, got: false } : { inStore: false });
    ui.toast(on ? `🏪 ${g.name}: pick it out in the store. Left off the Fry’s order, and remembered for next time.` : `${g.name} is back on the Fry’s order`);
  });
  H.act("gQty", (el) => { const g = findItem(el.dataset.id); if (!g) return; const d = +el.dataset.d; if (g.source === "plan") savePlanItem(g, { adj: Math.max(-(g.qty || 0), (g.adj || 0) + d) }); else Store.patch(g.id, { qty: Math.max(0, (g.qty || 0) + d) }); });
  H.act("gWeek", (el) => { const d = +el.dataset.d; gst.monday = d ? U.addDays(gst.monday, 7 * d) : L.tripStart(U.today()); H.render(); });
  H.act("gEdit", (el) => {
    const g = findItem(el.dataset.id); if (!g) return;
    ui.sheet({
      title: g.name, eyebrow: g.source === "plan" ? "From the meal plan" : "Grocery item",
      body: `<form id="ge">${g.source === "manual" ? `<div class="field"><label>Item</label><input class="input" name="name" value="${U.esc(g.name)}"></div><div class="row2"><div class="field"><label>Quantity</label><input class="input" name="qty" type="number" step="0.25" min="0" value="${g.qty || 1}"></div><div class="field"><label>Unit</label><input class="input" name="unit" value="${U.esc(g.unit || "")}"></div></div>
        <div class="field"><label>Aisle</label><select class="input" name="cat">${L.AISLES.map(([k, l]) => `<option value="${k}" ${g.cat === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>` : `<p class="muted small">Used in: ${U.esc((g.meals || []).join(", "))}</p>`}
        ${g.source === "plan" && !g.staple ? `<div class="field"><label>How much to buy ${g.unit ? `<span class="faint">(${U.esc(g.unit)})</span>` : ""}</label><input class="input big" name="amt" type="number" step="0.25" min="0" value="${(g.qty || 0) + (g.adj || 0)}"></div>` : ""}
        <div class="field"><label>Note</label><input class="input" name="note" value="${U.esc(g.note || "")}" placeholder="Brand, size, organic…"></div></form>`,
      foot: `<button class="btn" data-del>🏠 We have it</button><div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save</button></div>`,
      onMount: (el2, s) => {
        const f = el2.querySelector("#ge");
        el2.querySelector("[data-save]").onclick = () => { const d = ui.formData(f); const patch = { note: d.note }; if (g.source === "plan" && d.amt !== undefined && d.amt !== "") patch.adj = +d.amt - (g.qty || 0); if (g.source === "manual") Object.assign(patch, { name: d.name || g.name, qty: +d.qty || 0, unit: d.unit, cat: d.cat }); upd(g, patch); s.close(); };
        el2.querySelector("[data-del]").onclick = () => { s.close(); if (g.source === "plan") { savePlanItem(g, { hidden: true }); ui.toast("Off the list. We have it.", { undo: () => savePlanItem(g, { hidden: false }) }); } else ui.softDelete(g.id, "Off the list"); };
      },
    });
  });
  H.act("clearGot", async () => {
    const items = H.groceryItems(), got = items.filter((g) => g.got);
    if (!(await ui.confirm(`Clear ${U.plural(got.length, "item")} from the cart?`, { ok: "Finish trip", danger: false, detail: "Anything not checked off stays on the list for next time." }))) return;
    got.forEach((g) => (g.source === "plan" ? savePlanItem(g, { hidden: true, got: true }) : Store.del(g.id)));
    items.filter((g) => !g.got && g.source === "manual").forEach((g) => Store.patch(g.id, { carried: true }));
    ui.celebrate("Groceries done!", "🛒", "Unfinished items carried over.");
  });
  H.act("copyList", () => {
    const all = H.groceryItems().filter((g) => !g.got && !g.staple), items = all.filter((g) => !isInStore(g)), store = all.length - items.length;
    const txt = `Fry’s order · ${md(U.iso(gst.monday))} – ${md(U.iso(U.addDays(gst.monday, 6)))}\n\n` + L.AISLES.map(([k, l]) => { const list = items.filter((g) => g.cat === k); return list.length ? `${l.toUpperCase()}\n` + list.map((g) => `☐ ${g.name}${qtyLabel(g) ? " (" + qtyLabel(g).replace(/^Buy /, "") + ")" : ""}`).join("\n") : ""; }).filter(Boolean).join("\n\n");
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => ui.toast(`List copied (${U.plural(items.length, "item")})${store ? ` · ${store} to pick out in store left off` : ""}. Paste it in Notes next to the Fry’s app.`), () => ui.download("frys-list.txt", txt, "text/plain"));
  });
  H.act("toGrocery", () => { gst.monday = L.tripStart(mst.monday); H.go("grocery"); });   /* Meals and Grocery show the same pickup week */

  /* Shopping mode: giant targets, aisle order, works one-handed */
  H.act("shopMode", () => {
    const wrap = document.createElement("div");
    wrap.className = "shop";
    const draw = () => {
      const items = H.groceryItems(), left = items.filter((g) => !g.got).length;
      wrap.innerHTML = `<div class="shop-head"><div><div class="eyebrow">Shopping mode</div><div class="h1">${left ? `${left} to go` : "All done! 🎉"}</div></div>
        <button class="btn" data-x>${I.close} Done shopping</button></div>
        <div class="bar" style="height:12px;margin-bottom:20px"><i style="width:${items.length ? ((items.length - left) / items.length) * 100 : 0}%"></i></div>
        ${L.AISLES.map(([k, l, e]) => { const list = items.filter((g) => g.cat === k); return list.length ? `<div style="font:700 15px var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3);margin:22px 4px 10px">${e} ${l}</div>` + list.map((g) => `<button class="shop-item ${g.got ? "got" : ""}" data-id="${g.id}"><input type="checkbox" class="check" ${g.got ? "checked" : ""} tabindex="-1" aria-hidden="true"><div><div class="t">${U.esc(g.name)}</div><div class="sub">${U.esc(qtyLabel(g))}${g.note ? " · " + U.esc(g.note) : ""}</div>${usedFor(g)}</div></button>`).join("") : ""; }).join("")}`;
    };
    wrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-x]")) { wrap.remove(); H.render(); return; }
      const b = e.target.closest(".shop-item"); if (!b) return;
      const g = findItem(b.dataset.id); if (!g) return;
      upd(g, { got: !g.got, gotAt: Date.now(), gotBy: g.got ? null : H.me() }); navigator.vibrate && navigator.vibrate(8);
      setTimeout(() => { draw(); if (!H.groceryItems().some((x) => !x.got)) ui.celebrate("Cart complete!", "🛒"); }, 40);
    });
    draw(); document.body.appendChild(wrap);
    try { navigator.wakeLock && navigator.wakeLock.request("screen"); } catch (e) {}
  });
})();
