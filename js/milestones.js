/* ==========================================================================
   MILESTONES — the kids' "firsts" (first smile, first steps, first words…).
   One record per milestone: { kind: "milestone", who, key, title, emoji, area, age, date, note, photo }
     • key   = id from the starter list below (custom ones have no key)
     • date  = "YYYY-MM-DD" when it happened (empty = still to come)
   Starter lists follow the typical ages on the CDC "Learn the Signs. Act Early." checklists.
   Ages are only a loose guide; every child is different, so nothing is ever shown as "late".
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, ui = H.ui, I = H.icon;

  const AREAS = { social: ["💛", "Social"], words: ["🗣️", "Words"], move: ["🤸", "Moving"], learn: ["🧠", "Learning"], care: ["🪥", "Self-care"], firsts: ["🎈", "Big firsts"] };
  /* [key, emoji, title, area, typical age in months (guide only)] */
  const BABY = [
    ["smile", "😊", "First smile", "social", 2], ["coo", "🗣️", "Coos and makes sounds", "words", 2], ["headup", "💪", "Holds head up on tummy", "move", 2],
    ["laugh", "😂", "First laugh", "social", 4], ["rollover", "🔄", "Rolls over", "move", 4], ["reach", "✋", "Reaches for a toy", "move", 4],
    ["sit", "🪑", "Sits without support", "move", 6], ["solids", "🥄", "First solid food", "firsts", 6], ["name", "👂", "Turns when we say her name", "social", 9],
    ["tooth", "🦷", "First tooth", "firsts", 6], ["crawl", "🐛", "Crawls", "move", 9], ["peekaboo", "🙈", "Plays peek-a-boo", "social", 9],
    ["mama", "👩", "Says “mama” or “dada”", "words", 12], ["wave", "👋", "Waves bye-bye", "social", 12], ["pullup", "🧗", "Pulls up to stand", "move", 12],
    ["steps", "👣", "First steps", "move", 12], ["firstword", "💬", "First real word", "words", 12], ["cup", "🥤", "Drinks from a cup", "care", 12],
    ["point", "👉", "Points to show us something", "social", 18], ["walk", "🚶", "Walks on her own", "move", 18], ["spoon", "🍽️", "Feeds herself with a spoon", "care", 18],
    ["twowords", "🗨️", "Says two words together", "words", 24], ["kick", "⚽", "Kicks a ball", "move", 24], ["haircut", "💇", "First haircut", "firsts", 24],
    ["run", "🏃", "Runs", "move", 24], ["sentence", "📢", "Talks in short sentences", "words", 36], ["potty", "🚽", "Potty trained", "care", 36],
    ["drawcircle", "⭕", "Draws a circle", "learn", 36], ["pedal", "🚲", "Pedals a trike", "move", 36], ["prayer", "🙏", "Says her first prayer", "firsts", 36],
  ];
  const KID = [
    ["shoes", "👟", "Ties his own shoes", "care"], ["bike", "🚴", "Rides a bike without training wheels", "move"], ["tooth_lost", "🦷", "Loses his first tooth", "firsts"],
    ["swim", "🏊", "Swims on his own", "move"], ["readbook", "📖", "Reads a whole book by himself", "learn"], ["writename", "✏️", "Writes his full name", "learn"],
    ["address", "🏡", "Knows our address and phone number", "learn"], ["clock", "🕒", "Tells time on a clock", "learn"], ["scripture", "📜", "Memorizes a Bible verse", "firsts"],
    ["dress", "👕", "Gets dressed by himself", "care"], ["bed", "🛏️", "Makes his bed by himself", "care"], ["sleepover", "🏕️", "First sleepover", "firsts"],
    ["school", "🎒", "First day of school", "firsts"], ["sport", "🏅", "Joins a team or class", "firsts"], ["cook", "🍳", "Helps cook a meal", "care"],
    ["chapter", "📚", "Reads a chapter book", "learn"], ["helpLila", "👶", "Helps take care of Lila", "social"], ["pray", "🙏", "Prays out loud for the family", "firsts"],
  ];
  const starter = (m) => (m.baby ? BABY : m.kid ? KID : []);
  const kids = () => H.members().filter((m) => m.baby || m.kid);
  const recFor = (who, key) => Store.all("milestone", (r) => r.who === who && r.key === key)[0] || null;
  /* Every milestone for a child: starter items (with any saved record) + custom ones */
  const listFor = (m) => {
    const base = starter(m).map(([key, emoji, title, area, age]) => Object.assign({ key, emoji, title, area, age }, recFor(m.id, key) || {}));
    const custom = Store.all("milestone", (r) => r.who === m.id && !r.key);
    return base.concat(custom).filter((x) => !x.hidden);
  };
  const ageAt = (m, iso) => {
    if (!m.birthday || !iso) return "";
    const b = U.parse(m.birthday), d = U.parse(iso), mo = (d.getFullYear() - b.getFullYear()) * 12 + (d.getMonth() - b.getMonth()) - (d.getDate() < b.getDate() ? 1 : 0);
    if (mo < 0) return "";
    if (mo < 1) return `${Math.max(0, Math.floor(U.daysBetween(b, d) / 7))} wk`;
    if (mo < 24) return `${mo} mo`;
    const y = Math.floor(mo / 12), r = mo % 12; return r ? `${y} yr ${r} mo` : `${y} yr`;
  };
  const ageLabel = (mo) => (mo == null ? "" : mo < 12 ? `~${mo} mo` : mo % 12 === 0 ? `~${mo / 12} yr` : `~${mo} mo`);

  /* ---------- view (rendered inside the Goals tab) ---------- */
  const st = { who: null, show: "all" };
  H.milestonesView = () => {
    const ks = kids(); if (!ks.length) return `<div class="card empty">Add a child in Settings to track milestones.</div>`;
    if (!st.who || !ks.some((k) => k.id === st.who)) st.who = (ks.find((k) => k.baby) || ks[0]).id;
    const m = H.member(st.who), all = listFor(m), done = all.filter((x) => x.date).sort((a, b) => (a.date < b.date ? 1 : -1));
    const todo = all.filter((x) => !x.date).sort((a, b) => (a.age ?? 999) - (b.age ?? 999));
    const next = todo.slice(0, 1)[0];
    const recent = done[0];
    const row = (x) => `<button type="button" class="ms-item ${x.date ? "done" : ""}" data-act="msOpen" data-who="${m.id}" data-key="${U.esc(x.key || "")}" data-id="${U.esc(x.id || "")}">
        <span class="ms-e">${x.emoji || "⭐"}</span>
        <span class="ms-t"><b>${U.esc(x.title)}</b><span class="ms-s">${x.date ? `${U.fmtDate(U.parse(x.date), { month: "short", day: "numeric", year: "numeric" })}${ageAt(m, x.date) ? ` · at ${ageAt(m, x.date)}` : ""}` : `${AREAS[x.area] ? AREAS[x.area][1] : "Milestone"}${x.age != null ? ` · usually ${ageLabel(x.age)}` : ""}`}</span>${x.note ? `<span class="ms-n">“${U.esc(x.note)}”</span>` : ""}</span>
        ${x.photo ? `<img class="ms-ph" src="${U.esc(x.photo)}" alt="">` : ""}
        <span class="ms-chk" aria-hidden="true">${x.date ? "✓" : ""}</span></button>`;
    const shown = st.show === "done" ? done : st.show === "todo" ? todo : null;
    return `
      <div class="ms-who" role="tablist" aria-label="Whose milestones">${ks.map((k) => { const l = listFor(k), n = l.filter((x) => x.date).length;
        return `<button role="tab" class="ms-who-b ${k.id === st.who ? "on" : ""}" aria-selected="${k.id === st.who}" data-act="msWho" data-w="${k.id}" style="--c:${U.esc(k.color)}">${ui.avatar(k, 40)}<span><b>${U.esc(k.name)}</b><span class="small">${n} of ${l.length} · ${k.birthday ? ageAt(k, U.iso(U.today())) || "newborn" : ""}</span></span></button>`; }).join("")}</div>
      <div class="ms-sum">
        <div class="ms-ring"><div class="ring" style="--p:${all.length ? Math.round((done.length / all.length) * 100) : 0};--s:64px;--t:7px;--c:${U.esc(m.color)}"><span class="num">${done.length}</span></div><div><b>${U.plural(done.length, "milestone")}</b><div class="small muted">celebrated so far</div></div></div>
        ${recent ? `<div class="ms-hl"><span class="ms-hl-e">${recent.emoji || "⭐"}</span><div><div class="eyebrow">Latest</div><b>${U.esc(recent.title)}</b><div class="small muted">${U.relDay(U.parse(recent.date))}</div></div></div>` : ""}
        ${next ? `<div class="ms-hl soft"><span class="ms-hl-e">${next.emoji || "⭐"}</span><div><div class="eyebrow">Coming up</div><b>${U.esc(next.title)}</b><div class="small muted">${next.age != null ? `usually ${ageLabel(next.age)}` : `whenever ${U.esc(m.name)} is ready`}</div></div></div>` : ""}
        <button class="btn primary ms-add" data-act="msNew" data-who="${m.id}">${I.plus} Add a milestone</button>
      </div>
      <div class="seg ms-show">${[["all", "All"], ["todo", `Still to come · ${todo.length}`], ["done", `Celebrated · ${done.length}`]].map(([k, l]) => `<button class="${st.show === k ? "on" : ""}" data-act="msShow" data-s="${k}">${l}</button>`).join("")}</div>
      ${shown ? (shown.length ? `<section class="card ms-card"><div class="ms-list">${shown.map(row).join("")}</div></section>` : `<div class="card empty" style="padding:36px">${st.show === "done" ? "Nothing celebrated yet. It’s coming! 🎉" : "Every milestone here is done! 🏆"}</div>`)
        : (() => {
          /* All: celebrated (newest first) + to come, grouped by area */
          const groups = Object.entries(AREAS).map(([a, [e, l]]) => [e, l, todo.filter((x) => (x.area || "firsts") === a)]).filter(([, , l]) => l.length);
          return `<div class="ms-grid">
            ${ui.fold("ms_done_" + m.id, `<span class="ce">🎉</span><h2 class="h3">Celebrated</h2><span class="chip ok">${done.length}</span>`, done.length ? `<div class="ms-list">${done.map(row).join("")}</div>` : `<div class="cempty">Tap any milestone below when it happens.</div>`, { cls: "card csec", max: "min(60vh, 560px)" })}
            ${ui.fold("ms_todo_" + m.id, `<span class="ce">🌱</span><h2 class="h3">Still to come</h2><span class="chip">${todo.length}</span>`, groups.map(([e, l, list]) => `<div class="ms-grp">${e} ${l}</div><div class="ms-list">${list.map(row).join("")}</div>`).join("") || `<div class="cempty">All done! 🏆</div>`, { cls: "card csec", max: "min(60vh, 560px)" })}
          </div>`; })()}
      ${m.baby ? `<p class="small faint" style="margin:14px 4px 0">Typical ages come from the CDC milestone checklists and are only a guide. Every baby grows at her own pace. Ask her pediatrician if you ever have a concern.</p>` : ""}`;
  };
  H.act("msWho", (el) => { st.who = el.dataset.w; H.render(); });
  H.act("msShow", (el) => { st.show = el.dataset.s; H.render(); });

  /* ---------- open / mark a milestone ---------- */
  const form = (who, key, id) => {
    const m = H.member(who); if (!m) return;
    const tpl = key ? starter(m).find((x) => x[0] === key) : null;
    const cur = id ? Store.get(id) : key ? recFor(who, key) : null;
    const x = Object.assign(tpl ? { key, emoji: tpl[1], title: tpl[2], area: tpl[3], age: tpl[4] } : { emoji: "⭐", area: "firsts" }, cur || {});
    const isCustom = !x.key, isNew = !cur && isCustom;
    const EMO = ["⭐", "👣", "💬", "😊", "🦷", "🎂", "🚲", "📖", "🏊", "🎒", "🙏", "🎈", "🏅", "❤️", "🍼", "🧸"];
    const s = ui.sheet({
      title: isNew ? `New milestone for ${U.esc(m.name)}` : `${x.emoji || "⭐"} ${U.esc(x.title)}`, eyebrow: isNew ? "Milestones" : `${U.esc(m.name)} · ${AREAS[x.area] ? AREAS[x.area][1] : "Milestone"}`,
      body: `<form id="msf">
        ${isCustom ? `<div class="field"><label>Milestone</label><input class="input" name="title" required maxlength="80" value="${U.esc(x.title || "")}" placeholder="First trip to the beach"></div>
          <div class="field"><span class="lbl">Icon</span>${ui.emojiPicker("emoji", x.emoji || "⭐", EMO)}</div>` : ""}
        <div class="field"><label>When did it happen?</label>
          <div class="ms-date"><input class="input" type="date" name="date" max="${U.iso(U.today())}" value="${x.date || ""}"><button type="button" class="btn sm soft" data-today>Today</button></div>
          ${x.age != null ? `<div class="small faint" style="margin-top:6px">Usually around ${ageLabel(x.age)}. Only a guide.</div>` : ""}</div>
        <div class="field"><label>Memory <span class="faint">(optional)</span></label><textarea class="input" name="note" rows="3" maxlength="400" placeholder="Took three wobbly steps to Daddy in the living room!">${U.esc(x.note || "")}</textarea></div>
        <div class="field"><span class="lbl">Photo <span class="faint">(optional)</span></span>
          <div class="ms-photo">${x.photo ? `<img src="${U.esc(x.photo)}" alt="">` : ""}<label class="btn sm">${I.upload} ${x.photo ? "Change photo" : "Add a photo"}<input type="file" accept="image/*" hidden data-photo></label>${x.photo ? `<button type="button" class="btn sm ghost" data-nophoto>Remove</button>` : ""}</div></div>
      </form>`,
      foot: `${cur ? `<button class="btn danger" data-clear>${x.key ? "Clear" : `${I.trash} Delete`}</button>` : x.key ? `<button class="btn ghost" data-hide>Hide from list</button>` : ""}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save</button></div>`,
      onMount: (el, sh) => {
        const f = el.querySelector("#msf"); let photo = x.photo || "";
        el.querySelector("[data-today]").onclick = () => { f.date.value = U.iso(U.today()); };
        el.querySelector("[data-photo]").onchange = async (e) => { const file = e.target.files && e.target.files[0]; if (!file) return; try { photo = await ui.readImage(file, 900, 0.78); const box = el.querySelector(".ms-photo"); let img = box.querySelector("img"); if (!img) { img = document.createElement("img"); box.prepend(img); } img.src = photo; } catch (err) { ui.toast("Couldn’t read that photo"); } };
        const np = el.querySelector("[data-nophoto]"); if (np) np.onclick = () => { photo = ""; const img = el.querySelector(".ms-photo img"); img && img.remove(); np.remove(); };
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          const wasDone = !!(cur && cur.date);
          const rec = Store.put("milestone", Object.assign({}, cur || {}, { who, key: x.key || undefined, title: isCustom ? d.title : x.title, emoji: isCustom ? (d.emoji || "⭐") : x.emoji, area: x.area || "firsts", age: x.age, date: d.date || "", note: d.note || "", photo, hidden: false }));
          sh.close();
          if (rec.date && !wasDone) ui.celebrate(`${m.name}: ${rec.title}!`, rec.emoji || "⭐", ageAt(m, rec.date) ? `at ${ageAt(m, rec.date)} · ${U.fmtDate(U.parse(rec.date), { month: "long", day: "numeric", year: "numeric" })}` : "");
          else ui.toast("Milestone saved");
        };
        const clr = el.querySelector("[data-clear]");
        if (clr) clr.onclick = async () => { if (!x.key && !(await ui.confirm(`Delete “${x.title}”?`))) return; sh.close(); if (x.key) { const snap = Store.del(cur.id); ui.toast("Cleared", { undo: () => Store.restore(snap) }); } else ui.softDelete(cur.id, "Milestone deleted"); };
        const hide = el.querySelector("[data-hide]");
        if (hide) hide.onclick = () => { const rec = Store.put("milestone", { who, key: x.key, title: x.title, emoji: x.emoji, area: x.area, age: x.age, hidden: true }); sh.close(); ui.toast("Hidden from the list", { undo: () => Store.del(rec.id) }); };
      },
    });
  };
  H.act("msOpen", (el) => form(el.dataset.who, el.dataset.key || null, el.dataset.id || null));
  H.act("msNew", (el) => form(el.dataset.who, null, null));
  H.milestonesFor = (who) => { const m = H.member(who); return m ? listFor(m) : []; };
})();
