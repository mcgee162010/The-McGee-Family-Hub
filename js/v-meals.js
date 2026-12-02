/* ==========================================================================
   MEALS — weekly planner (drag & drop), recipes, prep
   GROCERY — auto-combined list, manual items, shopping mode, carry-over
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;
  const mst = { monday: U.monday(U.today()), tab: "week" };

  const photo = (r, big) => r.photo ? `<img src="${U.esc(r.photo)}" alt="">` : `<span>${r.emoji || "🍽️"}</span>`;

  /* ---------- Grocery status: when to shop next + what's covered ---------- */
  const md = (iso) => U.fmtDate(U.parse(iso), { weekday: "short", month: "short", day: "numeric" });
  H.groceryBanner = ({ compact = false } = {}) => {
    const g = L.groceryStatus(), nm = L.tripMeals(g.next).length;
    let tone, icon, head, sub, btns = "";
    if (g.rec) {
      tone = g.missing.length ? "warn" : "good"; icon = g.missing.length ? "🟡" : "✅";
      head = `Groceries ordered ${U.relDay(new Date(g.rec.at)).toLowerCase()} · covers ${md(g.start)} – ${md(g.end)}`;
      sub = g.missing.length ? `${U.plural(g.missing.length, "meal")} added after ordering: ${g.missing.slice(0, 3).map((p) => U.esc((Store.get(p.recipe) || {}).name || "")).join(", ")}. Check the pantry or add to the next order.`
        : g.nextRec ? `Next week is ordered too.` : `Next shop: <b>${U.dayName(U.parse(g.next), "long")}, ${md(g.next).replace(/^\w+, /, "")}</b> (${g.daysToNext === 1 ? "tomorrow" : `in ${g.daysToNext} days`})${nm ? ` · ${U.plural(nm, "meal")} planned` : " · no meals planned yet"}`;
      btns = g.nextRec ? "" : `<button class="btn sm" data-act="gTripNext">${I.cart} Next week’s list</button>`;
    } else {
      const cnt = L.tripMeals(g.start).length;
      tone = g.daysToNext <= 0 || g.shopToday ? "bad" : "warn"; icon = "🛒";
      head = g.shopToday ? "Shopping day: groceries not ordered yet" : `Groceries for ${md(g.start)} – ${md(g.end)} aren’t marked as ordered`;
      sub = cnt ? `${U.plural(cnt, "meal")} need groceries. Already ordered? Mark it so we know what’s covered.` : "No meals planned for this trip yet.";
      btns = `<button class="btn sm primary" data-act="gMarkOrdered" data-trip="${g.start}">${I.check} Mark as ordered</button><button class="btn sm" data-act="gTripThis">${I.cart} See list</button>`;
    }
    return `<div class="gbanner ${tone} ${compact ? "compact" : ""}"><span class="gb-i" aria-hidden="true">${icon}</span><div class="grow"><div class="gb-h">${head}</div><div class="small muted">${sub}</div></div>${compact ? `<a class="link" href="#grocery">Grocery ›</a>` : `<div class="gb-b">${btns}</div>`}</div>`;
  };
  const markOrdered = async (trip) => {
    const meals = L.tripMeals(trip);
    if (!(await ui.confirm(`Mark groceries for ${md(trip)} – ${md(U.iso(U.addDays(U.parse(trip), 6)))} as ordered?`, { ok: "Mark ordered", danger: false, detail: `Covers ${U.plural(meals.length, "planned meal")}. Meals added later will be flagged so nothing gets missed.` }))) return;
    Store.put("trip", { id: "trip_" + trip, start: trip, at: Date.now(), by: H.me(), meals: meals.map((p) => p.id) });
    // Clear the list for that trip so it reads as done
    H.groceryItems(U.parse(trip)).forEach((g) => (g.source === "plan" ? savePlanItem(g, { got: true }) : Store.patch(g.id, { got: true, gotAt: Date.now() })));
    ui.toast("Marked as ordered");
  };
  H.act("gMarkOrdered", (el) => markOrdered(el.dataset.trip));
  H.act("gUnmark", async (el) => { if (!(await ui.confirm("Undo “ordered” for this trip?", { ok: "Undo", danger: false }))) return; Store.del("trip_" + el.dataset.trip); });
  H.act("gTripThis", () => { gst.monday = L.tripStart(U.today()); H.go("grocery"); H.render(); });
  H.act("gTripNext", () => { gst.monday = U.addDays(L.tripStart(U.today()), 7); H.go("grocery"); H.render(); });

  H.view("meals", () => {
    const mon = mst.monday, days = [...Array(7)].map((_, i) => U.addDays(mon, i)), today = U.today();
    const plans = L.planWeek(mon);
    const favs = Store.all("recipe", (r) => r.fav).sort((a, b) => a.name.localeCompare(b.name));
    const ahead = Object.values(plans).flat().map((p) => ({ p, r: Store.get(p.recipe) })).filter((x) => x.r && (x.r.tags || []).some((t) => ["make-ahead", "leftovers", "instant-pot"].includes(t)));
    const prepTasks = Store.all("prep", (t) => t.week === U.iso(mon)).sort((a, b) => (a.date || "").localeCompare(b.date || ""));
    return `
      <div class="page-head"><div><div class="eyebrow">Meal Planner</div><h1 class="display">What’s for dinner?</h1></div>
        <div class="actions"><button class="btn" data-act="mealsTab" data-t="${mst.tab === "week" ? "recipes" : "week"}">${mst.tab === "week" ? "📖 Recipe box" : "🗓️ Week view"}</button><button class="btn primary" data-act="newRecipe">${I.plus} New recipe</button></div></div>
      ${mst.tab === "recipes" ? recipeBox() : `
      <div class="cal-bar"><div class="nav"><button class="btn icon sm" data-act="mealWeek" data-d="-1" aria-label="Previous week">${I.left}</button>
        <div class="ttl">${U.fmtDate(mon, { month: "short", day: "numeric" })} – ${U.fmtDate(days[6], { month: "short", day: "numeric" })}</div>
        <button class="btn icon sm" data-act="mealWeek" data-d="1" aria-label="Next week">${I.right}</button><button class="btn sm" data-act="mealWeek" data-d="0">This week</button></div>
        <div class="actions" style="display:flex;gap:8px"><button class="btn sm" data-act="copyWeek">${I.copy} Copy last week</button><button class="btn sm soft" data-act="toGrocery">${I.cart} Build grocery list</button></div></div>
      ${H.groceryBanner()}
      <div class="card" style="padding:16px;margin-bottom:var(--gap)">
        <div class="mweek" role="grid" aria-label="Meal plan">
          <div></div>${days.map((d) => `<div class="dh ${U.sameDay(d, today) ? "today" : ""} ${L.tripRec(L.trip(d).start) ? "stocked" : ""}"><div class="eyebrow">${U.dayName(d)}</div><div class="d">${d.getDate()}</div>${U.iso(d) === L.trip(d).start ? `<div class="shopday" title="Shopping day">🛒</div>` : ""}</div>`).join("")}
          ${L.SLOTS.map(([slot, label, emoji]) => `<div class="rh">${emoji} ${label}</div>` + days.map((d) => {
            const iso = U.iso(d), p = (plans[iso] || []).find((x) => x.slot === slot), r = p && Store.get(p.recipe);
            return `<div class="slot" data-drop="${iso}|${slot}">${r ? `<button class="mcard" draggable="true" data-drag="${p.id}" data-act="openPlan" data-id="${p.id}" style="${r.g ? `--g:${r.g}` : ""}">
                <div class="ph">${photo(r)}</div><div class="tx"><div class="title">${U.esc(r.name)}</div><div class="tiny">${p.leftover ? `Leftovers · ${L.leftoverServings(p)}` : `${L.servings(p) ? "Serves " + L.servings(p) : r.prep + r.cook ? r.prep + r.cook + " min" : ""}${p.cook && p.cook !== "family" ? ` · ${U.esc((H.member(p.cook) || {}).name || "")}` : ""}`}</div></div>${r.fav ? `<span class="fav">❤️</span>` : ""}${!p.leftover && L.tripRec(L.trip(d).start) ? (L.inOrder(p) ? `<span class="ord ok" title="Ingredients ordered">✓</span>` : `<span class="ord miss" title="Added after the order">!</span>`) : ""}</button>`
              : `<button class="btn ghost" style="width:100%;height:100%;min-height:104px;color:var(--ink-3)" data-act="planSlot" data-date="${iso}" data-slot="${slot}" aria-label="Plan ${label} ${U.dayName(d, "long")}">${I.plus}</button>`}</div>`;
          }).join("")).join("")}
        </div>
        <p class="tiny faint" style="margin:10px 0 0">✓ = ingredients ordered · ! = added after ordering · 🛒 = shopping day. Drag a meal to another day to move it. Tap a meal to see the recipe, change it, duplicate it or remove it.</p>
      </div>
      <div class="grid" style="grid-template-columns:1.2fr 1fr;align-items:start">
        <div class="card"><div class="card-head"><div class="h2"><span class="ico">${I.chef}</span>Meal prep</div><button class="btn sm soft" data-act="newPrep">${I.plus} Prep task</button></div>
          <div class="list">${prepTasks.length ? prepTasks.map((t) => `<div class="item ${t.done ? "done" : ""}"><input type="checkbox" class="check" ${t.done ? "checked" : ""} data-act="togglePrep" data-id="${t.id}" aria-label="${U.esc(t.title)}"><div class="grow"><div class="title">${U.esc(t.title)}</div><div class="small muted">${t.date ? U.relDay(U.parse(t.date)) : "Any day"}${t.who && t.who !== "family" ? " · " + U.esc((H.member(t.who) || {}).name || "") : ""}${t.mins ? ` · ${t.mins} min` : ""}</div></div><button class="btn sm icon ghost" data-act="editPrep" data-id="${t.id}" aria-label="Edit">${I.edit}</button></div>`).join("")
            : `<div class="empty" style="padding:16px">No prep tasks yet. <button class="link" data-act="suggestPrep">Suggest from this week’s menu</button></div>`}</div></div>
        <div class="card"><div class="card-head"><div class="h2"><span class="ico">${I.clock}</span>Make ahead</div></div>
          <div class="list">${ahead.length ? [...new Map(ahead.map((x) => [x.r.id, x])).values()].map(({ p, r }) => `<div class="item"><span style="font-size:26px">${r.emoji}</span><div class="grow"><div class="title">${U.esc(r.name)}</div><div class="small muted">For ${U.dayName(U.parse(p.date), "long")} · ${(r.tags || []).filter((t) => ["make-ahead", "leftovers", "instant-pot"].includes(t)).join(", ")}</div></div></div>`).join("") : `<div class="empty" style="padding:16px">Recipes tagged “make-ahead” show up here.</div>`}</div>
          ${favs.length ? `<div class="eyebrow" style="margin:16px 0 8px">❤️ Favorites</div><div style="display:flex;flex-wrap:wrap;gap:8px">${favs.map((r) => `<span class="chip" draggable="true" data-dragrecipe="${r.id}" style="cursor:grab">${r.emoji} ${U.esc(r.name)}</span>`).join("")}</div><p class="tiny faint">Drag a favorite onto any day.</p>` : ""}
        </div>
      </div>`}`;
  });
  H.act("mealsTab", (el) => { mst.tab = el.dataset.t; H.render(); });
  H.act("mealWeek", (el) => { const d = +el.dataset.d; mst.monday = d ? U.addDays(mst.monday, 7 * d) : U.monday(U.today()); H.render(); });

  /* Drag & drop between slots (mouse + touch via pointer events) */
  let drag = null;
  document.addEventListener("dragstart", (e) => {
    const p = e.target.closest("[data-drag]"), r = e.target.closest("[data-dragrecipe]");
    if (!p && !r) return;
    drag = p ? { plan: p.dataset.drag } : { recipe: r.dataset.dragrecipe };
    e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", "x");
    (p || r).classList.add("dragging");
  });
  document.addEventListener("dragend", (e) => { ui.$$(".dragging").forEach((x) => x.classList.remove("dragging")); ui.$$(".slot.drop").forEach((x) => x.classList.remove("drop")); });
  document.addEventListener("dragover", (e) => { const s = e.target.closest("[data-drop]"); if (!s || !drag) return; e.preventDefault(); ui.$$(".slot.drop").forEach((x) => x !== s && x.classList.remove("drop")); s.classList.add("drop"); });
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
    ui.$$(".slot.drop").forEach((x) => x !== s && x.classList.remove("drop")); if (s) s.classList.add("drop"); touch.over = s;
  }, { passive: false });
  /* If iOS cancels the gesture (scroll, notification), reset so nothing stays stuck mid-drag. */
  document.addEventListener("touchcancel", () => { if (!touch) return; clearTimeout(touch.t); touch.card.classList.remove("dragging"); ui.$$(".slot.drop").forEach((x) => x.classList.remove("drop")); touch = null; });
  /* Long-press opens the iOS context menu on images; suppress it on meal cards so drag works. */
  document.addEventListener("contextmenu", (e) => { if (e.target.closest("[data-drag]")) e.preventDefault(); });
  document.addEventListener("touchend", (e) => {
    if (!touch) return; clearTimeout(touch.t);
    if (touch.active) { e.preventDefault(); touch.card.classList.remove("dragging"); if (touch.over) { drag = { plan: touch.id }; dropOn(touch.over.dataset.drop); drag = null; } ui.$$(".slot.drop").forEach((x) => x.classList.remove("drop")); }
    touch = null;
  });
  const dropOn = (key) => {
    const [date, slot] = key.split("|");
    const target = L.planFor(date).find((x) => x.slot === slot);
    if (drag.plan) {
      const src = Store.get(drag.plan); if (!src || (src.date === date && src.slot === slot)) return;
      if (target) Store.patch(target.id, { date: src.date, slot: src.slot });
      Store.patch(src.id, { date, slot });
      ui.toast(target ? "Swapped meals" : `Moved to ${U.dayName(U.parse(date), "long")}`);
    } else if (drag.recipe) {
      if (target) Store.patch(target.id, { recipe: drag.recipe, demo: false }); else Store.put("plan", { date, slot, recipe: drag.recipe, cook: "family" });
      ui.toast("Added to the plan");
    }
  };

  /* Pick a recipe for a slot */
  H.mealPick = ({ date, slot, planId }) => {
    const all = Store.all("recipe").sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name));
    const sl = L.SLOTS.find((x) => x[0] === slot);
    const s = ui.sheet({
      title: `${sl[1]} · ${U.fmtDate(U.parse(date), { weekday: "long", month: "short", day: "numeric" })}`, wide: true,
      body: `<input class="input" id="rq" placeholder="Search recipes…" style="margin-bottom:12px">
        <div class="field"><span class="lbl">Who’s cooking?</span>${ui.whoPicker("cook", "family")}</div>
        <div id="rlist" class="grid" style="grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px"></div>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn soft" data-new>${I.plus} New recipe</button></div>`,
      onMount: (el) => {
        const q = el.querySelector("#rq"), list = el.querySelector("#rlist");
        const draw = () => {
          const t = q.value.trim().toLowerCase();
          const rs = all.filter((r) => !t || r.name.toLowerCase().includes(t) || (r.tags || []).some((x) => x.includes(t)));
          const bySlot = rs.filter((r) => (r.tags || []).includes(slot)), rest = rs.filter((r) => !(r.tags || []).includes(slot));
          list.innerHTML = [...bySlot, ...rest].map((r) => `<button class="mcard" data-r="${r.id}" style="cursor:pointer;${r.g ? `--g:${r.g}` : ""}"><div class="ph" style="height:70px">${photo(r)}</div><div class="tx"><div class="title">${U.esc(r.name)}</div><div class="tiny">${r.prep + r.cook ? r.prep + r.cook + " min · " : ""}serves ${r.serves || "?"}</div></div>${r.fav ? '<span class="fav">❤️</span>' : ""}</button>`).join("") || `<div class="empty">No recipes match.</div>`;
          list.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
            const cook = el.querySelector("input[name=cook]").value || "family";
            const existing = planId ? Store.get(planId) : L.planFor(date).find((x) => x.slot === slot);
            if (existing) Store.patch(existing.id, { recipe: b.dataset.r, cook, demo: false, leftover: false, auto: true }); else Store.put("plan", { date, slot, recipe: b.dataset.r, cook, auto: true });
            s.close(); ui.toast("Meal planned");
          }));
        };
        q.addEventListener("input", draw); draw();
        el.querySelector("[data-new]").onclick = () => { s.close(); H.recipeForm({ tags: [slot] }, { date, slot }); };
      },
    });
  };
  H.act("planSlot", (el) => H.mealPick({ date: el.dataset.date, slot: el.dataset.slot }));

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
            ${p.notes || r.notes ? `<div class="h3" style="margin:14px 0 6px">Notes</div><p class="muted">${U.esc(p.notes || r.notes)}</p>` : ""}</div>
        </div>`,
      foot: `<button class="btn danger" data-a="remove">${I.trash} Remove</button><div class="r"><button class="btn" data-a="fav">${r.fav ? I.heartFill : I.heart} ${r.fav ? "Favorite" : "Save favorite"}</button><button class="btn" data-a="dup">${I.copy} Duplicate</button><button class="btn" data-a="swap">Change</button><button class="btn primary" data-a="edit">${I.edit} Edit recipe</button></div>`,
      onMount: (el2) => el2.querySelectorAll("[data-a]").forEach((b) => (b.onclick = () => {
        const a = b.dataset.a; s.close();
        if (a === "remove") ui.softDelete(p.id, "Meal removed");
        if (a === "fav") { Store.patch(r.id, { fav: !r.fav }); ui.toast(r.fav ? "Removed from favorites" : "Saved to favorites ❤️"); }
        if (a === "swap") H.mealPick({ date: p.date, slot: p.slot, planId: p.id });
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
    const prev = U.addDays(mst.monday, -7), src = Object.values(L.planWeek(prev)).flat();
    if (!src.length) { ui.toast("Last week has no meals to copy"); return; }
    if (Object.values(L.planWeek(mst.monday)).flat().length && !(await ui.confirm("Replace this week’s meals with last week’s?", { ok: "Replace", danger: false }))) return;
    Object.values(L.planWeek(mst.monday)).flat().forEach((p) => Store.del(p.id));
    src.forEach((p) => Store.put("plan", { date: U.iso(U.addDays(U.parse(p.date), 7)), slot: p.slot, recipe: p.recipe, cook: p.cook }));
    ui.toast(`Copied ${src.length} meals`);
  });

  /* Recipe box */
  const recipeBox = () => {
    const rs = Store.all("recipe").sort((a, b) => (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || a.name.localeCompare(b.name));
    return `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(220px,1fr))">${rs.map((r) => `<button class="mcard" style="min-height:220px;cursor:pointer;${r.g ? `--g:${r.g}` : ""}" data-act="editRecipe" data-id="${r.id}">
      <div class="ph" style="height:120px;font-size:52px">${photo(r)}</div><div class="tx" style="padding:12px 14px"><div class="title" style="font-size:16px">${U.esc(r.name)}</div><div class="tiny" style="margin-top:6px">${r.prep + r.cook ? r.prep + r.cook + " min · " : ""}serves ${r.serves || "?"} ${r.demo ? "· sample" : ""}</div></div>${r.fav ? '<span class="fav" style="font-size:18px">❤️</span>' : ""}</button>`).join("")}</div>`;
  };
  H.act("editRecipe", (el) => H.recipeForm(Store.get(el.dataset.id)));
  H.act("newRecipe", () => H.recipeForm({}));

  /* Recipe form */
  const EMO = ["🍳", "🥞", "🧁", "🥣", "🫐", "🥤", "🥗", "🥪", "🌮", "🍔", "🍝", "🍲", "🐟", "🍗", "🥩", "🍋", "🫑", "🍕", "🍎", "🥚", "🥡", "🍪"];
  H.recipeForm = (r = {}, planAfter) => {
    const isNew = !r.id;
    const ing = (r.ingredients && r.ingredients.length ? r.ingredients : [{}, {}, {}]);
    const row = (g = {}) => `<div class="ing-row"><input class="input" name="q" inputmode="decimal" placeholder="Qty" value="${g.q ?? ""}"><input class="input" name="unit" placeholder="Unit" value="${U.esc(g.unit || "")}"><input class="input" name="item" placeholder="Ingredient" value="${U.esc(g.item || "")}">
      <select class="input aisle" name="aisle">${L.AISLES.map(([k, l]) => `<option value="${k}" ${g.aisle === k ? "selected" : ""}>${l}</option>`).join("")}</select><button type="button" class="btn sm icon ghost" data-rm aria-label="Remove">${I.close}</button></div>`;
    ui.sheet({
      title: isNew ? "New recipe" : "Edit recipe", eyebrow: r.demo ? "Sample recipe" : "", wide: true,
      body: `<form id="recf">
        <div class="recipe-ph" id="rph" style="height:150px;${r.g ? `--g:${r.g}` : ""}">${photo(r, true)}<label class="btn sm" style="position:absolute;right:12px;bottom:12px">${I.upload} Photo<input type="file" accept="image/*" hidden id="rphoto"></label></div>
        <input type="hidden" name="photo" value="${U.esc(r.photo || "")}">
        <div class="field"><label>Meal name</label><input class="input" name="name" required value="${U.esc(r.name || "")}" placeholder="Grandma’s chili"></div>
        <div class="field"><span class="lbl">Icon</span>${ui.emojiPicker("emoji", r.emoji || "🍽️", EMO)}</div>
        <div class="row3"><div class="field"><label>Serves</label><input class="input" type="number" name="serves" min="1" value="${r.serves || 3}"></div><div class="field"><label>Prep (min)</label><input class="input" type="number" name="prep" min="0" value="${r.prep || 0}"></div><div class="field"><label>Cook (min)</label><input class="input" type="number" name="cook" min="0" value="${r.cook || 0}"></div></div>
        <div class="field"><span class="lbl">Good for</span><div class="pick text" data-pick="tags" data-multi="1"><input type="hidden" name="tags" value="${(r.tags || []).join(",")}">${["breakfast", "lunch", "dinner", "snack", "make-ahead", "leftovers", "kid-favorite", "quick", "instant-pot"].map((t) => `<button type="button" class="${(r.tags || []).includes(t) ? "on" : ""}" data-v="${t}">${t}</button>`).join("")}</div></div>
        <div class="field"><span class="lbl">Ingredients <span class="faint">(these build the grocery list)</span></span><div id="ings">${ing.map(row).join("")}</div><button type="button" class="btn sm soft" id="addIng">${I.plus} Add ingredient</button></div>
        <div class="field"><label>Steps <span class="faint">(one per line)</span></label><textarea class="input" name="steps" rows="6">${U.esc(r.steps || "")}</textarea></div>
        <div class="field"><label>Notes</label><textarea class="input" name="notes">${U.esc(r.notes || "")}</textarea></div>
      </form>`,
      foot: `${!isNew ? `<button class="btn danger" data-del>${I.trash} Delete</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${isNew ? "Save recipe" : "Save"}</button></div>`,
      onMount: (el, s) => {
        const f = el.querySelector("#recf"), ings = el.querySelector("#ings");
        el.querySelector("#addIng").onclick = () => { ings.insertAdjacentHTML("beforeend", row()); ings.lastElementChild.querySelector("[name=q]").focus(); };
        ings.addEventListener("click", (e) => { const b = e.target.closest("[data-rm]"); if (b) b.parentElement.remove(); });
        el.querySelector("#rphoto").onchange = async (e) => { const file = e.target.files[0]; if (!file) return; const src = await ui.readImage(file, 900); f.photo.value = src; el.querySelector("#rph").firstElementChild.outerHTML = `<img src="${src}" alt="">`; };
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          const ingredients = ui.$$(".ing-row", ings).map((rw) => ({ q: rw.querySelector("[name=q]").value.trim() === "" ? null : parseFloat(rw.querySelector("[name=q]").value.replace(/[^\d./]/g, "").replace(/^(\d+)\/(\d+)$/, (_, a, b) => a / b)) || null, unit: rw.querySelector("[name=unit]").value.trim(), item: rw.querySelector("[name=item]").value.trim(), aisle: rw.querySelector("[name=aisle]").value })).filter((g) => g.item);
          const rec = Store.put("recipe", Object.assign({}, r, { name: d.name, emoji: d.emoji, serves: +d.serves || 1, prep: +d.prep || 0, cook: +d.cook || 0, tags: d.tags ? d.tags.split(",") : [], ingredients, steps: d.steps, notes: d.notes, photo: d.photo, demo: false }));
          s.close(); ui.toast(isNew ? "Recipe saved" : "Recipe updated");
          if (planAfter) Store.put("plan", { date: planAfter.date, slot: planAfter.slot, recipe: rec.id, cook: "family" });
        };
        const del = el.querySelector("[data-del]");
        if (del) del.onclick = async () => {
          const used = Store.all("plan", (p) => p.recipe === r.id).length;
          if (!(await ui.confirm(`Delete “${r.name}”?`, { detail: used ? `It’s on the meal plan ${U.plural(used, "time")}. Those meals will be removed too.` : "" }))) return;
          s.close(); Store.all("plan", (p) => p.recipe === r.id).forEach((p) => Store.del(p.id)); ui.softDelete(r.id, "Recipe deleted");
        };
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
        el.querySelector("[data-save]").onclick = () => { if (!f.reportValidity()) return; const d = ui.formData(f); Store.put("prep", Object.assign({}, t, d, { week: U.iso(mst.monday), mins: +d.mins || 0 })); s.close(); };
        const del = el.querySelector("[data-del]"); if (del) del.onclick = () => { s.close(); ui.softDelete(t.id, "Prep task removed"); };
      },
    });
  };
  H.act("newPrep", () => prepForm());
  H.act("editPrep", (el) => prepForm(Store.get(el.dataset.id)));
  H.act("togglePrep", (el) => { const t = Store.get(el.dataset.id); Store.patch(t.id, { done: !t.done, doneAt: Date.now() }); if (!t.done) ui.toast("Prep done ✓"); });
  H.act("suggestPrep", () => {
    const plans = Object.values(L.planWeek(mst.monday)).flat(), sun = U.iso(U.addDays(mst.monday, 6)), seen = new Set();
    plans.forEach((p) => { const r = Store.get(p.recipe); if (!r || seen.has(r.id) || !(r.tags || []).some((t) => ["make-ahead", "instant-pot"].includes(t))) return; seen.add(r.id); Store.put("prep", { week: U.iso(mst.monday), title: `Make ${r.name.toLowerCase()}`, date: U.iso(U.addDays(U.parse(p.date), -1)) < U.iso(mst.monday) ? U.iso(mst.monday) : U.iso(U.addDays(U.parse(p.date), -1)), mins: r.prep + r.cook, who: "family" }); });
    Store.put("prep", { week: U.iso(mst.monday), title: "Wash & chop produce for the week", date: U.iso(mst.monday), mins: 30, who: "family" });
    ui.toast("Prep plan created");
  });

  /* ==========================================================================
     GROCERY
     ========================================================================== */
  const gst = { monday: L.tripStart(U.today()) };
  const fromPlan = (monday) => {
    return L.combine(monday, 7).map((g) => {
      const id = `gp_${U.iso(monday)}_${(g.name + "|" + g.unit).toLowerCase().replace(/[^a-z0-9|]+/g, "-")}`;
      const sv = Store.get(id) || {};
      return { id, name: g.name, qty: g.qty, unit: g.unit, buy: L.buyText(g.name, g.qty, g.unit), cat: g.cat, staple: g.staple, meals: g.meals, source: "plan", week: U.iso(monday), got: !!sv.got, hidden: !!sv.hidden, note: sv.note || "", who: sv.who || "", adj: sv.adj || 0 };
    }).filter((g) => !g.hidden);
  };
  const manual = () => Store.all("grocery").filter((g) => !g.hidden && (!g.trip || g.trip <= U.iso(U.addDays(gst.monday, 6))));
  H.groceryItems = (monday = gst.monday) => [...fromPlan(monday), ...manual()];

  /* Week picker + that trip's menu, at the top of the grocery list */
  const tripBar = () => {
    const start = gst.monday, end = U.addDays(start, 6), isNow = U.iso(start) === L.trip().start, today = U.iso(U.today());
    const days = [...Array(7)].map((_, i) => U.addDays(start, i));
    const SL = { breakfast: "🍳", lunch: "🥗", dinner: "🍽️", snack: "🍎" };
    return `<section class="card tripbar">
      <div class="tb-head">
        <button class="btn icon" data-act="gWeek" data-d="-1" aria-label="Previous week">${I.left}</button>
        <div class="tb-title"><div class="eyebrow">${isNow ? "This week’s groceries" : U.iso(start) > L.trip().start ? "Upcoming groceries" : "Past groceries"}</div><div class="h2">${U.fmtDate(start, { weekday: "short", month: "short", day: "numeric" })} – ${U.fmtDate(end, { weekday: "short", month: "short", day: "numeric" })}</div></div>
        <button class="btn icon" data-act="gWeek" data-d="1" aria-label="Next week">${I.right}</button>
        ${isNow ? "" : `<button class="btn sm" data-act="gWeek" data-d="0">This week</button>`}
      </div>
      <div class="tb-days" role="list">${days.map((d) => {
        const iso = U.iso(d), plans = L.planFor(iso).filter((p) => p.recipe && Store.get(p.recipe));
        const din = plans.find((p) => p.slot === "dinner"), r = din && Store.get(din.recipe), others = plans.filter((p) => p !== din);
        return `<div class="tb-day ${iso === today ? "today" : ""}" role="listitem">
          <div class="tb-dn"><span class="eyebrow">${U.dayName(d)}</span><b>${d.getDate()}</b></div>
          ${r ? `<button class="tb-meal" data-act="openPlan" data-id="${din.id}"><span>${r.emoji || "🍽️"}</span><span class="tb-mt">${din.leftover ? "Leftovers: " : ""}${U.esc(r.name)}</span></button>` : `<button class="tb-meal empty" data-act="planSlot" data-date="${iso}" data-slot="dinner">${I.plus} Dinner</button>`}
          ${others.length ? `<div class="tb-more">${others.map((p) => `<span title="${U.esc((Store.get(p.recipe) || {}).name || "")}">${SL[p.slot] || "•"}</span>`).join("")}</div>` : ""}
        </div>`; }).join("")}</div>
    </section>`;
  };

  /* Banner for whichever trip the grocery list is showing */
  const tripBanner = () => {
    const t = U.iso(gst.monday), rec = L.tripRec(t), meals = L.tripMeals(t), end = U.iso(U.addDays(gst.monday, 6));
    if (rec) { const late = meals.filter((p) => !L.inOrder(p)); return `<div class="gbanner ${late.length ? "warn" : "good"}"><span class="gb-i">${late.length ? "🟡" : "✅"}</span><div class="grow"><div class="gb-h">Ordered ${U.relDay(new Date(rec.at)).toLowerCase()}${rec.by && H.member(rec.by) ? ` by ${U.esc(H.member(rec.by).name)}` : ""} · ${md(t)} – ${md(end)}</div><div class="small muted">${late.length ? `Not in the order: ${late.map((p) => U.esc((Store.get(p.recipe) || {}).name || "")).join(", ")}` : `Covers all ${U.plural(meals.length, "planned meal")}.`}</div></div><div class="gb-b"><button class="btn sm ghost" data-act="gUnmark" data-trip="${t}">Undo</button></div></div>`; }
    return `<div class="gbanner warn"><span class="gb-i">🛒</span><div class="grow"><div class="gb-h">Trip ${md(t)} – ${md(end)} · not ordered yet</div><div class="small muted">${meals.length ? `Covers ${U.plural(meals.length, "planned meal")}. When you place the order (Fry’s pickup or in store), mark it here.` : "No meals planned for this trip yet."}</div></div><div class="gb-b"><button class="btn sm primary" data-act="gMarkOrdered" data-trip="${t}">${I.check} Mark as ordered</button></div></div>`;
  };

  H.view("grocery", () => {
    const items = H.groceryItems();
    const left = items.filter((g) => !g.got), got = items.filter((g) => g.got);
    const byCat = (list) => L.AISLES.map(([k, l, e]) => [k, l, e, list.filter((g) => g.cat === k)]).filter((x) => x[3].length);
    return `
      <div class="page-head"><div><div class="eyebrow">Smart Grocery List</div><h1 class="display">Let’s stock up</h1></div>
        <div class="actions"><button class="btn primary" data-act="shopMode" ${left.length ? "" : "disabled"}>${I.cart} Shopping mode</button></div></div>
      ${tripBar()}
      ${tripBanner()}
      <div class="gro">
        <div>
          <form class="add-bar" id="gadd" autocomplete="off"><input class="input" name="name" placeholder="Add an item… (e.g. 2 lb grapes)" aria-label="Add grocery item">
            <select class="input" name="cat" style="max-width:190px" aria-label="Aisle">${L.AISLES.map(([k, l]) => `<option value="${k}">${l}</option>`).join("")}</select>
            <button class="btn primary">${I.plus} Add</button></form>
          ${left.length ? byCat(left).map(([k, l, e, list]) => `<div class="gcat"><div class="gcat-h"><span class="e">${e}</span><div class="h3">${l}</div><span class="chip">${list.length}</span></div>${list.map(gRow).join("")}</div>`).join("") : `<div class="card empty"><div class="art">🧺</div>All done! Nothing left to buy.</div>`}
          ${got.length ? `<details class="gcat" ${left.length ? "" : "open"}><summary class="gcat-h" style="cursor:pointer;list-style:none"><span class="e">✅</span><div class="h3">In the cart</div><span class="chip">${got.length}</span></summary><div style="margin-top:8px">${got.map(gRow).join("")}</div></details>` : ""}
        </div>
        <aside class="grid" style="position:sticky;top:20px">
          <div class="card"><div class="h3">Trip summary</div>
            <div style="display:flex;align-items:center;gap:16px;margin:14px 0"><div class="ring" style="--p:${items.length ? Math.round((got.length / items.length) * 100) : 0};--s:76px"><span class="num" style="font-size:16px">${got.length}/${items.length}</span></div><div class="small muted">${left.length ? `${left.length} items left` : "Everything’s in the cart"}</div></div>
            <div style="display:flex;flex-direction:column;gap:8px">
              <button class="btn sm" data-act="clearGot" ${got.length ? "" : "disabled"}>${I.check} Finish trip &amp; clear the cart</button>
              <button class="btn sm" data-act="copyList">${I.copy} Copy list</button>
            </div>
            <p class="tiny faint" style="margin:12px 0 0">Unchecked items carry over to the next trip automatically.</p></div>
          <div class="card"><div class="h3" style="margin-bottom:8px">From the meal plan</div><p class="small muted" style="margin:0">${fromPlan(gst.monday).length} ingredients combined from ${new Set(Object.values(L.planWeek(gst.monday)).flat().map((p) => p.recipe)).size} recipes. Change a recipe’s ingredients and this list updates by itself.</p></div>
        </aside>
      </div>`;
  });
  H.views.grocery.after = (root) => {
    const f = root.querySelector("#gadd");
    f.onsubmit = (e) => { e.preventDefault(); const d = ui.formData(f); if (!d.name) return; addManual(d.name, d.cat); f.name.value = ""; f.name.focus(); };
  };
  const parseItem = (txt) => { const m = txt.match(/^\s*(\d+(?:\.\d+)?|\d+\/\d+)\s*([a-zA-Z]+\.?)?\s+(.+)$/); if (!m) return { name: txt.trim(), qty: 1, unit: "" }; const units = ["lb", "lbs", "oz", "cup", "cups", "bag", "bags", "box", "boxes", "can", "cans", "jar", "jars", "pack", "packs", "dozen", "gal", "bunch", "head", "heads", "loaf"]; const q = m[1].includes("/") ? m[1].split("/").reduce((a, b) => a / b) : +m[1]; if (m[2] && units.includes(m[2].toLowerCase().replace(".", ""))) return { name: m[3].trim(), qty: q, unit: m[2].toLowerCase() }; return { name: ((m[2] || "") + " " + m[3]).trim(), qty: q, unit: "" }; };
  const guessCat = (n) => { n = n.toLowerCase(); const map = [["baby", /diaper|wipe|formula|baby|pacifier/], ["household", /paper|towel|soap|detergent|trash bag|foil|cleaner|tissue/], ["beverages", /water|juice|coffee|tea|soda|milk(?!.*almond)/], ["produce", /apple|banana|berr|grape|lettuce|spinach|onion|tomato|potato|carrot|pepper|avocado|lemon|lime|herb|cilantro|broccoli|zucchini|cucumber/], ["meat", /chicken|beef|turkey|pork|salmon|fish|shrimp|steak|bacon|sausage/], ["dairy", /egg|cheese|yogurt|butter|cream|milk/], ["bakery", /bread|bun|bagel|tortilla|muffin/], ["frozen", /frozen|ice cream/], ["snacks", /chip|cracker|cookie|bar|popcorn|pretzel/]]; const hit = map.find(([, re]) => re.test(n)); return hit ? hit[0] : null; };
  const addManual = (txt, cat) => { const p = parseItem(txt); const c = cat && cat !== "other" ? cat : guessCat(p.name) || cat || "other"; Store.put("grocery", { name: p.name, qty: p.qty, unit: p.unit, cat: c, source: "manual", got: false }); ui.toast(`Added ${p.name}`); };
  H.groceryAdd = () => {
    ui.sheet({
      title: "Add groceries", body: `<form id="ga"><div class="field"><label>Items <span class="faint">(one per line)</span></label><textarea class="input" name="items" rows="5" placeholder="Bananas&#10;2 lb grapes&#10;Diapers size 2"></textarea></div>
        <div class="field"><span class="lbl">Who’s shopping?</span>${ui.whoPicker("who", "family")}</div></form>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn primary" data-save>Add to list</button></div>`,
      onMount: (el, s) => el.querySelector("[data-save]").onclick = () => { const f = el.querySelector("#ga"), d = ui.formData(f); const lines = d.items.split("\n").map((x) => x.trim()).filter(Boolean); lines.forEach((t) => { const p = parseItem(t); Store.put("grocery", { name: p.name, qty: p.qty, unit: p.unit, cat: guessCat(p.name) || "other", who: d.who === "family" ? "" : d.who, source: "manual", got: false }); }); s.close(); ui.toast(`Added ${U.plural(lines.length, "item")}`); },
    });
  };
  const qtyLabel = (g) => { const q = (g.qty || 0) + (g.adj || 0); if (g.staple) return "Pantry staple"; const need = L.qtyText(q || null, g.unit); const buy = !g.adj && g.buy; return buy ? `Buy ${buy} · ${need} needed` : need; };
  const gRow = (g) => `<div class="gitem ${g.got ? "got" : ""}">
      <input type="checkbox" class="check" ${g.got ? "checked" : ""} data-act="gToggle" data-id="${g.id}" aria-label="${U.esc(g.name)}">
      <div class="grow"><div class="title">${U.esc(g.name)}</div><div class="sub">${U.esc(qtyLabel(g))}${g.meals ? ` · for ${U.esc(g.meals.slice(0, 2).join(", "))}${g.meals.length > 2 ? "…" : ""}` : ""}${g.note ? ` · 📝 ${U.esc(g.note)}` : ""}${g.carried ? " · carried over" : ""}</div></div>
      ${g.who ? ui.avatar(g.who, 30) : ""}
      ${!g.staple ? `<span class="qty"><button data-act="gQty" data-id="${g.id}" data-d="-1" aria-label="Less">−</button><span class="num">${U.frac((g.qty || 0) + (g.adj || 0)) || 0}</span><button data-act="gQty" data-id="${g.id}" data-d="1" aria-label="More">+</button></span>` : ""}
      <button class="btn sm icon ghost" data-act="gEdit" data-id="${g.id}" aria-label="Edit">${I.edit}</button></div>`;
  const findItem = (id) => H.groceryItems().find((g) => g.id === id) || H.groceryItems(U.addDays(gst.monday, -7)).find((g) => g.id === id);
  const savePlanItem = (g, patch) => Store.put("gstate", Object.assign({ id: g.id, week: g.week, got: g.got, note: g.note, who: g.who, adj: g.adj }, patch));
  const upd = (g, patch) => (g.source === "plan" ? savePlanItem(g, patch) : Store.patch(g.id, patch));
  H.act("gToggle", (el) => { const g = findItem(el.dataset.id); if (g) upd(g, { got: !g.got, gotAt: Date.now() }); });
  H.act("gQty", (el) => { const g = findItem(el.dataset.id); if (!g) return; const d = +el.dataset.d; if (g.source === "plan") savePlanItem(g, { adj: Math.max(-(g.qty || 0), (g.adj || 0) + d) }); else Store.patch(g.id, { qty: Math.max(0, (g.qty || 0) + d) }); });
  H.act("gWeek", (el) => { const d = +el.dataset.d; gst.monday = d ? U.addDays(gst.monday, 7 * d) : L.tripStart(U.today()); H.render(); });
  H.act("gEdit", (el) => {
    const g = findItem(el.dataset.id); if (!g) return;
    ui.sheet({
      title: g.name, eyebrow: g.source === "plan" ? "From the meal plan" : "Grocery item",
      body: `<form id="ge">${g.source === "manual" ? `<div class="field"><label>Item</label><input class="input" name="name" value="${U.esc(g.name)}"></div><div class="row2"><div class="field"><label>Quantity</label><input class="input" name="qty" type="number" step="0.25" min="0" value="${g.qty || 1}"></div><div class="field"><label>Unit</label><input class="input" name="unit" value="${U.esc(g.unit || "")}"></div></div>
        <div class="field"><label>Aisle</label><select class="input" name="cat">${L.AISLES.map(([k, l]) => `<option value="${k}" ${g.cat === k ? "selected" : ""}>${l}</option>`).join("")}</select></div>` : `<p class="muted small">Used in: ${U.esc((g.meals || []).join(", "))}</p>`}
        <div class="field"><span class="lbl">Who’s getting it?</span>${ui.whoPicker("who", g.who || "family")}</div>
        <div class="field"><label>Note</label><input class="input" name="note" value="${U.esc(g.note || "")}" placeholder="Brand, size, organic…"></div></form>`,
      foot: `<button class="btn danger" data-del>${I.trash} Remove</button><div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save</button></div>`,
      onMount: (el2, s) => {
        const f = el2.querySelector("#ge");
        el2.querySelector("[data-save]").onclick = () => { const d = ui.formData(f); const patch = { note: d.note, who: d.who === "family" ? "" : d.who }; if (g.source === "manual") Object.assign(patch, { name: d.name || g.name, qty: +d.qty || 0, unit: d.unit, cat: d.cat }); upd(g, patch); s.close(); };
        el2.querySelector("[data-del]").onclick = () => { s.close(); if (g.source === "plan") { savePlanItem(g, { hidden: true }); ui.toast("Removed from this week’s list", { undo: () => savePlanItem(g, { hidden: false }) }); } else ui.softDelete(g.id, "Item removed"); };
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
    const items = H.groceryItems().filter((g) => !g.got);
    const txt = L.AISLES.map(([k, l]) => { const list = items.filter((g) => g.cat === k); return list.length ? `${l.toUpperCase()}\n` + list.map((g) => `• ${g.name}${qtyLabel(g) ? " · " + qtyLabel(g) : ""}`).join("\n") : ""; }).filter(Boolean).join("\n\n");
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => ui.toast("List copied"), () => ui.download("grocery-list.txt", txt, "text/plain"));
  });
  H.act("toGrocery", () => { gst.monday = L.tripStart(U.addDays(mst.monday, 2)); H.go("grocery"); });

  /* Shopping mode: giant targets, aisle order, works one-handed */
  H.act("shopMode", () => {
    const wrap = document.createElement("div");
    wrap.className = "shop";
    const draw = () => {
      const items = H.groceryItems(), left = items.filter((g) => !g.got).length;
      wrap.innerHTML = `<div class="shop-head"><div><div class="eyebrow">Shopping mode</div><div class="h1">${left ? `${left} to go` : "All done! 🎉"}</div></div>
        <button class="btn" data-x>${I.close} Done shopping</button></div>
        <div class="bar" style="height:12px;margin-bottom:20px"><i style="width:${items.length ? ((items.length - left) / items.length) * 100 : 0}%"></i></div>
        ${L.AISLES.map(([k, l, e]) => { const list = items.filter((g) => g.cat === k).sort((a, b) => (a.got ? 1 : 0) - (b.got ? 1 : 0)); return list.length ? `<div style="font:700 15px var(--sans);letter-spacing:.12em;text-transform:uppercase;color:var(--ink-3);margin:22px 4px 10px">${e} ${l}</div>` + list.map((g) => `<button class="shop-item ${g.got ? "got" : ""}" data-id="${g.id}"><input type="checkbox" class="check" ${g.got ? "checked" : ""} tabindex="-1" aria-hidden="true"><div><div class="t">${U.esc(g.name)}</div><div class="sub">${U.esc(qtyLabel(g))}${g.note ? " · " + U.esc(g.note) : ""}</div></div></button>`).join("") : ""; }).join("")}`;
    };
    wrap.addEventListener("click", (e) => {
      if (e.target.closest("[data-x]")) { wrap.remove(); H.render(); return; }
      const b = e.target.closest(".shop-item"); if (!b) return;
      const g = findItem(b.dataset.id); if (!g) return;
      upd(g, { got: !g.got, gotAt: Date.now() }); navigator.vibrate && navigator.vibrate(8);
      setTimeout(() => { draw(); if (!H.groceryItems().some((x) => !x.got)) ui.celebrate("Cart complete!", "🛒"); }, 40);
    });
    draw(); document.body.appendChild(wrap);
    try { navigator.wakeLock && navigator.wakeLock.request("screen"); } catch (e) {}
  });
})();
