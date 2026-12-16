/* ==========================================================================
   McGee Family Hub — app shell, router, shared forms
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;

  /* ---------- Logo / wordmark ---------- */
  H.mark = (size = 52) => `<svg class="mark" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="The McGee Family">
    <defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5C7E66"/><stop offset="1" stop-color="#2F4A3A"/></linearGradient></defs>
    <rect x="2" y="2" width="60" height="60" rx="18" fill="url(#mg)"/>
    <path d="M14 33 32 18l18 15" fill="none" stroke="#F4EEE3" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M19 30v15h26V30" fill="none" stroke="#F4EEE3" stroke-width="3.2" stroke-linejoin="round"/>
    <path d="M32 42.5s-6-3.6-6-7.6a3.3 3.3 0 0 1 6-1.9 3.3 3.3 0 0 1 6 1.9c0 4-6 7.6-6 7.6z" fill="#D9B977"/>
    <path d="M44 20v-5h3.6v8" fill="none" stroke="#F4EEE3" stroke-width="2.6" stroke-linejoin="round"/>
  </svg>`;
  /* Installed version = the ?v= on this script's own URL (set at load, before any screen renders) */
  H.version = ((document.currentScript && document.currentScript.src) || "").match(/[?&]v=(\d+)/)?.[1] || "?";
  H.wordmark = () => {
    const s = Store.settings();
    return `<div class="wordmark" style="display:flex;align-items:center;gap:14px">${H.mark(48)}
      <div><div style="font:700 13px/1 var(--sans);letter-spacing:.24em;color:var(--ink-2)">${U.esc((s.familyName || "The McGee Family").toUpperCase())}</div>
      <div style="font:italic 500 16px/1.3 var(--serif);color:var(--ink-3);margin-top:5px">${U.esc(s.tagline || "Together is our favorite place.")}</div></div></div>`;
  };

  /* ---------- Navigation ---------- */
  const NAV = [
    ["home", "Home", I.home], ["levi", "Levi", I.star || I.home], ["calendar", "Calendar", I.cal], ["goals", "Growth", I.goal], ["meals", "Meals", I.meal],
    ["grocery", "Grocery", I.cart], ["fitness", "Fitness", I.fit], ["chores", "Chores", I.chore], ["music", "Music", I.music], ["parents", "Mom & Dad", I.heart], ["routines", "Routines", I.routine, true],
    ["memories", "Memories", I.memory, true], ["settings", "Settings", I.gear],
  ];
  /* iPhone tab bar: 5 tabs (HIG), the rest live under More */
  const PHONE_TABS = ["home", "calendar", "meals", "grocery", "chores"];
  H.views = {};
  H.view = (name, render) => { H.views[name] = render; };
  const shell = () => `
    <div class="app">
      <aside class="rail" aria-label="Main">
        <a href="#home" aria-label="Home">${H.mark(52)}</a>
        <nav>${NAV.map(([k, label, icon, soon]) => `<a href="#${k}" data-nav="${k}" class="${soon ? "soon" : ""} ${PHONE_TABS.includes(k) ? "" : "rail-extra"} ${k === "levi" ? "nav-kid" : ""}" ${soon ? 'aria-disabled="true" title="Coming in the next phase"' : ""}>${k === "levi" && H.member("levi") ? ui.avatar("levi", 30) : icon}<span>${label}</span></a>`).join("")}<button type="button" class="nav rail-more" data-act="moreTabs" aria-label="More">${I.more || "•••"}<span>More</span></button></nav>
        <div class="foot">
          <button class="nav" data-act="search" aria-label="Search">${I.search}<span>Search</span></button>
        </div>
      </aside>
      <main class="main" id="main" tabindex="-1"></main>
    </div>`;

  let current = null;
  H.go = (route) => { location.hash = route; };
  H.route = () => {
    const raw = location.hash.slice(1);
    const [name, ...rest] = (!raw || raw.startsWith("setup=") ? "home" : raw).split("/");
    const view = H.views[name] ? name : "home";
    current = { name: view, arg: rest.join("/") };
    ui.$$(".rail [data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === view));
    const mb = document.querySelector(".rail-more"); if (mb) mb.classList.toggle("on", !PHONE_TABS.includes(view));
    H.render();
    const main = ui.$("#main"); if (main) main.scrollTop = 0; scrollTo(0, 0);
  };
  H.render = () => {
    if (!current) return;
    const main = ui.$("#main"); if (!main) return;
    const keep = main.scrollTop || document.scrollingElement.scrollTop;
    ui.saveScrolls && ui.saveScrolls(main);
    main.innerHTML = `<div class="view" data-view="${current.name}">${H.views[current.name](current.arg)}</div>`;
    const after = H.views[current.name].after; if (after) after(main, current.arg);
    ui.restoreScrolls && ui.restoreScrolls(main);
    document.scrollingElement.scrollTop = keep;
  };
  const rerender = U.debounce(() => { if (!document.querySelector(".scrim") && !document.querySelector(".shop")) H.render(); else H.pending = true; }, 60);
  H.boot = async () => {
    await Store.load();
    H.seed();
    H.applyMenuPacks && H.applyMenuPacks();
    H.applyPrivatePatches && H.applyPrivatePatches();
    /* One time: show parents as "Dad" and "Mom" everywhere (ids stay ben/brittney so history is untouched). */
    if (!Store.meta.parentNames) {
      [["ben", "Ben", "Dad"], ["brittney", "Brittney", "Mom"]].forEach(([id, from, to]) => { const m = Store.get(id); if (m && m.name === from) Store.patch(id, { name: to }); });
      Store.meta.parentNames = Date.now(); Store.save();
    }
    H.protectLevi && H.protectLevi();
    H.importFromLink && H.importFromLink();
    document.documentElement.dataset.theme = Store.settings().theme || "light";
    document.body.innerHTML = shell();
    applyMemberColors();
    Store.on(() => { applyMemberColors(); rerender(); });
    // A steps link from the Apple Health Shortcut (#steps=who:count) is handled before routing
    /* Apple Health links: #steps=who:count[:date], #workouts=who:date:list, or both in one:
       #steps=who:count:date&workouts=Type~Min~Cal|Type~Min */
    const stepsLink = () => {
      if (H.importStepsDaysFromLink && H.importStepsDaysFromLink()) return true;
      const h = location.hash, k = h.indexOf("&workouts=");
      if (h.startsWith("#steps=") && k > 0) {
        const sp = h.slice(0, k), wp = h.slice(k + 10), base = location.pathname + location.search;
        const who = (sp.match(/^#steps=([a-z0-9_-]+)/i) || [])[1];
        const rest = decodeURIComponent(sp.replace(/^#steps=[a-z0-9_-]+:?/i, ""));
        const num = (rest.match(/^\s*([\d,]+)/) || [])[1], dateRaw = num ? rest.slice(rest.indexOf(num) + num.length).replace(/^\s*:/, "") : rest;
        const d = H.parseDay && H.parseDay(dateRaw), iso = d ? U.iso(d) : "";
        if (who && num) { history.replaceState(null, "", base + `#steps=${who}:${num.replace(/,/g, "")}${iso ? ":" + iso : ""}`); H.importStepsFromLink && H.importStepsFromLink(); }
        else ui.toast(`Steps link had no step count (got “${rest.slice(0, 40) || "nothing"}”). Check the Shortcut’s Text step.`, { ms: 8000 });
        if (who && H.importWorkoutsFromLink) { history.replaceState(null, "", base + `#workouts=${who}:${iso}:${wp}`); H.importWorkoutsFromLink(); }
        history.replaceState(null, "", base + "#home");
        return true;
      }
      if (H.importWorkoutsFromLink && H.importWorkoutsFromLink()) return true;
      if (h.startsWith("#steps=") && !(H.importStepsFromLink && H.importStepsFromLink())) { ui.toast(`Couldn’t read the steps link: “${decodeURIComponent(h).slice(0, 60)}”`, { ms: 8000 }); history.replaceState(null, "", location.pathname + location.search + "#home"); return true; }
      return h.startsWith("#steps=");
    };
    addEventListener("hashchange", () => { stepsLink(); H.route(); });
    stepsLink();
    H.route();
    H.Sync.init();
    // Re-render every minute on Home (clock, Levi status, grocery status)
    setInterval(() => { if (current && (current.name === "home") && !document.querySelector(".scrim")) H.render(); }, 60000);
    document.addEventListener("click", (e) => { if (e.target.closest(".scrim") || e.target.closest(".shop")) return; if (H.pending) { H.pending = false; rerender(); } }, true);
    /* Updates: a new version installs in the background; a banner offers "Refresh". Checks on open,
       every 30 minutes, and whenever the hub comes back to the screen. */
    /* Settings → "Check for update": asks the server now; shows the banner, or says it's up to date */
    /* Settings → "Check for update": reads the live version number straight from the server (bypassing every cache),
       then installs and applies it. Falls back to a clean reload if the background updater is slow. */
    const liveVersion = async () => {
      const r = await fetch(`./index.html?check=${Date.now()}`, { cache: "no-store" });
      const vs = ((await r.text()).match(/[?&]v=(\d+)/g) || []).map((x) => +x.replace(/\D/g, ""));
      return vs.length ? Math.max(...vs) : 0;
    };
    const hardReload = async () => {
      try { const ks = await caches.keys(); await Promise.all(ks.filter((k) => !k.includes("cloud-photos")).map((k) => caches.delete(k))); } catch (e) {}
      location.reload();
    };
    H.checkForUpdate = async () => {
      if (!("serviceWorker" in navigator) || !location.protocol.startsWith("http")) { ui.toast("Updates check only on the live site (hub.mcgeefamily2025.com)"); return; }
      ui.toast("Checking for an update…", { ms: 2500 });
      let live = 0;
      try { live = await liveVersion(); } catch (e) { ui.toast("Couldn’t reach the hub to check. Are you online?"); return; }
      const mine = +H.version || 0;
      if (live && live <= mine) { ui.toast(`You’re up to date (version ${mine})`); return; }
      ui.toast(`Updating to version ${live || "new"}…`, { ms: 8000 });
      let done = false;
      const apply = (w) => { if (done || !w) return; done = true; w.postMessage("skipWaiting"); };   // controllerchange → reload
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return hardReload();
        if (reg.waiting) return apply(reg.waiting);
        await reg.update().catch(() => {});
        const nw = reg.installing || reg.waiting;
        if (nw) { if (nw.state === "installed") apply(nw); else nw.addEventListener("statechange", () => { if (nw.state === "installed") apply(nw); }); }
      } catch (e) {}
      setTimeout(hardReload, 10000);   // safety net: if the page hasn't reloaded itself by now, do a clean reload
    };
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      const offer = (w) => {
        if (!w || document.getElementById("upd")) return;
        const b = document.createElement("div"); b.id = "upd"; b.className = "upd-banner"; b.setAttribute("role", "status");
        b.innerHTML = `<span aria-hidden="true">✨</span><span class="grow">A new version of the hub is ready.</span><button class="btn sm primary" id="updGo">Refresh</button><button class="btn sm ghost icon" id="updX" aria-label="Later">${H.icon.close}</button>`;
        document.body.appendChild(b);
        b.querySelector("#updGo").onclick = () => { b.querySelector("#updGo").textContent = "Updating…"; w.postMessage("skipWaiting"); };
        b.querySelector("#updX").onclick = () => b.remove();
      };
      H.offerUpdate = offer;
      let reloading = false;
      navigator.serviceWorker.addEventListener("controllerchange", () => { if (!reloading) { reloading = true; location.reload(); } });
      navigator.serviceWorker.register("sw.js").then((reg) => {
        if (reg.waiting && navigator.serviceWorker.controller) offer(reg.waiting);
        reg.addEventListener("updatefound", () => { const nw = reg.installing; nw && nw.addEventListener("statechange", () => { if (nw.state === "installed" && navigator.serviceWorker.controller) offer(nw); }); });
        const check = () => reg.update().catch(() => {});
        setInterval(check, 30 * 60 * 1000);
        document.addEventListener("visibilitychange", () => { if (!document.hidden) check(); });
      }).catch(() => {});
    }
  };
  const applyMemberColors = () => { const r = document.documentElement.style; H.members().forEach((m) => r.setProperty("--" + m.id, m.color)); };

  /* ---------- Shared: event form ---------- */
  const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const COLORS = ["#3E5E4A", "#4E7A93", "#C07A68", "#D5A13A", "#A98BB8", "#7FA6B8", "#B9785A", "#4F8A5B", "#B5523F", "#8F8577"];
  H.eventForm = (ev = {}, occ) => {
    const isNew = !ev.id;
    const r = ev.recur || { freq: "none" };
    const date = ev.date || U.iso(U.today());
    const cats = Object.entries(L.CATS);
    const body = `<form id="evf">
      <div class="field"><label for="ev-title">What’s happening?</label><input id="ev-title" class="input" name="title" required value="${U.esc(ev.title || "")}" placeholder="Soccer practice, date night, dentist…"></div>
      <div class="field"><span class="lbl">Who</span>${ui.whoPicker("who", ev.who || ["family"], { multi: true })}</div>
      <div class="field"><span class="lbl">Type</span>${ui.textPicker("category", ev.category || "family", cats.map(([k, c]) => [k, `${c.emoji} ${c.label}`]))}</div>
      <div class="row2"><div class="field"><label>Date</label><input class="input" type="date" name="date" required value="${date}"></div>
        <div class="field"><label>Ends (multi-day)</label><input class="input" type="date" name="end" value="${ev.end || ""}"></div></div>
      <div class="field"><label style="display:flex;align-items:center;gap:10px"><input type="checkbox" class="check" name="allDay" ${ev.allDay ? "checked" : ""} data-change="toggleAllDay"> All day</label></div>
      <div class="row2 times" ${ev.allDay ? "hidden" : ""}><div class="field"><label>Starts</label><input class="input" type="time" name="start" value="${ev.start || "09:00"}"></div>
        <div class="field"><label>Ends</label><input class="input" type="time" name="endTime" value="${ev.endTime || "10:00"}"></div></div>
      <div class="field"><span class="lbl">Repeats</span>${ui.textPicker("freq", r.freq || "none", [["none", "Never"], ["daily", "Daily"], ["weekly", "Weekly"], ["monthly", "Monthly"], ["yearly", "Yearly"]])}</div>
      <div class="recur" ${!r.freq || r.freq === "none" ? "hidden" : ""}>
        <div class="field wk" ${r.freq !== "weekly" ? "hidden" : ""}><span class="lbl">On</span>
          <div class="pick text" data-pick="byDay" data-multi="1"><input type="hidden" name="byDay" value="${(r.byDay || []).join(",")}">${DOW.map((d, i) => `<button type="button" class="${(r.byDay || []).includes(i) ? "on" : ""}" data-v="${i}">${d}</button>`).join("")}</div></div>
        <div class="row2"><div class="field"><label>Every</label><select class="input" name="interval">${[1, 2, 3, 4].map((n) => `<option ${+r.interval === n ? "selected" : ""} value="${n}">${n === 1 ? "Every time" : "Every " + n}</option>`).join("")}</select></div>
          <div class="field"><label>Until (optional)</label><input class="input" type="date" name="until" value="${r.until || ""}"></div></div>
      </div>
      <div class="field"><span class="lbl">Reminder</span>${ui.textPicker("reminder", ev.reminder || "", [["", "None"], ["0", "At time"], ["15", "15 min"], ["60", "1 hour"], ["1440", "1 day"]])}</div>
      <div class="field"><span class="lbl">Color</span>${ui.swatches("color", ev.color || "", ["", ...COLORS].filter(Boolean))}<button type="button" class="link" data-act="clearColor">Use person’s color</button></div>
      <div class="field"><label>Notes</label><textarea class="input" name="notes" placeholder="Address, what to bring…">${U.esc(ev.notes || "")}</textarea></div>
    </form>`;
    const foot = `${isNew ? "" : `<button class="btn danger" data-del>${I.trash} Delete</button>`}<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${isNew ? "Add event" : "Save"}</button></div>`;
    ui.sheet({
      title: isNew ? "New event" : "Edit event", eyebrow: ev.demo ? "Sample event" : "", body, foot,
      onMount: (el, s) => {
        const f = el.querySelector("#evf");
        f.addEventListener("change", (e) => {
          if (e.target.name === "freq") { const v = e.target.value; el.querySelector(".recur").hidden = v === "none"; el.querySelector(".wk").hidden = v !== "weekly"; }
          if (e.target.name === "allDay") el.querySelector(".times").hidden = e.target.checked;
        });
        el.querySelector("[data-act=clearColor]").onclick = () => { f.color.value = ""; ui.$$(".swatches button", el).forEach((b) => b.classList.remove("on")); };
        el.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          const rec = Object.assign({}, ev, {
            title: d.title, who: d.who ? d.who.split(",") : ["family"], category: d.category, date: d.date, end: d.end && d.end > d.date ? d.end : "",
            allDay: !!f.allDay.checked, start: f.allDay.checked ? "" : d.start, endTime: f.allDay.checked ? "" : d.endTime,
            recur: d.freq === "none" ? { freq: "none" } : { freq: d.freq, interval: +d.interval || 1, byDay: d.byDay ? d.byDay.split(",").map(Number) : [], until: d.until || "" },
            reminder: d.reminder, color: d.color || "", notes: d.notes, emoji: ev.emoji || (L.CATS[d.category] || {}).emoji, demo: false,
          });
          Store.put("event", rec);
          s.close(); ui.toast(isNew ? "Event added" : "Event saved");
          H.reminders && H.reminders.schedule();
        };
        const del = el.querySelector("[data-del]");
        if (del) del.onclick = async () => {
          const repeating = ev.recur && ev.recur.freq && ev.recur.freq !== "none";
          if (repeating && occ) {
            const choice = await chooseDelete();
            if (!choice) return;
            if (choice === "one") { Store.patch(ev.id, { except: [...(ev.except || []), occ] }); s.close(); ui.toast("Removed this date", { undo: () => Store.patch(ev.id, { except: (Store.get(ev.id).except || []).filter((x) => x !== occ) }) }); return; }
          } else if (!(await ui.confirm(`Delete “${ev.title}”?`))) return;
          s.close(); ui.softDelete(ev.id, "Event deleted");
        };
      },
    });
  };
  const chooseDelete = () => new Promise((res) => {
    let v = null;
    const s = ui.sheet({
      title: "Delete repeating event", body: `<p class="muted">Remove just this date, or every date in the series?</p>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn" data-v="one">Just this date</button><button class="btn danger" data-v="all">All dates</button></div>`,
      onMount: (el) => el.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { v = b.dataset.v; s.close(); })),
      onClose: () => res(v),
    });
  });
  H.act("newEvent", (el) => H.eventForm({ date: el.dataset.date || U.iso(U.today()), start: el.dataset.time || "09:00", endTime: el.dataset.time ? U.pad(Math.min(23, +el.dataset.time.slice(0, 2) + 1)) + ":00" : "10:00" }));
  H.act("editEvent", (el) => {
    const id = el.dataset.id || "", e = Store.get(id);
    if (e) return H.eventForm(e, el.dataset.occ);
    const x = H.Ext && H.Ext.get(id);
    if (x) return ui.sheet({ title: `📅 ${U.esc(x.title)}`, eyebrow: `B&amp;B calendar · ${U.fmtDate(U.parse(el.dataset.occ || x.date), { weekday: "long", month: "long", day: "numeric" })}`,
      body: `<p class="muted" style="margin-top:0">${x.allDay ? "All day" : U.fmtHM(x.start) + (x.endTime ? " – " + U.fmtHM(x.endTime) : "")}${x.recur ? " · repeats" : ""}</p>${x.notes ? `<p style="white-space:pre-line">${U.esc(x.notes)}</p>` : ""}<p class="small faint">From your shared B&amp;B Google Calendar. To change it, edit it in the Calendar app or Google Calendar. The hub updates within about 10 minutes.</p>`,
      foot: `<div class="r"><button class="btn" data-close>Close</button></div>` });
    if (id.startsWith("run_")) { const it = L.schoolRun(U.parse(id.slice(-10))).find((x) => x.id === id); if (!it) return;
      ui.sheet({ title: `${it.emoji} ${it.title}`, eyebrow: U.fmtDate(U.parse(it.date), { weekday: "long", month: "long", day: "numeric" }),
        body: `<p class="muted" style="margin-top:0">${U.esc(it.notes)}</p><div class="av-stack">${it.who.map((w) => ui.avatar(w, 40)).join("")}</div><p class="small faint">This shows automatically on school days Levi is with us.</p>`,
        foot: `<button class="btn" data-close>Close</button><div class="r"><button class="btn primary" data-edit>${I.edit} Edit school run</button></div>`,
        onMount: (el2, s) => (el2.querySelector("[data-edit]").onclick = () => { s.close(); H.actions.editRotation(); }) }); }
  });

  /* ---------- Shared: event detail for generated items (holidays, Levi) ---------- */
  H.dayDetail = (iso) => {
    const d = U.parse(iso);
    const evs = L.eventsIn(iso, iso);
    const hol = L.holidays(d.getFullYear()).filter((h) => h.date === iso).concat(L.peopleDates(d.getFullYear()).filter((h) => h.date === iso));
    const lv = L.levi(d), sn = L.schoolNote(iso);
    const body = `
      ${hol.map((h) => `<div class="item"><span style="font-size:26px">${h.emoji}</span><div class="grow"><div class="title">${U.esc(h.name)}</div></div></div>`).join("")}
      ${lv ? `<div class="item"><span style="font-size:26px">${L.sideEmoji(lv.end)}</span><div class="grow"><div class="title">Levi: ${lv.handoffs.length ? lv.handoffs.map((h) => `${L.sideLabel(h.to)} at ${U.fmtTime(h.at)}`).join(" · ") : L.sideLabel(lv.start)}</div>${lv.labels.length ? `<div class="small muted">${lv.labels.map((x) => x.emoji + " " + U.esc(x.name)).join(" · ")}</div>` : ""}</div></div>` : ""}
      ${sn ? `<div class="item"><span style="font-size:26px">🎒</span><div class="grow"><div class="title">${sn.label}</div></div></div>` : ""}
      ${evs.map((e) => `<div class="item tap" data-act="editEvent" data-id="${e.id}" data-occ="${e.occ}"><span class="av" style="--c:${L.eventColor(e)};--s:40px">${e.emoji || "•"}</span><div class="grow"><div class="title">${U.esc(e.title)} ${ui.demo(e)}</div><div class="small muted">${e.allDay || !e.start ? "All day" : U.fmtHM(e.start) + (e.endTime ? " – " + U.fmtHM(e.endTime) : "")} · ${(e.who || []).map((w) => (H.member(w) || {}).name).filter(Boolean).join(", ")}</div></div>${I.right}</div>`).join("")}
      ${!evs.length && !hol.length ? `<div class="empty"><div class="art">🌿</div>Nothing planned yet.</div>` : ""}`;
    const s = ui.sheet({ title: U.fmtDate(d, { weekday: "long", month: "long", day: "numeric" }), body, foot: `<button class="btn" data-close>Close</button><div class="r"><button class="btn primary" data-add>${I.plus} Add event</button></div>`,
      onMount: (el) => { el.querySelector("[data-add]").onclick = () => { s.close(); H.eventForm({ date: iso }); }; el.querySelectorAll("[data-act=editEvent]").forEach((b) => b.addEventListener("click", () => s.close())); } });
  };
  H.act("day", (el) => H.dayDetail(el.dataset.date));

  /* ---------- Shared: "who's using the hub" ---------- */
  H.pickMe = () => new Promise((res) => {
    let picked = null;
    const s = ui.sheet({
      title: "Who’s checking this off?", body: `<div class="who-picker">${H.members().filter((m) => !m.baby).map((m) => `<button data-v="${m.id}">${ui.avatar(m, 72)}${U.esc(m.name)}</button>`).join("")}</div>`,
      onMount: (el) => el.querySelectorAll("[data-v]").forEach((b) => (b.onclick = () => { picked = b.dataset.v; s.close(); })),
      onClose: () => res(picked),
    });
  });

  /* ---------- Quick add + search ---------- */
  H.act("quickGrocery", () => H.groceryAdd && H.groceryAdd());
  H.act("quickMeal", () => H.mealPick && H.mealPick({ date: U.iso(U.today()), slot: "dinner" }));
  H.act("quickChore", () => H.choreForm && H.choreForm({}));
  H.act("moreTabs", () => {
    const extra = NAV.filter(([k, , , soon]) => !PHONE_TABS.includes(k) && !soon);
    const s = ui.sheet({
      title: "More",
      body: `<div class="more-grid">${extra.map(([k, label, icon]) => `<a href="#${k}" class="more-tile" data-go="${k}">${icon}<span>${label}</span></a>`).join("")}<button type="button" class="more-tile" data-go="__search">${I.search}<span>Search</span></button></div>`,
      onMount: (el) => el.querySelectorAll("[data-go]").forEach((a) => (a.onclick = (e) => { s.close(); if (a.dataset.go === "__search") { e.preventDefault(); H.actions.search(); } })),
    });
  });
  H.act("search", () => {
    const s = ui.sheet({
      title: "Search", wide: true, body: `<input class="input" id="q" placeholder="Search events, meals, chores, groceries…" autocomplete="off"><div class="list search-res" id="qr" style="margin-top:12px"></div>`,
      onMount: (el) => {
        const q = el.querySelector("#q"), out = el.querySelector("#qr");
        q.focus();
        const run = () => {
          const t = q.value.trim().toLowerCase();
          if (t.length < 2) { out.innerHTML = `<div class="empty">Type at least 2 letters.</div>`; return; }
          const hits = [];
          Store.all("event", (e) => (e.title + " " + (e.notes || "")).toLowerCase().includes(t)).forEach((e) => hits.push(["📅", e.title, U.fmtDate(U.parse(e.date)), () => H.eventForm(e)]));
          Store.all("recipe", (r) => (r.name + " " + (r.ingredients || []).map((g) => g.item).join(" ")).toLowerCase().includes(t)).forEach((r) => hits.push([r.emoji || "🍽️", r.name, "Recipe", () => H.recipeForm && H.recipeForm(r)]));
          Store.all("chore", (c) => c.title.toLowerCase().includes(t)).forEach((c) => hits.push([c.emoji || "✅", c.title, `${L.FREQ[c.freq]} · ${(H.member(c.who) || {}).name || ""}`, () => H.choreForm && H.choreForm(c)]));
          Store.all("grocery", (g) => g.name.toLowerCase().includes(t)).forEach((g) => hits.push(["🛒", g.name, "Grocery list", () => H.go("grocery")]));
          out.innerHTML = hits.length ? hits.slice(0, 40).map(([e, a, b], i) => `<div class="item tap" data-i="${i}"><span style="font-size:24px;width:34px;text-align:center">${e}</span><div class="grow"><div class="title">${U.esc(a)}</div><div class="small muted">${U.esc(b)}</div></div>${I.right}</div>`).join("") : `<div class="empty"><div class="art">🔎</div>No matches.</div>`;
          out.querySelectorAll("[data-i]").forEach((n) => (n.onclick = () => { s.close(); hits[+n.dataset.i][3](); }));
        };
        q.addEventListener("input", U.debounce(run, 120)); run();
      },
    });
  });

  /* ---------- Reminders (while the hub is open) ---------- */
  H.reminders = {
    timers: [],
    schedule() {
      this.timers.forEach(clearTimeout); this.timers = [];
      if (!("Notification" in window) || Notification.permission !== "granted") return;
      const now = new Date(), horizon = U.iso(U.addDays(U.today(), 2));
      L.eventsIn(U.iso(U.today()), horizon).forEach((e) => {
        if (e.reminder === "" || e.reminder == null || e.allDay || !e.start) return;
        const at = U.at(e.occ, e.start).getTime() - (+e.reminder) * 60000 - now.getTime();
        if (at > 0 && at < 2 * 864e5) this.timers.push(setTimeout(() => new Notification(e.title, { body: `${U.fmtHM(e.start)} · ${U.relDay(U.parse(e.occ))}`, tag: e.key }), at));
      });
    },
  };

  document.addEventListener("DOMContentLoaded", H.boot);
})();
