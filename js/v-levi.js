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
    const last = new Date(next.getFullYear() - 1, bm - 1, bd);
    const yearPct = Math.round((U.daysBetween(last, t) / U.daysBetween(last, next)) * 100);
    return { date: next, age: next.getFullYear() - by, now: next.getFullYear() - by - 1, days: sleepsUntil(next), yearPct };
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
    if (b.days === 0) return `<section class="lv-card lv-bday party"><div class="lv-age"><b>${b.age}</b><span>years old</span></div>
      <div class="grow"><div class="lv-h">Happy birthday, Levi! 🎉</div><div class="lv-s">You’re ${b.age} today!</div></div></section>`;
    return `<section class="lv-card lv-bday lv-tapme" data-act="levParty" role="button" tabindex="0">
      <div class="lv-age"><b>${b.now}</b><span>years old</span></div>
      <div class="grow"><div class="lv-lbl">🎂 Birthday countdown</div>
        <div class="lv-h">${b.days} ${b.days === 1 ? "sleep" : "sleeps"} until you’re ${b.age}!</div>
        <div class="lv-bar" role="img" aria-label="${b.yearPct}% of the way to your birthday"><i style="width:${b.yearPct}%"></i><span>🎂</span></div>
        <div class="lv-s">${U.fmtDate(b.date, { weekday: "long", month: "long", day: "numeric" })}</div></div>
    </section>`;
  };

  /* Christmas countdown for Levi: Dec 1–26, big and festive */
  const xmas = () => {
    const t = U.today(); if (t.getMonth() !== 11 || t.getDate() > 26) return "";
    const days = U.daysBetween(t, new Date(t.getFullYear(), 11, 25));
    const head = days > 1 ? `${days} sleeps until Christmas!` : days === 1 ? "Christmas Eve! 1 more sleep!" : "Merry Christmas, Levi! 🎁";
    const sub = days > 1 ? "Jesus’ birthday is almost here 🌟" : days === 1 ? "Time to put out cookies 🍪" : "Celebrating Jesus’ birthday 🌟";
    return `<section class="lv-card lv-xmas lv-tapme" data-act="levParty" role="button" tabindex="0"><div class="lv-xnum">${days > 0 ? `<b>${days}</b><span>${days === 1 ? "sleep" : "sleeps"}</span>` : "🎄"}</div>
      <div class="grow"><div class="lv-lbl">🎄 Christmas countdown</div><div class="lv-h">${head}</div><div class="lv-s">${sub}</div></div><span class="lv-snow" aria-hidden="true">❄️🎁⛄</span></section>`;
  };

  /* Encouragement: a kid-friendly Bible verse + a "be brave" thought, same all day, new each morning */
  const KID_VERSES = [
    ["Joshua 1:9", "Be strong and courageous. Do not be afraid; do not be discouraged, for the LORD your God will be with you wherever you go."],
    ["Philippians 4:13", "I can do all this through him who gives me strength."],
    ["Psalm 56:3", "When I am afraid, I put my trust in you."],
    ["Ephesians 4:32", "Be kind and compassionate to one another, forgiving each other, just as in Christ God forgave you."],
    ["Psalm 118:24", "The LORD has done it this very day; let us rejoice today and be glad."],
    ["1 Timothy 4:12", "Don’t let anyone look down on you because you are young, but set an example for the believers in speech, in conduct, in love, in faith and in purity."],
    ["Proverbs 3:5", "Trust in the LORD with all your heart and lean not on your own understanding."],
    ["Matthew 5:14", "You are the light of the world. A town built on a hill cannot be hidden."],
    ["Psalm 139:14", "I praise you because I am fearfully and wonderfully made."],
    ["Colossians 3:23", "Whatever you do, work at it with all your heart, as working for the Lord."],
    ["Deuteronomy 31:6", "Be strong and courageous. Do not be afraid or terrified… for the LORD your God goes with you; he will never leave you nor forsake you."],
    ["Psalm 23:1", "The LORD is my shepherd, I lack nothing."],
    ["John 15:12", "My command is this: Love each other as I have loved you."],
    ["Isaiah 41:10", "So do not fear, for I am with you; do not be dismayed, for I am your God."],
  ];
  const KID_THOUGHTS = [
    ["🦁", "Brave isn’t not being scared. It’s trying anyway."],
    ["🌱", "Mistakes help your brain grow."],
    ["⭐", "Little steps every day add up to big things."],
    ["🤝", "Be the friend you’d want to have."],
    ["🚀", "You can’t do it… yet. Keep going!"],
    ["💛", "Kind words are like sunshine."],
    ["🏆", "Do your best, then be proud of it."],
    ["🐢", "Slow is okay. Quitting is not."],
    ["🎨", "There’s only one you. That’s your superpower."],
    ["🙏", "Say thank you for three things today."],
  ];
  const dayIdx = (n) => { const t = U.today(); return (Math.floor(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 864e5) % n + n) % n; };
  const JOKES = [
    ["Why did the cookie go to the doctor?", "It felt crummy! 🍪"],
    ["What do you call a sleeping dinosaur?", "A dino-snore! 🦕"],
    ["Why can’t a bicycle stand up by itself?", "It’s two-tired! 🚲"],
    ["What do elves learn in school?", "The elf-abet! 🧝"],
    ["What do you call a dog magician?", "A labracadabrador! 🐶"],
    ["Why did the math book look sad?", "It had too many problems! 📘"],
    ["What did one plate say to the other?", "Dinner’s on me! 🍽️"],
    ["What do snowmen eat for breakfast?", "Frosted flakes! ⛄"],
    ["Why are fish so smart?", "They live in schools! 🐟"],
    ["What do you call a bear with no teeth?", "A gummy bear! 🐻"],
  ];
  const FACTS = [
    ["🐙", "An octopus has three hearts!"],
    ["🦩", "A group of flamingos is called a flamboyance."],
    ["🦋", "Butterflies taste with their feet."],
    ["🍌", "Bananas are berries, but strawberries aren’t!"],
    ["🐦", "Hummingbirds can fly backwards."],
    ["🦦", "Sea otters hold hands while they sleep so they don’t float apart."],
    ["❤️", "Your heart beats about 100,000 times every day."],
    ["🗼", "The Eiffel Tower gets a little taller in summer when the metal warms up."],
    ["🐨", "Koalas sleep about 20 hours a day."],
    ["🐋", "A blue whale’s heart is about as big as a golf cart."],
  ];
  const funRow = () => {
    const [q, a] = JOKES[dayIdx(JOKES.length)], [fe, fact] = FACTS[dayIdx(FACTS.length)];
    return `<button type="button" class="lv-card lv-joke" data-act="levJoke" aria-label="Joke of the day. Tap to see the answer."><div class="lv-big">😂</div><div class="grow"><div class="lv-lbl">Joke of the day</div><div class="lv-quote">${U.esc(q)}</div><div class="lv-punch">${U.esc(a)}</div><div class="lv-tap">Tap for the answer!</div></div></button>
      <section class="lv-card lv-fact"><div class="lv-big">${fe}</div><div class="grow"><div class="lv-lbl">Did you know?</div><div class="lv-quote">${U.esc(fact)}</div></div></section>`;
  };
  const encourage = () => {
    const [ref, text] = KID_VERSES[dayIdx(KID_VERSES.length)], [e, thought] = KID_THOUGHTS[dayIdx(KID_THOUGHTS.length)];
    return `<section class="lv-card lv-verse"><div class="lv-big">📖</div><div class="grow"><div class="lv-lbl">God’s word for today</div><div class="lv-quote">“${U.esc(text)}”</div><div class="lv-s">${U.esc(ref)}</div></div></section>
      <section class="lv-card lv-thought"><div class="lv-big">${e}</div><div class="grow"><div class="lv-lbl">Today’s big thought</div><div class="lv-quote">${U.esc(thought)}</div></div></section>`;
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

  /* ---------- Rate: last night's dinner + today's (or the last) school lunch, big faces ---------- */
  const FACES = [[1, "😖", "Yuck"], [2, "😕", "Meh"], [3, "🙂", "OK"], [4, "😋", "Yum"], [5, "🤩", "Love it"]];
  const lastDinner = () => {
    for (let i = (new Date().getHours() >= 18 ? 0 : 1); i <= 3; i++) {
      const iso = U.iso(U.addDays(U.today(), -i)), p = L.planFor(iso).find((x) => x.slot === "dinner" && !x.leftover && Store.get(x.recipe) && !(L.isOut && L.isOut(x)));
      if (p && (L.diners ? L.diners(iso, "dinner").includes(KID) : true)) return { iso, p, r: Store.get(p.recipe), score: ((Store.get("rate_" + iso) || {}).scores || {})[KID] || 0, i };
    }
    return null;
  };
  const lastLunch = () => {
    for (let i = (new Date().getHours() >= 12 ? 0 : 1); i <= 4; i++) {
      const iso = U.iso(U.addDays(U.today(), -i)), p = L.planFor(iso).find((x) => x.slot === "school" && Store.get(x.recipe));
      if (p) return { iso, p, r: Store.get(p.recipe), score: (Store.get("lrate_" + iso) || {}).score || 0, i };
    }
    return null;
  };
  const faceRow = (kind, iso, score) => `<div class="lv-faces" role="radiogroup">${FACES.map(([n, e, l]) => `<button type="button" class="lv-face ${score === n ? "on" : ""}" data-act="levRate" data-k="${kind}" data-date="${iso}" data-n="${n}" role="radio" aria-checked="${score === n}" aria-label="${l}"><span>${e}</span><small>${l}</small></button>`).join("")}</div>`;
  const rateCards = () => {
    const d = lastDinner(), l = lastLunch(); if (!d && !l) return "";
    const when = (i, meal) => (i === 0 ? `today’s ${meal}` : i === 1 ? (meal === "dinner" ? "last night’s dinner" : "yesterday’s lunch") : `${U.dayName(U.addDays(U.today(), -i), "long")}’s ${meal}`);
    return `<div class="lv-top">
      ${d ? `<section class="lv-card lv-rate"><div class="grow"><div class="lv-lbl">⭐ Rate ${when(d.i, "dinner")}</div><div class="lv-h">${d.r.emoji || "🍽️"} ${U.esc(d.r.name)}</div>${faceRow("dinner", d.iso, Math.round(d.score))}</div></section>` : ""}
      ${l ? `<section class="lv-card lv-rate"><div class="grow"><div class="lv-lbl">⭐ Rate ${when(l.i, "lunch")}</div><div class="lv-h">${l.r.emoji || "🎒"} ${U.esc(l.r.name)}</div>${faceRow("lunch", l.iso, l.score)}</div></section>` : ""}
    </div>`;
  };

  /* ---------- Wish list + Christmas list (synced, so Mom and Dad see them) ---------- */
  const LIST_EMO = ["🎁", "🧸", "🚲", "🎮", "📚", "⚽", "🦖", "🚀", "🎨", "🧩", "🏀", "🎧"];
  const listItems = (list) => Store.all("wish", (w) => w.who === KID && w.list === list && !w.done).sort((a, b) => (a.at || 0) - (b.at || 0));
  const listCard = (list) => {
    const xmasSeason = U.today().getMonth() >= 9; // Oct–Dec
    const meta = list === "xmas" ? { t: "🎄 My Christmas list", cls: "lv-xlist", empty: "What would you love for Christmas?" } : { t: "⭐ My wish list", cls: "lv-wlist", empty: "Something you’re saving stars or dreaming about?" };
    if (list === "xmas" && !xmasSeason && !listItems("xmas").length) return "";
    const items = listItems(list);
    return `<section class="lv-card ${meta.cls}"><div class="grow">
      <div class="lv-lt"><div class="lv-lbl">${meta.t}</div><span class="lv-count">${items.length}</span></div>
      <div class="lv-wishes">${items.map((w) => `<div class="lv-wish"><span>${U.esc(w.emoji || "🎁")}</span><b>${U.esc(w.title)}</b><button class="lv-x" data-act="levWishDel" data-id="${w.id}" aria-label="Remove ${U.esc(w.title)}">×</button></div>`).join("") || `<div class="lv-s">${meta.empty}</div>`}</div>
      <button class="lv-btn lv-add" data-act="levWishAdd" data-list="${list}">+ Add</button></div></section>`;
  };

  H.view("levi", () => {
    const m = H.member(KID); if (!m) return `<div class="empty">Levi isn’t set up on this device yet.</div>`;
    const snow = U.today().getMonth() === 11 ? `<div class="lv-snowfall" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--x:${(i * 6.3 + 2) % 100}%;--d:${7 + (i % 5) * 1.6}s;--w:${-(i % 7) * 1.3}s;--s:${12 + (i % 4) * 5}px">${i % 4 ? "❄" : "✦"}</i>`).join("")}</div>` : "";
    const stars = L.stars(KID).balance;
    const hr = new Date().getHours(), hello = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
    return `<div class="levi-tab">
      ${snow}
      <div class="lv-hello">${ui.avatar(m, 72)}<div><div class="lv-hi">${hello}, ${U.esc(m.name)}! <span class="lv-wave" aria-hidden="true">👋</span></div><div class="lv-s">${U.fmtDate(U.today(), { weekday: "long", month: "long", day: "numeric" })}</div></div>
        <button type="button" class="lv-stars" data-act="levParty" aria-label="${stars} stars">⭐ <b class="num">${stars}</b></button></div>
      ${xmas()}
      <div class="lv-top">${myWeek()}${birthday()}</div>
      <div class="lv-top">${encourage()}</div>
      <div class="lv-top">${funRow()}</div>
      ${rateCards()}
      ${H.kidBoard ? H.kidBoard(KID) : ""}
      <div class="lv-row">${tonight()}${lunch()}${steps()}</div>
      <div class="lv-top">${listCard("xmas")}${listCard("wish")}</div>
    </div>`;
  });

  H.act("levRate", (el) => {
    const iso = el.dataset.date, n = +el.dataset.n;
    if (el.dataset.k === "dinner") {
      const p = L.planFor(iso).find((x) => x.slot === "dinner" && !x.leftover); if (!p) return;
      const cur = Store.get("rate_" + iso) || { id: "rate_" + iso, date: iso, scores: {} };
      Store.put("rating", Object.assign({}, cur, { date: iso, plan: p.id, recipe: p.recipe, scores: Object.assign({}, cur.scores, { [KID]: n }) }));
    } else {
      const p = L.planFor(iso).find((x) => x.slot === "school"); if (!p) return;
      Store.put("lunchrating", { id: "lrate_" + iso, date: iso, plan: p.id, recipe: p.recipe, who: KID, score: n });
    }
    if (n >= 4) ui.confetti && ui.confetti(30);
    ui.toast(n >= 4 ? "Yum! Thanks, Levi! 😋" : n <= 2 ? "Got it. We’ll remember! 👍" : "Thanks for telling us!");
  });
  H.act("levWishAdd", (el) => {
    const list = el.dataset.list;
    const s = ui.sheet({
      title: list === "xmas" ? "Add to my Christmas list 🎄" : "Add to my wish list ⭐",
      body: `<form id="wf"><div class="field"><label>What is it?</label><input class="input lv-in" name="title" required maxlength="60" placeholder="${list === "xmas" ? "A new bike…" : "A LEGO set…"}" autocomplete="off"></div>
        <div class="field"><span class="lbl">Pick a picture</span>${ui.emojiPicker("emoji", "🎁", LIST_EMO)}</div></form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Add it!</button></div>`,
      onMount: (box) => {
        const f = box.querySelector("#wf"), go = () => { if (!f.reportValidity()) return; const d = ui.formData(f); Store.put("wish", { who: KID, list, title: d.title.trim(), emoji: d.emoji || "🎁", at: Date.now() }); s.close(); ui.confetti && ui.confetti(30); ui.toast("Added! Mom and Dad can see it 💛"); };
        box.querySelector("[data-save]").onclick = go; f.addEventListener("submit", (e) => { e.preventDefault(); go(); });
      },
    });
  });
  H.act("levWishDel", async (el) => {
    const w = Store.get(el.dataset.id); if (!w) return;
    if (!(await ui.confirm(`Take “${w.title}” off your list?`, { ok: "Yes, remove it", danger: false }))) return;
    ui.softDelete ? ui.softDelete(w.id, "Removed") : Store.del(w.id);
  });
  H.act("levJoke", (el) => { el.classList.toggle("open"); if (el.classList.contains("open")) ui.confetti && ui.confetti(24); });
  H.act("levParty", (el) => { ui.confetti && ui.confetti(40); el.classList.remove("wiggle"); void el.offsetWidth; el.classList.add("wiggle"); });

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
