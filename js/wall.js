/* ==========================================================================
   WALL DISPLAY: for the iPad on the wall
   1. Return to Home: after 2 minutes with no taps, close any open sheet and go back to Home.
   2. Night mode: from 9 PM to 6 AM, the screen dims to a clock and "Tomorrow"
      (first event, Levi, dinner). A tap wakes the hub for 2 minutes, then night mode comes back.
   Both are per-device (Store.local), on by default, and can be turned off in Settings → Wall display.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui;
  const IDLE_MS = 2 * 60 * 1000;
  const NIGHT_FROM = 21, NIGHT_TO = 6; // 9 PM to 6 AM

  const on = (k) => Store.local("wall_" + k) !== false; // default on
  H.wallSet = (k, v) => { Store.local("wall_" + k, !!v); tick(); };
  H.wallOn = on;

  let lastTouch = Date.now(), awakeUntil = 0;
  const touched = () => { lastTouch = Date.now(); if (isNight()) awakeUntil = Date.now() + IDLE_MS; };
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach((ev) => addEventListener(ev, touched, { passive: true, capture: true }));

  const isNight = (d = new Date()) => { const h = d.getHours(); return h >= NIGHT_FROM || h < NIGHT_TO; };

  /* ---------- Night screen ---------- */
  const tomorrowInfo = () => {
    const now = new Date(), t = now.getHours() < NIGHT_TO ? U.today() : U.addDays(U.today(), 1), iso = U.iso(t);
    const evs = L.eventsIn(iso, iso).filter((e) => !e.allDay && e.start).sort((a, b) => a.start.localeCompare(b.start));
    const lv = L.plan && L.plan() ? L.levi(t) : null;
    const din = L.planFor(iso).find((p) => p.slot === "dinner"), dr = din && Store.get(din.recipe), th = L.themeFor && L.themeFor(iso);
    const sn = L.schoolNote ? L.schoolNote(iso) : null;
    const rows = [];
    if (evs[0]) rows.push(["🕒", `${U.fmtHM(evs[0].start)} · ${U.esc(evs[0].title)}`]);
    if (sn) rows.push(["🎒", U.esc(sn.label)]);
    if (lv) rows.push([L.sideEmoji(lv.end), lv.handoffs.length ? `Levi ${lv.end === "home" ? "comes home" : "goes to Dad’s"} at ${U.fmtTime(lv.handoffs[lv.handoffs.length - 1].at)}` : lv.end === "home" ? "Levi home with us" : "Levi at Dad’s"]);
    if (dr) rows.push([th ? th.emoji : dr.emoji || "🍽️", th ? `${th.name}: ${U.esc(dr.name)}` : `Dinner: ${U.esc(dr.name)}`]);
    return { label: now.getHours() < NIGHT_TO ? "Today" : "Tomorrow", day: U.fmtDate(t, { weekday: "long", month: "short", day: "numeric" }), rows };
  };
  const nightEl = () => {
    let el = document.getElementById("night");
    if (!el) {
      el = document.createElement("div"); el.id = "night"; el.className = "night"; el.setAttribute("role", "button"); el.setAttribute("aria-label", "Night mode. Tap to wake the hub.");
      el.addEventListener("click", () => { awakeUntil = Date.now() + IDLE_MS; el.classList.remove("show"); });
      document.body.appendChild(el);
    }
    return el;
  };
  const drawNight = () => {
    const el = nightEl(), now = new Date(), tm = tomorrowInfo();
    const time = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M$/i, "");
    const ampm = (now.toLocaleTimeString([], { hour: "numeric" }).match(/[AP]M/i) || [""])[0];
    el.innerHTML = `<div class="n-wrap">
      <div class="n-time">${time}<span>${ampm}</span></div>
      <div class="n-date">${U.fmtDate(now, { weekday: "long", month: "long", day: "numeric" })}</div>
      <div class="n-next"><div class="n-lbl">${tm.label} · ${U.esc(tm.day)}</div>
        ${tm.rows.length ? tm.rows.map(([e, t]) => `<div class="n-row"><span>${e}</span><span>${t}</span></div>`).join("") : `<div class="n-row"><span>🌙</span><span>Nothing planned. Rest well.</span></div>`}</div>
      <div class="n-hint">Tap anywhere to open the hub</div></div>`;
  };

  /* ---------- The loop: runs every 15 s ---------- */
  const tick = () => {
    const idle = Date.now() - lastTouch;
    // 1. Return to Home
    if (on("home") && idle >= IDLE_MS) {
      const atHome = /^#?(home)?$/.test(location.hash.replace(/^#/, "").split("/")[0] || "") && !location.hash.includes("/");
      if (document.querySelector(".scrim") || !atHome) {
        ui.closeAll && ui.closeAll();
        if (!atHome) H.go("home");
        lastTouch = Date.now() - IDLE_MS + 1; // don't fire again until the next idle period
      }
    }
    // 2. Night mode
    const el = document.getElementById("night");
    const want = on("night") && isNight() && Date.now() > awakeUntil && idle >= Math.min(IDLE_MS, 60000);
    if (want) { drawNight(); nightEl().classList.add("show"); document.documentElement.classList.add("is-night"); }
    else if (el) { el.classList.remove("show"); document.documentElement.classList.remove("is-night"); }
  };
  setInterval(tick, 15000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });
  H.wallTick = tick;
  H.wallPreviewNight = () => { awakeUntil = 0; lastTouch = 0; drawNight(); nightEl().classList.add("show"); };
})();
