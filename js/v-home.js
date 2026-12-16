/* ==========================================================================
   HOME — the family dashboard
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L, ui = H.ui, I = H.icon;

  /* ---------- Hero slideshow (family photos) ---------- */
  const CLOUD_TTL = 12 * 60 * 60 * 1000;
  const cachedSlides = Store.local("cloudSlides");
  const Slides = (H.Slides = {
    list: [], i: 0, timer: null, playing: true,
    cloudAt: (cachedSlides && cachedSlides.at) || 0,
    cloud: (cachedSlides && Array.isArray(cachedSlides.photos) && cachedSlides.photos.length) ? cachedSlides.photos : null,
  });
  const shuffle = (arr) => { for (let k = arr.length - 1; k > 0; k--) { const j = (Math.random() * (k + 1)) | 0; [arr[k], arr[j]] = [arr[j], arr[k]]; } return arr; };
  Slides.load = () => {
    const custom = Store.all("photo").map((p) => ({ src: p.src, album: p.album || "Family" }));
    const site = (Slides.cloud && Slides.cloud.length ? Slides.cloud : (window.SLIDES || [])).map((s) => ({ src: /^https?:/.test(s.src) ? s.src : "../" + s.src, album: s.album }));
    Slides.list = shuffle(custom.concat(site));
  };
  Slides.fetchCloud = async () => {
    if (Slides.fetching || (Slides.cloud && Date.now() - Slides.cloudAt < CLOUD_TTL)) return;
    const sb = H.Sync && H.Sync.client;
    if (!sb || !H.Sync.user) return;            // signed out: keep the built-in photos
    Slides.fetching = true;
    Slides.cloudAt = Date.now();
    try {
      const bucket = sb.storage.from("hub-photos");
      const { data: blob } = await bucket.download("photos.json");
      if (!blob) return;
      const manifest = JSON.parse(await blob.text());
      if (!manifest.photos || !manifest.photos.length) return;
      const { data: signed } = await bucket.createSignedUrls(manifest.photos, 24 * 3600);
      const photos = (signed || []).filter((x) => x.signedUrl).map((x) => ({ src: x.signedUrl, album: manifest.album || "Family" }));
      if (!photos.length) return;
      Slides.cloud = photos;
      Store.local("cloudSlides", { at: Slides.cloudAt, photos });
      Slides.load();
      const box = document.querySelector(".slides");
      if (box) Slides.mount(box.closest("main") || document);
    } catch (e) { Slides.cloudAt = 0; }
    finally { Slides.fetching = false; }
  };
  document.addEventListener("hub:sync", (e) => { if (e.detail && e.detail.status === "live" && !Slides.cloud) Slides.fetchCloud(); });
  Slides.mount = (root) => {
    const box = root.querySelector(".slides"); if (!box) return;
    if (!Slides.list.length) Slides.load();
    Slides.fetchCloud();
    clearTimeout(Slides.timer);
    if (!Slides.list.length) { box.innerHTML = H.heroArt(); return; }
    box.innerHTML = `<div class="sl"><img class="bg" alt=""><img class="fg" alt=""></div><div class="sl"><img class="bg" alt=""><img class="fg" alt=""></div>`;
    const layers = box.querySelectorAll(".sl");
    let layer = 0;
    const show = (step = 1) => {
      const n0 = Slides.list.length;
      if (step > 0 && Slides.i + step >= n0 && n0 > 2) {
        /* Finished a full pass: start a fresh random order (never repeating the photo just shown),
           and refresh album links so they never expire on an iPad left on Home all day */
        const last = Slides.list[Slides.i];
        shuffle(Slides.list);
        if (Slides.list[0] === last) [Slides.list[0], Slides.list[n0 - 1]] = [Slides.list[n0 - 1], Slides.list[0]];
        Slides.i = 0; step = 0;
        Slides.fetchCloud();
      }
      Slides.i = (Slides.i + step + Slides.list.length) % Slides.list.length;
      const s = Slides.list[Slides.i], L1 = layers[layer], L0 = layers[layer ^ 1];
      const fg = L1.querySelector(".fg"), bg = L1.querySelector(".bg");
      fg.onload = () => {
        /* Fill the frame only when the photo's shape is close to the frame's; otherwise show it whole */
        const r = (fg.naturalWidth / fg.naturalHeight) / (box.clientWidth / box.clientHeight || 1);
        fg.classList.toggle("fill", r > 0.82 && r < 1.25);
        L1.classList.add("on"); L0.classList.remove("on"); layer ^= 1;
        const n = Slides.list[(Slides.i + 1) % Slides.list.length]; if (n) { const pre = new Image(); if (/supabase\.co\//.test(n.src)) pre.crossOrigin = "anonymous"; pre.src = n.src; }
      };
      fg.onerror = () => {
        if (/\/storage\/v1\/object\/sign\//.test(s.src)) { Slides.cloudAt = 0; Store.local("cloudSlides", null); Slides.fetchCloud(); }  // album link expired: get fresh ones
        Slides.list.splice(Slides.i, 1); if (Slides.list.length) show(0); else box.innerHTML = H.heroArt();
      };
      if (/supabase\.co\//.test(s.src)) { bg.crossOrigin = "anonymous"; fg.crossOrigin = "anonymous"; }
      else { bg.removeAttribute("crossorigin"); fg.removeAttribute("crossorigin"); }
      bg.src = s.src; fg.src = s.src; fg.alt = `${s.album} photo`;
      clearTimeout(Slides.timer);
      if (Slides.playing && !matchMedia("(prefers-reduced-motion: reduce)").matches) Slides.timer = setTimeout(() => document.contains(box) && show(1), 8000);
    };
    Slides.show = show;
    show(0);
  };
  H.act("slideNext", () => Slides.show && Slides.show(1));
  H.act("slidePrev", () => Slides.show && Slides.show(-1));
  H.act("slidePlay", (el) => { Slides.playing = !Slides.playing; el.innerHTML = Slides.playing ? I.pause : I.play; if (Slides.playing) Slides.show(1); else clearTimeout(Slides.timer); });

  /* Illustrated fallback when no photos are available (farmhouse at golden hour) */
  H.heroArt = () => `<svg class="art" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9C99A"/><stop offset=".55" stop-color="#F3DFC1"/><stop offset="1" stop-color="#E6EEE3"/></linearGradient>
    <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8DA88F"/><stop offset="1" stop-color="#5C7E66"/></linearGradient></defs>
    <rect width="800" height="400" fill="url(#sky)"/><circle cx="610" cy="150" r="56" fill="#F6E3B4" opacity=".9"/>
    <path d="M0 290 C140 240 260 260 400 280 S660 240 800 270 V400 H0z" fill="#A9C0A6"/>
    <path d="M0 320 C160 290 300 300 440 315 S700 300 800 310 V400 H0z" fill="url(#hill)"/>
    <g transform="translate(300 200)"><path d="M0 70 L70 15 L140 70 V140 H0z" fill="#FBF8F2"/><path d="M-8 74 L70 10 L148 74" fill="none" stroke="#3E5E4A" stroke-width="9" stroke-linejoin="round"/>
    <rect x="58" y="92" width="26" height="48" rx="3" fill="#B9785A"/><rect x="18" y="86" width="24" height="22" rx="3" fill="#E9D5A8"/><rect x="98" y="86" width="24" height="22" rx="3" fill="#E9D5A8"/>
    <rect x="104" y="20" width="12" height="30" fill="#FBF8F2"/></g>
    <g fill="#3E5E4A"><path d="M120 300 l18 -60 l18 60z"/><path d="M150 305 l14 -46 l14 46z"/><path d="M640 300 l20 -66 l20 66z"/></g></svg>`;

  /* ---------- Weather ---------- */
  H.weatherCard = () => `<div class="card weather" id="wx"><div class="card-head"><div class="h2"><span class="ico">${I.cloud}</span>Weather</div><span class="small faint" id="wx-loc">${U.esc((Store.settings().location || {}).name || "")}</span></div><div class="faint">Loading the forecast…</div></div>`;
  H.weatherFill = async (root) => {
    const el = root.querySelector("#wx"); if (!el) return;
    try {
      const w = await L.weather();
      const [label, emoji] = L.wmo(w.current.weather_code), d = w.daily;
      el.innerHTML = `<div class="card-head" style="margin-bottom:6px"><div class="h2"><span class="ico">${I.cloud}</span>Weather</div><span class="small faint">${U.esc(w.locName)}</span></div>
        <div class="now"><span class="wico">${emoji}</span><div><div class="temp num">${Math.round(w.current.temperature_2m)}°</div><div class="muted">${label} · H ${Math.round(d.temperature_2m_max[0])}° L ${Math.round(d.temperature_2m_min[0])}°</div></div></div>
        <div class="days">${d.time.slice(1, 6).map((t, i) => { const [, e] = L.wmo(d.weather_code[i + 1]); return `<div><span class="tiny faint">${U.dayName(U.parse(t))}</span><div style="font-size:24px;margin:2px 0">${e}</div><b class="num">${Math.round(d.temperature_2m_max[i + 1])}°</b><span class="tiny faint num">${Math.round(d.temperature_2m_min[i + 1])}°</span></div>`; }).join("")}</div>`;
    } catch (e) {
      el.classList.add("wx-off");
      el.innerHTML = `<div style="display:flex;align-items:center;gap:12px"><span style="font-size:28px">🌤️</span><div class="grow" style="flex:1"><div class="h3">Weather</div><div class="small muted">Can’t reach the forecast right now</div></div><button class="btn sm soft" data-act="wxRetry">Try again</button></div>`;
    }
  };
  H.act("homeMore", () => { Store.local("homeMore", !Store.local("homeMore")); H.render(); });
  H.act("wxRetry", () => { Store.local("weather", null); H.render(); });

  /* ---------- Levi's feelings: shows on Home when he asks for a hug/talk or logs a tough feeling today ---------- */
  const MOOD_E = { happy: "😄", excited: "🤩", calm: "😌", tired: "😴", sad: "😢", worried: "😟", mad: "😠", silly: "🤪" };
  const leviMoodNote = (today) => {
    const m = Store.all("mood", (x) => x.who === "levi" && U.iso(new Date(x.at)) === U.iso(today) && !x.seen).sort((a, b) => b.at - a.at)[0];
    if (!m || !(m.hug || m.talk || ["sad", "worried", "mad"].includes(m.mood))) return "";
    const asks = [m.hug ? "would like a hug 🤗" : "", m.talk ? "wants to talk 💬" : ""].filter(Boolean).join(" and ");
    return `<section class="mood-note col-12" role="status"><span class="mn-e">${MOOD_E[m.mood] || "💛"}</span>
      <div class="grow"><b>Levi is feeling ${U.esc(m.mood)}${asks ? " and " + asks : ""}</b><div class="small muted">${new Date(m.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}${m.why ? " · " + U.esc(m.why) : ""}</div></div>
      <button class="btn sm" data-act="moodSeen" data-id="${m.id}">Got it 💛</button></section>`;
  };
  H.act("moodSeen", (el) => { Store.patch(el.dataset.id, { seen: Date.now() }); });

  /* ---------- Christmas countdown (Dec 1 – 25; shows on the photo) ---------- */
  const xmasPill = (today) => {
    if (today.getMonth() !== 11 || today.getDate() > 26) return "";
    const days = U.daysBetween(today, new Date(today.getFullYear(), 11, 25));
    const txt = days === 0 ? "Merry Christmas! 🎄" : days < 0 ? "Merry Christmas! 🎁" : days === 1 ? "Christmas Eve! 1 sleep until Christmas" : `${days} days until Christmas`;
    return `<div class="xmas-pill" role="status"><span class="xmas-tree" aria-hidden="true">🎄</span>${days > 1 ? `<b class="num">${days}</b><span>days until Christmas</span>` : `<span>${txt}</span>`}</div>`;
  };

  /* ---------- "Now": the at-a-glance strip for the wall ---------- */
  const nowStrip = (today, evs, sideNow, next, meals, chores, doneCount) => {
    const now = new Date(), hm = U.pad(now.getHours()) + ":" + U.pad(now.getMinutes());
    const nextEv = evs.filter((e) => !e.allDay && e.start && (e.endTime || e.start) >= hm).sort((a, b) => a.start.localeCompare(b.start))[0];
    const din = meals.find((m) => m.slot === "dinner"), dr = din && Store.get(din.recipe), th = L.themeFor && L.themeFor(U.iso(today));
    const left = chores.length - doneCount;
    const tile = (icon, label, main, sub, href, act) => `<${href ? `a href="${href}"` : `button type="button" ${act}`} class="now-t"><span class="now-i" aria-hidden="true">${icon}</span><span class="now-x"><span class="eyebrow">${label}</span><b>${main}</b>${sub ? `<span class="small muted">${sub}</span>` : ""}</span></${href ? "a" : "button"}>`;
    return `<section class="now col-12" aria-label="Right now">
      ${tile(nextEv ? nextEv.emoji || "🕒" : "☀️", "Next up", nextEv ? U.esc(nextEv.title) : "Nothing else today", nextEv ? (nextEv.start <= hm ? "Now" : U.fmtHM(nextEv.start)) : "", "#calendar/week")}
      ${sideNow ? tile(L.sideEmoji(sideNow), "Levi", sideNow === "home" ? "Home with us" : "At Dad’s", next ? `${next.to === "home" ? "Comes home" : "Goes to Dad’s"} ${U.relDayIn(next.at)}` : "", "#calendar") : ""}
      ${tile(dr && dr.photo ? ui.recipeThumb(dr) : th ? th.emoji : dr ? dr.emoji || "🍽️" : "🍽️", th ? th.name : "Tonight", dr ? U.esc((din.leftover ? "Leftovers: " : "") + dr.name) : "Not planned", dr ? "" : "Tap to pick dinner", dr ? "" : "#meals", dr ? `data-act="openPlan" data-id="${din.id}"` : "")}
      ${tile(left ? "✅" : "🎉", "Chores", left ? `${left} left today` : chores.length ? "All done!" : "None today", chores.length ? `${doneCount} of ${chores.length} done` : "", "#chores")}
    </section>`;
  };

  /* ---------- Home view ---------- */
  H.view("home", () => {
    const today = U.today(), iso = U.iso(today), s = Store.settings();
    const members = H.members();
    const evs = L.eventsIn(iso, iso);
    const hol = L.holidays(today.getFullYear()).filter((h) => h.date === iso).concat(L.peopleDates(today.getFullYear()).filter((h) => h.date === iso));
    const meals = L.planFor(iso);
    const chores = L.todayChores(today);
    const doneCount = chores.filter((c) => L.doneRec(c, today)).length;
    const week = L.weekStats(today);
    const sideNow = L.sideNow(), next = L.nextHandoff();
    const sn = L.schoolNote(iso);
    const upcoming = upcomingList(today);
    const msg = doneCount && doneCount === chores.length ? "Look what we accomplished together!" : L.cheer(today);

    return `
    ${H.banner()}
    <div class="home">
      ${verseCard(today)}
      <section class="hero" aria-label="Family photos">
        <div class="slides"></div>
        <div class="hero-top">
          <a class="glass-pill" href="https://photos.icloud.com/shared/album/041h5Y4tBor0fIzxl_GeiW1dw" target="_blank" rel="noopener" aria-label="Open shared album" style="width:auto;padding:0 14px;font-size:13px;font-weight:600;text-decoration:none">📷 Album ↗</a>
          <button class="glass-pill" data-act="slidePrev" aria-label="Previous photo">${I.left}</button>
          <button class="glass-pill" data-act="slidePlay" aria-label="Pause or play">${Slides.playing ? I.pause : I.play}</button>
          <button class="glass-pill" data-act="slideNext" aria-label="Next photo">${I.right}</button>
        </div>
        <div class="hero-in">
          <div class="date">${U.fmtDate(today, { weekday: "long", month: "long", day: "numeric" })}</div>
          <div class="greet">${L.greeting()}, McGees</div>
          <div class="say">${U.esc(msg)}</div>
          ${xmasPill(today)}
        </div>
      </section>
      ${H.weatherCard()}
      ${leviMoodNote(today)}
      ${nowStrip(today, evs, sideNow, next, meals, chores, doneCount)}
      ${H.musicMini ? H.musicMini() : ""}
      ${H.orderCheck ? H.orderCheck() : ""}

      <section class="family" aria-label="Family members">
        ${members.map((m) => personCard(m, today, week)).join("")}
      </section>
      ${H.dinnerRateCard ? H.dinnerRateCard() : ""}

      <section class="quick" aria-label="Quick add">
        ${[["newEvent", "Add event", I.cal, "var(--sky-pale)", "var(--ben)"], ["quickGrocery", "Add groceries", I.cart, "var(--sage-pale)", "var(--forest)"], ["quickMeal", "Plan a meal", I.meal, "var(--clay-pale)", "var(--clay)"], ["quickChore", "Add a chore", I.chore, "var(--wheat-pale)", "#9A7420"]]
          .map(([a, l, ic, bg, fg]) => `<button data-act="${a}"><span class="qi" style="background:${bg};color:${fg}">${ic}</span>${l}<span style="margin-left:auto;color:var(--ink-3)">${I.plus}</span></button>`).join("")}
      </section>

      <section class="card col-5 sched">
        <div class="card-head"><div class="h2"><span class="ico">${I.cal}</span>Today</div><a class="link" href="#calendar/week">Week ›</a></div>
        ${sideNow ? `<div class="levi-card card" style="padding:14px;margin-bottom:12px;box-shadow:none">
            <div class="big">${L.sideEmoji(sideNow)}</div>
            <div><div class="h3">${sideNow === "home" ? "Levi is home with us" : "Levi is at Dad’s this week"}</div>
            ${next ? `<div class="small muted" style="margin-top:3px">${next.to === "home" ? "Comes home" : "Goes to Dad’s"} ${U.relDayIn(next.at)} at ${U.fmtTime(next.at)}${next.rule ? ` · ${next.rule.emoji} ${U.esc(next.rule.name)}` : ""}</div>` : ""}</div></div>` : ""}
        ${hol.map((h) => `<div class="ev" style="--c:var(--clay)"><div class="t">${h.emoji}</div><div class="ln"></div><div class="title">${U.esc(h.name)}</div></div>`).join("")}
        ${sn ? `<div class="ev" style="--c:var(--levi)"><div class="t">🎒</div><div class="ln"></div><div class="title">${sn.label}</div></div>` : ""}
        ${evs.length ? evs.map((e) => `<div class="ev tap" style="--c:${L.eventColor(e)};cursor:pointer" data-act="editEvent" data-id="${e.id}" data-occ="${e.occ}"><div class="t">${e.allDay || !e.start ? "All day" : U.fmtHM(e.start)}</div><div class="ln"></div><div><div class="title">${e.emoji || ""} ${U.esc(e.title)} ${ui.demo(e)}</div><div class="av-stack" style="margin-top:4px">${(e.who || []).map((w) => ui.avatar(w, 30)).join("")}</div></div></div>`).join("")
          : `<div class="empty" style="padding:18px"><div class="art">☀️</div>A wide-open day.</div>`}
        <button class="btn soft sm" data-act="newEvent" data-date="${iso}" style="margin-top:8px">${I.plus} Add to today</button>
      </section>

      <section class="card col-7">
        <div class="card-head"><div class="h2"><span class="ico">${I.meal}</span>Today’s meals</div><a class="link" href="#meals">Plan ›</a></div>
        ${H.groceryBanner ? H.groceryBanner({ compact: true }) : ""}
        <div class="meal-today">
          ${["breakfast", "lunch", "dinner"].map((slot) => {
            const p = meals.find((m) => m.slot === slot), r = p && Store.get(p.recipe), sl = L.SLOTS.find((x) => x[0] === slot);
            return r ? `<button class="meal-tile" data-act="openPlan" data-id="${p.id}"><div class="ph" style="${r.g ? `--g:${r.g}` : ""}">${r.photo ? `<img src="${U.esc(r.photo)}" alt="" style="width:100%;height:100%;object-fit:cover">` : r.emoji || "🍽️"}</div><div class="cap"><div class="eyebrow">${sl[1]}</div><div class="title">${U.esc(r.name)}</div>${p.cook && p.cook !== "family" ? `<div class="tiny faint" style="margin-top:2px">${I.chef.replace("<svg", '<svg width="12" height="12" style="vertical-align:-2px"')} ${U.esc((H.member(p.cook) || {}).name || "")}</div>` : ""}</div></button>`
              : `<button class="meal-tile" data-act="planSlot" data-date="${iso}" data-slot="${slot}" style="border:1.5px dashed var(--hair-2);background:transparent"><div class="ph" style="background:none;font-size:30px;color:var(--ink-3)">${sl[2]}</div><div class="cap" style="background:none"><div class="eyebrow">${sl[1]}</div><div class="title faint">Tap to plan</div></div></button>`;
          }).join("")}
        </div>
      </section>

      <section class="card col-7">
        <div class="card-head"><div class="h2"><span class="ico">${I.chore}</span>Today’s chores</div><a class="link" href="#chores">All ›</a><span class="small muted num">${doneCount} of ${chores.length} done</span></div>
        <div class="bar" style="margin-bottom:10px"><i style="width:${chores.length ? (doneCount / chores.length) * 100 : 0}%"></i></div>
        <div class="list">${chores.length ? chores.slice(0, 8).map((c) => H.choreRow(c, today)).join("") : `<div class="empty"><div class="art">✨</div>No chores today.</div>`}</div>
        ${chores.length > 8 ? `<a class="link" href="#chores">See all ${chores.length} ›</a>` : ""}
        ${(() => { const an = Store.all("chore", (c) => !c.paused && c.freq === "asneeded"); if (!an.length) return "";
          return `<div class="eyebrow" style="margin:16px 0 6px">🔁 As needed</div><div class="an-chips">${an.map((c) => { const last = L.lastDone(c), today2 = last && U.sameDay(new Date(last.at), U.today());
            const dn = H.choreDueIn ? H.choreDueIn(c) : null, cad = H.choreCadence && c.every ? H.choreCadence(c.every) : "";
            return `<button class="an-chip ${today2 ? "on" : dn !== null && dn <= 0 ? "due" : ""}" data-act="logChore" data-id="${c.id}" title="${last ? "Last done " + U.relDayIn(new Date(last.at)) : "Not done yet"}">${today2 ? "✓ " : ""}${c.emoji || "🔁"} ${U.esc(c.title)}${cad ? `<span class="an-cad">${cad}${!today2 && dn !== null && dn <= 0 ? " · due" : ""}</span>` : ""}</button>`; }).join("")}</div>`; })()}
      </section>

      <button type="button" class="more-toggle col-12" data-act="homeMore" aria-expanded="${!!Store.local("homeMore")}">${Store.local("homeMore") ? "▾ Less" : "▸ More: this week together, coming up, steps"}</button>
      ${Store.local("homeMore") ? `<section class="card col-5 cheer">
        <div class="card-head"><div class="h2">This week together</div><span style="font-size:26px">${week.pct >= 80 ? "🏆" : week.pct >= 50 ? "🌱" : "💪"}</span></div>
        <div class="stat"><b class="num">${week.pct}%</b><span>of chores done</span></div>
        <div class="bar" style="margin:12px 0 16px"><i style="width:${week.pct}%"></i></div>
        <div class="muted small" style="margin-bottom:10px">${week.total ? `${U.plural(week.total, "chore")} finished this week. ${week.pct >= 80 ? "Teamwork makes the dream work!" : "Small steps, big goals."}` : "Let’s make today count!"}</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap">${members.filter((m) => !m.baby).map((m) => `<div style="display:flex;align-items:center;gap:8px">${ui.avatar(m, 34)}<div><div style="font:700 18px var(--round);color:#fff" class="num">${week.byPerson[m.id] || 0}</div><div class="tiny" style="opacity:.8">${U.esc(m.name)}</div></div></div>`).join("")}</div>
        <a href="#chores" class="btn sm" style="margin-top:16px;background:rgba(255,255,255,.14);color:#fff;box-shadow:none">See the board</a>
      </section>

      <section class="card col-6">
        <div class="card-head"><div class="h2"><span class="ico">${I.star}</span>Coming up</div><a class="link" href="#calendar/month">Month ›</a></div>
        <div class="list">${upcoming.length ? upcoming.map((u) => `<div class="item ${u.ev ? "tap" : ""}" ${u.ev ? `data-act="editEvent" data-id="${u.ev.id}" data-occ="${u.date}"` : `data-act="day" data-date="${u.date}"`} style="cursor:pointer">
            <div style="width:52px;text-align:center;flex:none"><div class="eyebrow" style="font-size:10px">${U.monthName(U.parse(u.date), "short")}</div><div style="font:600 24px var(--round)">${U.parse(u.date).getDate()}</div></div>
            <div class="grow"><div class="title">${u.emoji} ${U.esc(u.name)}</div><div class="small muted">${U.relDay(U.parse(u.date))}${u.sub ? " · " + u.sub : ""}</div></div></div>`).join("") : `<div class="empty">Nothing on the horizon.</div>`}</div>
      </section>

      <section class="card col-6">
        <div class="card-head"><div class="h2"><span class="ico">${I.walk}</span>Steps today</div><a class="link" href="#fitness">Trends ›</a></div>
        <div style="display:grid;grid-template-columns:repeat(${members.filter((m) => !m.baby && !m.kid).length},1fr);gap:12px;text-align:center">
          ${members.filter((m) => !m.baby && !m.kid).map((m) => { const n = L.steps(m.id), g = L.stepGoal(m.id), pct = Math.min(100, Math.round((n / g) * 100)); return `<button class="btn ghost" data-act="logSteps" data-who="${m.id}" style="flex-direction:column;height:auto;padding:10px 4px;gap:8px">
            <div class="ring" style="--p:${pct};--c:${m.color};--s:84px"><span class="num" style="font-size:17px">${pct}%</span></div>
            <div style="font-weight:700">${U.esc(m.name)}</div><div class="small muted num">${U.nf(n)}</div></button>`; }).join("")}
        </div>
        <p class="tiny faint" style="margin:10px 0 0;text-align:center">Tap a ring to log, edit or add a past day.</p>
      </section>

      ` : ""}
      <section class="col-12" style="text-align:center;padding:10px 0 4px">${H.wordmark().replace('display:flex', 'display:inline-flex')}</section>
    </div>`;
  });
  H.views.home.after = (root) => { Slides.mount(root); H.weatherFill(root); };

  const personCard = (m, today, week) => {
    const mine = L.todayChores(today).filter((c) => c.who === m.id);
    const done = mine.filter((c) => L.doneRec(c, today)).length;
    const n = L.steps(m.id);
    let meta = m.role || "";
    if (m.id === "levi") { const sd = L.sideNow(); if (sd) meta = sd === "home" ? "Home with us 🏡" : "At Dad’s this week 🚙"; }
    if (m.baby) { const b = m.birthday ? U.parse(m.birthday) : null; if (b) { const wks = Math.floor(U.daysBetween(b, today) / 7); meta = wks < 26 ? `${wks} weeks old` : `${Math.floor(wks / 4.345)} months old`; } }
    return `<button class="person" style="--c:${U.esc(m.color)}" data-act="person" data-id="${m.id}">${ui.avatar(m, 64)}
      <div style="min-width:0"><div class="name">${U.esc(m.name)}</div><div class="meta">${U.esc(meta)}</div>
      ${m.baby ? "" : `<div class="mini"><span>${I.check.replace("<svg", '<svg width="14" height="14"')} ${done}/${mine.length}</span><span>${I.walk.replace("<svg", '<svg width="14" height="14"')} ${U.nf(n)}</span>${m.kid ? `<span>⭐ ${L.stars(m.id).balance}</span>` : ""}</div>`}</div></button>`;
  };

  const upcomingList = (today) => {
    const to = U.addDays(today, 45), out = [];
    const fromIso = U.iso(U.addDays(today, 1)), toIso = U.iso(to);
    L.eventsIn(fromIso, toIso, { runs: false }).forEach((e) => { if (e.recur && e.recur.freq && e.recur.freq !== "none" && e.recur.freq !== "yearly") return; out.push({ date: e.occ, name: e.title, emoji: e.emoji || "📅", ev: e, sub: e.allDay || !e.start ? "" : U.fmtHM(e.start) }); });
    [today.getFullYear(), today.getFullYear() + 1].forEach((y) => {
      L.holidays(y).forEach((h) => { if (h.date >= fromIso && h.date <= toIso) out.push({ date: h.date, name: h.name, emoji: h.emoji }); });
      L.peopleDates(y).forEach((h) => { if (h.date >= fromIso && h.date <= toIso) out.push({ date: h.date, name: h.name, emoji: h.emoji }); });
      if (L.plan()) L.annual(y).forEach((r) => { const d = U.iso(r.from); if (d >= fromIso && d <= toIso && ["spring", "fall", "winter1"].includes(r.key)) out.push({ date: d, name: r.name.replace(" · Week 1", ""), emoji: r.emoji, sub: (L.schoolNote(d) || {}).kind === "short" ? `Starts after ${L.schoolNote(d).label.toLowerCase()}` : "Break begins" }); });
    });
    const seen = new Set();
    return out.sort((a, b) => a.date.localeCompare(b.date)).filter((u) => { const k = u.date + u.name; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 6);
  };

  /* Person dashboard (sheet) */
  H.act("person", (el) => {
    const m = H.member(el.dataset.id), today = U.today();
    if (m.kid) { H.go("chores/levi"); return; }
    const mine = L.todayChores(today).filter((c) => c.who === m.id);
    const iso = U.iso(today), evs = L.eventsIn(iso, U.iso(U.addDays(today, 6))).filter((e) => (e.who || []).includes(m.id) || (e.who || []).includes("family"));
    ui.sheet({
      title: `${m.name}’s day`, eyebrow: m.role || "", wide: true,
      body: `<div style="display:flex;align-items:center;gap:18px;margin-bottom:18px">${ui.avatar(m, 84)}<div><div class="h1">${U.esc(m.name)}</div><div class="muted">${U.esc(m.role || "")}</div></div></div>
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:16px">
          <div class="card"><div class="h3" style="margin-bottom:8px">Chores today</div><div class="list">${mine.length ? mine.map((c) => H.choreRow(c, today)).join("") : `<div class="empty">All clear.</div>`}</div></div>
          <div class="card"><div class="h3" style="margin-bottom:8px">This week</div><div class="list">${evs.length ? evs.slice(0, 8).map((e) => `<div class="item"><span style="font-size:22px">${e.emoji || "📅"}</span><div class="grow"><div class="title">${U.esc(e.title)}</div><div class="small muted">${U.relDay(U.parse(e.occ))}${e.start && !e.allDay ? " · " + U.fmtHM(e.start) : ""}</div></div></div>`).join("") : `<div class="empty">Nothing scheduled.</div>`}</div></div>
        </div>`,
    });
  });

  /* Verse of the day: same on every device; "Another" peeks ahead without changing tomorrow's */
  let verseOffset = 0, verseDay = "";
  const verseCard = (today) => {
    const key = U.iso(today); if (verseDay !== key) { verseDay = key; verseOffset = 0; }
    const v = L.verse(today, verseOffset);
    return `<section class="card col-12 verse" aria-label="Verse of the day">
      <div class="verse-top"><div class="eyebrow">${verseOffset ? "Another verse" : "Today’s verse"}</div>
        <div class="verse-acts">${verseOffset ? `<button class="btn sm ghost" data-act="verseReset">Today’s</button>` : ""}<button class="btn sm ghost" data-act="verseNext" aria-label="Show another verse">${I.right}</button></div></div>
      <blockquote class="verse-text">“${U.esc(v.text)}”</blockquote>
      <div class="verse-ref">${U.esc(v.ref)} <span class="faint">NIV</span></div>
      <div class="verse-focus"><span aria-hidden="true">🙏</span><div><b>Today’s focus</b> ${U.esc(v.focus)}</div></div>
    </section>`;
  };
  H.act("verseNext", () => { verseOffset++; H.render(); });
  H.act("verseReset", () => { verseOffset = 0; H.render(); });

  /* Step logging: any day (today or past), edit existing entries, change goal */
  H.saveSteps = (who, iso, n, src = "typed") => {
    const prev = L.steps(who, iso), g = L.stepGoal(who), m = H.member(who) || { name: who };
    Store.put("steps", { id: `steps_${who}_${iso}`, who, date: iso, n, src, at: Date.now(), dev: (navigator.userAgent.match(/iPhone|iPad|Macintosh/) || ["device"])[0].replace("Macintosh", "Mac") });
    return { hitGoal: iso === U.iso(U.today()) && n >= g && prev < g, name: m.name, goal: g };
  };
  const stepsSheet = (who, iso) => {
    const m = H.member(who), today = U.iso(U.today());
    const days = Array.from({ length: 7 }, (_, k) => U.iso(U.addDays(U.today(), -k)));
    ui.sheet({
      title: `${U.esc(m.name)}’s steps`, eyebrow: "Log or edit",
      body: `<div class="field"><label>Day</label><input class="input" id="stepsD" type="date" max="${today}" value="${iso}"></div>
        <div class="field"><label>Steps from Apple Health</label><input class="input num" id="stepsN" type="number" inputmode="numeric" min="0" max="100000" step="1" placeholder="e.g. 8,450" style="font-size:28px;text-align:center"></div>
        <div class="pick text">${[2500, 5000, 7500, 10000].map((n) => `<button type="button" data-n="${n}">${U.nf(n)}</button>`).join("")}</div>
        <div class="h3" style="margin:18px 0 8px">Last 7 days <span class="small faint" style="font-weight:500">· tap a day to edit</span></div>
        <div class="list" id="stepsHist">${days.map((d) => { const n = L.steps(who, d); return `<button type="button" class="item tap" data-day="${d}" style="width:100%;text-align:left"><div class="grow"><div class="title">${U.relDay(U.parse(d))}</div>${(() => { const r = Store.get(`steps_${who}_${d}`); return r && r.at ? `<div class="tiny faint">${r.src === "shortcut" ? "From Shortcut" : "Typed"} · ${new Date(r.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}${U.sameDay(new Date(r.at), U.parse(d)) ? "" : " " + U.fmtDate(new Date(r.at), { month: "short", day: "numeric" })}${r.dev ? " · " + r.dev : ""}</div>` : ""; })()}</div><span class="num ${n >= L.stepGoal(who) ? "" : "muted"}">${n ? U.nf(n) + (n >= L.stepGoal(who) ? " ✓" : "") : "—"}</span></button>`; }).join("")}</div>
        <div class="field" style="margin-top:18px"><label>Daily goal for ${U.esc(m.name)}</label><input class="input num" id="stepsG" type="number" inputmode="numeric" min="1000" max="50000" step="500" value="${L.stepGoal(who)}"></div>`,
      foot: `<button class="btn" data-close>Cancel</button><div class="r"><button class="btn ghost" data-clear>Clear this day</button><button class="btn primary" data-save>Save</button></div>`,
      onMount: (s, api) => {
        const inp = s.querySelector("#stepsN"), day = s.querySelector("#stepsD"), goal = s.querySelector("#stepsG");
        s.querySelector("[data-clear]").onclick = () => { inp.value = ""; s.querySelector("[data-save]").click(); };
        const load = () => { const n = L.steps(who, day.value); inp.value = n || ""; s.querySelectorAll("[data-day]").forEach((b) => b.classList.toggle("on", b.dataset.day === day.value)); };
        load();
        day.onchange = () => { if (day.value > today) day.value = today; load(); };
        s.querySelectorAll("[data-day]").forEach((b) => (b.onclick = () => { day.value = b.dataset.day; load(); inp.focus(); }));
        s.querySelectorAll("[data-n]").forEach((b) => (b.onclick = () => { inp.value = b.dataset.n; }));
        s.querySelector("[data-save]").onclick = () => {
          const d = day.value && day.value <= today ? day.value : today;
          const g = Math.round(+goal.value || 0);
          if (g >= 1000 && g !== L.stepGoal(who)) Store.patch(who, { stepGoal: g });
          const raw = inp.value.trim(), id = `steps_${who}_${d}`;
          if (raw === "" || +raw === 0) { const had = Store.get(id); if (had) Store.del(id); api.close(); ui.toast(had ? `Cleared ${U.relDayIn(U.parse(d))}` : "Nothing to clear"); return; }
          const r = H.saveSteps(who, d, Math.min(100000, Math.max(0, Math.round(+raw || 0))));
          api.close();
          if (r && r.hitGoal) ui.celebrate(`${r.name} hit ${U.nf(r.goal)} steps!`, "👟");
          else ui.toast(r ? `Steps saved for ${U.relDayIn(U.parse(d))}` : "Saved");
        };
      },
    });
  };
  H.stepsSheet = stepsSheet;
  H.act("logSteps", (el) => stepsSheet(el.dataset.who, el.dataset.date || U.iso(U.today())));

  /* Apple Health import via an iPhone Shortcut: opens #steps=WHO:COUNT[:YYYY-MM-DD] */
  /* Apple Health Shortcut link: #steps=WHO:COUNT[:DATE]. DATE can be 2026-12-03, 12/3/26, "Dec 3, 2026" (time ignored). */
  const parseDay = (raw) => {
    if (!raw) return null;
    const t = decodeURIComponent(raw).replace(/\+/g, " ").trim();
    let m = t.match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = t.match(/(\d{1,2})\/(\d{1,2})\/(\d{2,4})/); if (m) { const y = +m[3] < 100 ? 2000 + +m[3] : +m[3]; return new Date(y, +m[1] - 1, +m[2]); }
    const d = new Date(t.replace(/\s+at\s+.*$/i, "").replace(/,?\s+\d{1,2}:\d{2}.*$/, "")); return isNaN(d) ? null : new Date(d.getFullYear(), d.getMonth(), d.getDate());
  };
  H.parseDay = parseDay;
  /* Many days in one link: #stepsdays=WHO:DATE~COUNT|DATE~COUNT|…  (any date format; zeros are skipped) */
  H.importStepsDaysFromLink = () => {
    const m = location.hash.match(/^#stepsdays=([a-z0-9_-]+):(.*)$/i);
    if (!m) return false;
    history.replaceState(null, "", location.pathname + location.search + "#home");
    const who = m[1].toLowerCase();
    if (!H.member(who) || who === "family") { ui.toast(`Unknown person “${who}” in the steps link`); return true; }
    const today = U.iso(U.today()), saved = [];
    decodeURIComponent(m[2]).split(/[|\n]/).map((x) => x.trim()).filter(Boolean).forEach((x) => {
      const [dRaw, nRaw] = x.split(/[~=]/); const d = parseDay(dRaw), n = Math.round(parseFloat(String(nRaw || "").replace(/[^\d.]/g, "")) || 0);
      if (!d || !n) return; const iso = U.iso(d); if (iso > today) return;
      H.saveSteps(who, iso, Math.min(100000, n), "shortcut"); saved.push(iso);
    });
    saved.sort();
    const nm = H.member(who).name, fmt = (i) => U.fmtDate(U.parse(i), { month: "short", day: "numeric" });
    ui.toast(saved.length ? `${nm}: steps saved for ${U.plural(saved.length, "day")} (${fmt(saved[0])}${saved.length > 1 ? " – " + fmt(saved[saved.length - 1]) : ""})` : `${nm}: no step data found in that link`, { ms: 6000 });
    setTimeout(() => { const S = H.Sync || {}; if (saved.length && !S.family && S.status !== "connecting" && S.status !== "syncing") ui.toast("⚠️ This browser isn’t signed in, so these steps won’t reach the iPad. Open Settings → Sync & sign-in here and sign in once.", { ms: 12000 }); }, 4000);
    return true;
  };
  H.importStepsFromLink = () => {
    const m = location.hash.match(/^#steps=([a-z0-9_-]+):(\d{1,6})(?::(.*))?$/i);
    if (!m) return false;
    const who = m[1].toLowerCase(), n = Math.min(100000, +m[2]), today = U.iso(U.today());
    const pd = parseDay(m[3]), iso = pd && U.iso(pd) <= today ? U.iso(pd) : today;
    history.replaceState(null, "", location.pathname + location.search + "#home");
    if (!H.member(who) || who === "family") { ui.toast(`Unknown person “${who}” in the steps link`); return false; }
    const r = H.saveSteps(who, iso, n, "shortcut");
    const when = iso === today ? "today" : U.relDayIn(U.parse(iso));
    if (r.hitGoal) ui.celebrate(`${r.name} hit ${U.nf(r.goal)} steps!`, "👟", `${U.nf(n)} steps saved for ${when}`);
    else ui.toast(`${r.name}: ${U.nf(n)} steps saved for ${when}`);
    /* The Shortcut opens Safari, which keeps its own copy of the hub. If it isn't signed in, the steps never reach the family. */
    setTimeout(() => { const S = H.Sync || {}; if (!S.family && S.status !== "connecting" && S.status !== "syncing") ui.toast("⚠️ This browser isn’t signed in, so these steps won’t reach the iPad. Open Settings → Sync & sign-in here and sign in once.", { ms: 12000 }); }, 4000);
    return true;
  };

  /* Setup banner (sync, samples) */
  H.banner = () => {
    const s = H.sampleCount();
    if (!s || Store.local("hideSampleBanner")) return "";
    return `<div class="banner">✨ <span>You’re looking at <b>sample meals, chores and events</b> to show how the hub works. Edit anything, or clear them all when you’re ready.</span>
      <button class="btn sm" data-act="clearSamples">Clear samples</button><button class="btn sm ghost" data-act="hideBanner" aria-label="Hide">${I.close}</button></div>`;
  };
  H.act("hideBanner", () => { Store.local("hideSampleBanner", true); H.render(); });
  H.act("clearSamples", async () => {
    if (!(await ui.confirm(`Remove ${H.sampleCount()} sample items?`, { ok: "Clear samples", detail: "Your family, Levi’s calendar and anything you’ve added or edited stay put." }))) return;
    const n = H.clearSamples(); ui.toast(`Cleared ${n} sample items`);
  });
})();
