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
  let enter = true; addEventListener("hashchange", () => { if (/^#levi/.test(location.hash)) enter = true; });
  let lastFx = 0;
  const fx = (n = 30, msg) => { const now = Date.now(); if (now - lastFx < 1500) return; lastFx = now; ui.confetti && ui.confetti(n); if (msg) ui.toast(msg); };
  const edit = { dinner: false, lunch: false };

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
  const WORDS = [
    ["Brave", "🦁", "Doing something even when it feels scary.", "Levi was brave at the doctor."],
    ["Curious", "🔍", "Wanting to learn or find out about things.", "The curious cat peeked in the box."],
    ["Grateful", "🙏", "Feeling thankful for what you have.", "I’m grateful for my family."],
    ["Enormous", "🐘", "Really, really big.", "The elephant was enormous!"],
    ["Patient", "⏳", "Waiting calmly without getting upset.", "Be patient while the cookies bake."],
    ["Gigantic", "🦕", "Huge! Even bigger than big.", "The dinosaur footprint was gigantic."],
    ["Generous", "🎁", "Happy to share with others.", "Sharing your snack is generous."],
    ["Fascinating", "🌌", "Super interesting.", "Space is fascinating!"],
    ["Determined", "💪", "Not giving up, even when it’s hard.", "He was determined to ride his bike."],
    ["Delicious", "😋", "Tastes really yummy.", "Taco Tuesday is delicious!"],
    ["Courage", "🛡️", "The strength to do hard things.", "It takes courage to try something new."],
    ["Explore", "🧭", "To look around and discover new places.", "Let’s explore the backyard!"],
    ["Kindness", "💛", "Being friendly and caring to others.", "Kindness makes people smile."],
    ["Peculiar", "🦄", "Strange or unusual.", "That’s a peculiar-looking rock."],
    ["Swift", "🐆", "Very fast.", "The cheetah is swift."],
    ["Joyful", "🎉", "Full of happiness.", "Christmas morning is joyful."],
    ["Invent", "💡", "To make something new that nobody made before.", "Let’s invent a new game!"],
    ["Honest", "🤝", "Telling the truth.", "Being honest builds trust."],
    ["Tremendous", "🌋", "Very big or amazing.", "That was a tremendous jump!"],
    ["Imagine", "🌈", "To make a picture in your mind.", "Imagine flying like a bird."],
  ];
  const wordCard = () => {
    const [w, e, mean, ex] = WORDS[dayIdx(WORDS.length)];
    return `<section class="lv-card lv-word"><div class="lv-big">${e}</div><div class="grow"><div class="lv-lbl">Word of the day</div><div class="lv-word-w">${w}</div><div class="lv-quote lv-q-s">${U.esc(mean)}</div><div class="lv-s">“${U.esc(ex)}”</div></div></section>`;
  };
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
      <div class="lv-big">${r ? ui.recipeThumb(r) : "🤔"}</div>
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
      <div class="lv-big">${r ? ui.recipeThumb(r, "", "🎒") : "🎒"}</div>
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
  /* Big stars he taps for whole numbers, then − / + for tenths (4.9!). Stars fill partway. */
  const fmt1 = (v) => (v ? (Number.isInteger(v) ? String(v) : v.toFixed(1)) : "–");
  const faceRow = (kind, iso, score) => {
    const v = +score || 0, face = v ? FACES[Math.min(4, Math.max(0, Math.round(v) - 1))] : null;
    const starsHtml = (live) => [1, 2, 3, 4, 5].map((n) => { const f = Math.max(0, Math.min(1, v - (n - 1))); return `<span class="lv-star ${f >= 1 ? "on" : f > 0 ? "part" : ""} ${live ? "" : "static"}" style="--f:${Math.round(f * 100)}%">★</span>`; }).join("");
    if (v && !edit[kind]) return `<div class="lv-stars-row lv-locked"><div class="lv-starbox" aria-label="You gave it ${fmt1(v)} stars">${starsHtml(false)}</div>
      <span class="lv-score">${fmt1(v)}</span>${face ? `<span class="lv-face-say">${face[1]} ${face[2]}</span>` : ""}
      <span class="lv-saved">✓ Saved!</span><button type="button" class="lv-change" data-act="levRateEdit" data-k="${kind}">Change</button></div>`;
    return `<div class="lv-stars-row">
      <div class="lv-starbox" role="radiogroup" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => { const f = Math.max(0, Math.min(1, v - (n - 1))); return `<button type="button" class="lv-star ${f >= 1 ? "on" : f > 0 ? "part" : ""}" style="--f:${Math.round(f * 100)}%" data-act="levRate" data-k="${kind}" data-date="${iso}" data-n="${n}" role="radio" aria-checked="${n === Math.ceil(v)}" aria-label="${n} star${n > 1 ? "s" : ""}">★</button>`; }).join("")}</div>
      <div class="lv-fine"><button type="button" class="lv-nudge" data-act="levNudge" data-k="${kind}" data-date="${iso}" data-d="-1" ${v > 0.1 ? "" : "disabled"} aria-label="A little less">−</button>
        <span class="lv-score">${fmt1(v)}</span>
        <button type="button" class="lv-nudge" data-act="levNudge" data-k="${kind}" data-date="${iso}" data-d="1" ${v && v < 5 ? "" : "disabled"} aria-label="A little more">+</button></div>
      ${face ? `<span class="lv-face-say" aria-hidden="true">${face[1]} ${face[2]}</span>` : ""}
      ${v ? `<button type="button" class="lv-btn lv-done" data-act="levRateDone" data-k="${kind}">Done ✓</button>` : ""}
    </div>`;
  };
  const curScore = (kind, iso) => (kind === "dinner" ? +(((Store.get("rate_" + iso) || {}).scores || {})[KID] || 0) : +((Store.get("lrate_" + iso) || {}).score || 0));
  const saveScore = (kind, iso, n) => {
    n = n > 0 ? Math.round(Math.min(5, n) * 10) / 10 : 0;
    if (kind === "dinner") {
      const p = L.planFor(iso).find((x) => x.slot === "dinner" && !x.leftover); if (!p) return null;
      const cur = Store.get("rate_" + iso) || { id: "rate_" + iso, date: iso, scores: {} };
      Store.put("rating", Object.assign({}, cur, { date: iso, plan: p.id, recipe: p.recipe, scores: Object.assign({}, cur.scores, { [KID]: n }) }));
    } else {
      const p = L.planFor(iso).find((x) => x.slot === "school"); if (!p) return null;
      Store.put("lunchrating", { id: "lrate_" + iso, date: iso, plan: p.id, recipe: p.recipe, who: KID, score: n });
    }
    return n;
  };
  const rateCards = () => {
    const d = lastDinner(), l = lastLunch(); if (!d && !l) return "";
    const when = (i, meal) => (i === 0 ? `today’s ${meal}` : i === 1 ? (meal === "dinner" ? "last night’s dinner" : "yesterday’s lunch") : `${U.dayName(U.addDays(U.today(), -i), "long")}’s ${meal}`);
    return `<div class="lv-top">
      ${d ? `<section class="lv-card lv-rate"><div class="grow"><div class="lv-lbl">⭐ Rate ${when(d.i, "dinner")}</div><div class="lv-h">${d.r.emoji || "🍽️"} ${U.esc(d.r.name)}</div>${faceRow("dinner", d.iso, d.score)}</div></section>` : ""}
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
      <div class="lv-lt"><div class="lv-lbl">${meta.t}</div><span class="lv-count">${items.length}</span>
        <button type="button" class="lv-btn" style="margin-left:auto;min-height:40px;font-size:14px;padding:0 14px" data-act="levListOpen" data-list="${list}">${items.length ? "Open list →" : "+ Add"}</button>
      </div>
      ${items.length ? `<div class="lv-wishes">${items.slice(0, 3).map((w) => `<div class="lv-wish"><span>${U.esc(w.emoji || "🎁")}</span><b>${U.esc(w.title)}</b></div>`).join("")}${items.length > 3 ? `<button type="button" class="lv-paste" style="min-height:38px" data-act="levListOpen" data-list="${list}">+${items.length - 3} more…</button>` : ""}</div>`
        : `<div class="lv-s">${meta.empty}</div>`}
    </div></section>`;
  };
  H.act("levListOpen", (el) => {
    const list = el.dataset.list;
    const isXmas = list === "xmas";
    ui.sheet({
      title: isXmas ? "🎄 My Christmas List" : "⭐ My Wish List",
      eyebrow: "Tap × to remove, or add something new", wide: true,
      body: `<div id="lvListBody"></div>`,
      foot: `<button type="button" class="btn" data-act="levWishPaste" data-list="${list}">📋 Paste a list</button><div class="r"><button type="button" class="btn" data-close>Done</button><button type="button" class="btn primary" data-act="levWishAdd" data-list="${list}">+ Add item</button></div>`,
      onMount: (box, sheet) => {   /* use the handle passed in; the sheet isn't returned yet while onMount runs */
        const draw = () => {
          if (!box.isConnected) { off(); return; }   /* sheet closed (Done, ×, or tap outside): stop listening */
          const items = listItems(list);
          box.querySelector("#lvListBody").innerHTML = items.length
            ? `<div class="lv-wishes">${items.map((w) => `<div class="lv-wish"><span>${U.esc(w.emoji || "🎁")}</span><b>${U.esc(w.title)}</b><button class="lv-x" data-act="levWishDel" data-id="${w.id}" aria-label="Remove ${U.esc(w.title)}">×</button></div>`).join("")}</div>`
            : `<div class="empty" style="padding:20px">${isXmas ? "What would you love for Christmas?" : "Something you’re saving stars or dreaming about?"}</div>`;
        };
        let off = () => {};
        off = Store.on(draw);
        const origClose = sheet.close;
        sheet.close = () => { off(); origClose(); };
        draw();
      },
    });
  });

  const MOODS = [
    ["happy", "😄", "Happy", "#FFE7A8"], ["excited", "🤩", "Excited", "#FFD6A8"], ["calm", "😌", "Calm", "#D6EFD8"], ["tired", "😴", "Tired", "#E3DDF2"],
    ["sad", "😢", "Sad", "#D6E6F7"], ["worried", "😟", "Worried", "#E8E0F5"], ["mad", "😠", "Mad", "#F7D6D2"], ["silly", "🤪", "Silly", "#FFDDEE"],
  ];
  const TOUGH = { sad: 1, worried: 1, mad: 1, tired: 1 };
  const MOOD_HELP = {
    happy: { say: "Yay! What made you happy today?", chips: ["Playing", "A friend", "Family time", "Something at school", "Just because"] },
    excited: { say: "Woohoo! What are you excited about?", chips: ["Christmas", "Something fun later", "A friend", "My birthday", "Just excited!"] },
    calm: { say: "Calm feels nice. What helps you feel calm?", chips: ["Reading", "Quiet time", "Being outside", "Hugs", "Music"] },
    silly: { say: "Ha! Silly is the best. Want to tell a joke later?", chips: ["Yes!", "I’ll make a funny face", "Dance party"] },
    tired: { say: "It’s okay to be tired. What would help?", chips: ["A rest", "A snack", "Quiet time", "A hug", "Going to bed early"] },
    sad: { say: "It’s okay to feel sad. Want to tell us what happened?", chips: ["Something at school", "With a friend", "I miss someone", "I got hurt", "I don’t know"] },
    worried: { say: "Worries feel big sometimes. What’s on your mind?", chips: ["School", "Something new", "A friend", "Bad dream", "I don’t know"] },
    mad: { say: "Mad is a real feeling. What made you mad?", chips: ["Someone wasn’t fair", "I didn’t get a turn", "Something broke", "I don’t know"] },
  };
  const MOOD_COOLDOWN = 60 * 60 * 1000;
  const todayMoods = () => Store.all("mood", (x) => x.who === KID && U.iso(new Date(x.at)) === U.iso(U.today())).sort((a, b) => a.at - b.at);
  const latestMood = () => Store.all("mood", (x) => x.who === KID).sort((a, b) => b.at - a.at)[0] || null;
  const moodWaitMins = () => { const last = latestMood(); if (!last) return 0; const left = MOOD_COOLDOWN - (Date.now() - last.at); return left > 0 ? Math.ceil(left / 60000) : 0; };
  const moodCard = () => {
    const list = todayMoods(), n = list.length, last = list[n - 1], lm = last && MOODS.find((x) => x[0] === last.mood);
    const wait = moodWaitMins();
    const tip = (x) => { const m = MOODS.find((y) => y[0] === x.mood); return m ? `${m[2]} at ${new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` : ""; };
    return `<section class="lv-card lv-mood"><div class="grow">
      <div class="lv-lt"><div class="lv-lbl">💛 How are you feeling?</div>
        ${n ? `<span class="lv-mood-now" title="${tip(last)}">${lm ? lm[1] : "💛"}</span><span class="lv-count" aria-label="${n} check-ins today">${n}</span><span class="lv-s" style="margin:0">${n === 1 ? "check-in" : "check-ins"} today</span>` : ""}</div>
      <div class="lv-moods">${MOODS.map(([k, e, l, c]) => `<button type="button" class="lv-mood-b ${wait ? "cool" : ""}" style="--mc:${c}${wait ? ";opacity:.55" : ""}" data-act="levMood" data-m="${k}"><span>${e}</span><small>${l}</small></button>`).join("")}</div>
      ${n > 1 ? `<div class="lv-mood-trail" aria-label="Today’s feelings">${list.map((x) => { const m = MOODS.find((y) => y[0] === x.mood); return `<span title="${tip(x)}">${m ? m[1] : "💛"}</span>`; }).join("")}</div>` : ""}
      ${last ? `<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:6px">
        <button type="button" class="lv-paste" style="min-height:44px" data-act="levMoodNote" data-id="${last.id}">${last.note ? "✏️ Edit my note" : "✏️ Add a note to my feeling"}</button>
        ${last.note ? `<span class="lv-s" style="margin:0">“${U.esc(last.note)}”</span>` : ""}
      </div>` : ""}
      <div class="lv-s">${wait ? `Thanks for checking in! You can log a new feeling in <b>${wait} min</b>. 💛` : "You can tell us once every hour. All feelings are okay. 💛"}</div>
    </div></section>`;
  };
  H.act("levMoodNote", (el) => {
    const rec = Store.get(el.dataset.id); if (!rec) return;
    const mm = MOODS.find((x) => x[0] === rec.mood) || ["💛", "💛", "Feeling"];
    const s = ui.sheet({
      title: `${mm[1]} Add a note`, eyebrow: `About feeling ${mm[2].toLowerCase()}`,
      body: `<form id="mnf"><textarea class="input lv-in" name="note" rows="3" maxlength="200" placeholder="Type or tap the mic 🎤 to tell Mom &amp; Dad more…">${U.esc(rec.note || "")}</textarea></form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save note 💛</button></div>`,
      onMount: (box) => {
        const f = box.querySelector("#mnf");
        box.querySelector("[data-save]").onclick = () => {
          Store.patch(rec.id, { note: f.note.value.trim() });
          s.close(); fx(25, "Note saved for Mom & Dad! 💛");
        };
      },
    });
  });
  H.act("levMood", (el) => {
    const wait = moodWaitMins();
    if (wait) { ui.toast(`You just checked in! Next feeling check-in in ${wait} min 💛`); return; }
    const k = el.dataset.m, mm = MOODS.find((x) => x[0] === k), help = MOOD_HELP[k], tough = !!TOUGH[k];
    const rec = Store.put("mood", { who: KID, mood: k, at: Date.now() });
    const s = ui.sheet({
      title: `${mm[1]} You feel ${mm[2].toLowerCase()}`, eyebrow: "Thanks for telling us",
      body: `<div class="lv-mood-sheet">
        <p class="lv-mq">${help.say}</p>
        <div class="lv-chips">${help.chips.map((c) => `<button type="button" class="lv-chip" data-why="${U.esc(c)}">${U.esc(c)}</button>`).join("")}</div>
        ${tough ? `<div class="lv-help">
          <button type="button" class="lv-help-b" data-breathe>🫧<b>Bubble breaths</b><small>Breathe with the bubble</small></button>
          <button type="button" class="lv-help-b" data-hug>🤗<b>I’d like a hug</b><small>Mom or Dad will see it</small></button>
          <button type="button" class="lv-help-b" data-talk>💬<b>I want to talk</b><small>Mom or Dad will see it</small></button>
        </div>
        <div class="lv-breathe" hidden><div class="lv-bubble"></div><div class="lv-breathe-t">Breathe in…</div></div>
        <p class="lv-verse-s">“When I am afraid, I put my trust in you.” <span>Psalm 56:3</span></p>` : ""}
        <div class="field" style="margin-top:14px"><label style="font:700 14px var(--round);color:#7A5A22">Add a note to your feeling (optional)</label><textarea class="input lv-in" id="moodNote" rows="2" maxlength="200" placeholder="Type or use the mic 🎤…"></textarea></div>
      </div>`,
      foot: `<div class="r"><button class="btn primary" data-done-mood>Save &amp; Done</button></div>`,
      onMount: (box) => {
        box.querySelectorAll("[data-why]").forEach((b) => (b.onclick = () => { box.querySelectorAll("[data-why]").forEach((x) => x.classList.remove("on")); b.classList.add("on"); Store.patch(rec.id, { why: b.dataset.why }); }));
        const mn = box.querySelector("#moodNote");
        const saveNote = () => { const v = mn ? mn.value.trim() : ""; if (v) Store.patch(rec.id, { note: v }); };
        if (mn) mn.addEventListener("change", saveNote);
        box.querySelector("[data-done-mood]").onclick = () => { saveNote(); s.close(); H.render(); };
        const ask = (what, b, msg) => { Store.patch(rec.id, { [what]: true }); b.classList.add("on"); b.querySelector("small").textContent = msg; };
        const hug = box.querySelector("[data-hug]"); if (hug) hug.onclick = () => ask("hug", hug, "Sent! A hug is on the way 💛");
        const talk = box.querySelector("[data-talk]"); if (talk) talk.onclick = () => ask("talk", talk, "Sent! We’ll come talk 💛");
        const br = box.querySelector("[data-breathe]"); if (br) br.onclick = () => {
          const area = box.querySelector(".lv-breathe"), t = area.querySelector(".lv-breathe-t"); area.hidden = false; area.classList.add("go");
          let i = 0; const steps = ["Breathe in…", "Hold…", "Breathe out…"]; t.textContent = steps[0];
          const id = setInterval(() => { if (!document.body.contains(area)) return clearInterval(id); i++; if (i >= 9) { clearInterval(id); t.textContent = "Great job! 💛"; area.classList.remove("go"); return; } t.textContent = steps[i % 3]; }, 3000);
        };
      },
    });
    if (!tough) fx(30);
  });

  /* ---------- Star Catch: a quick tapping game (30 seconds) ---------- */
  const starBest = () => Math.max(+(Store.get("starcatch_levi")?.best || 0), +(Store.local("starCatchBest") || 0));
  const gameCard = () => {
    const best = starBest();
    return `<section class="lv-card lv-game"><div class="grow">
      <div class="lv-lt"><div class="lv-lbl">🎮 Star Catch</div><span class="lv-s" style="margin:0">Top Score: <b>${best}</b></span></div>
      <div class="lv-arena" id="arena"><div class="lv-arena-msg"><div class="lv-h">Tap the stars before they float away!</div><div class="lv-s">⭐ = 1 point · 🌟 = 3 points · 30 seconds</div><button type="button" class="lv-btn" data-act="levGame">▶ Play</button></div></div>
    </div></section>`;
  };
  H.act("levGame", () => {
    const arena = document.getElementById("arena"); if (!arena) return;
    let score = 0, left = 30, alive = true;
    arena.innerHTML = `<div class="lv-hud"><span>⭐ <b id="gs">0</b></span><span>⏱ <b id="gt">30</b></span></div>`;
    const sEl = arena.querySelector("#gs"), tEl = arena.querySelector("#gt");
    const spawn = () => {
      if (!alive || !document.body.contains(arena)) return;
      const gold = Math.random() < 0.15, b = document.createElement("button");
      b.type = "button"; b.className = "lv-target" + (gold ? " gold" : ""); b.textContent = gold ? "🌟" : "⭐"; b.setAttribute("aria-label", gold ? "Gold star" : "Star");
      b.style.left = 6 + Math.random() * 82 + "%"; b.style.setProperty("--dur", (gold ? 2.2 : 2.8) + Math.random() * 1.2 + "s");
      b.onpointerdown = (e) => { e.preventDefault(); if (b.classList.contains("hit")) return; b.classList.add("hit"); score += gold ? 3 : 1; sEl.textContent = score; b.textContent = gold ? "+3" : "+1"; setTimeout(() => b.remove(), 350); };
      b.addEventListener("animationend", () => b.remove());
      arena.appendChild(b);
    };
    const sp = setInterval(spawn, 550), tk = setInterval(() => {
      if (!document.body.contains(arena)) { alive = false; clearInterval(sp); clearInterval(tk); return; }
      left--; tEl.textContent = left;
      if (left <= 0) {
        alive = false; clearInterval(sp); clearInterval(tk);
        const best = starBest(), rec = score > best;
        if (rec) {
          Store.local("starCatchBest", score);
          Store.put("gamescore", { id: "starcatch_levi", who: KID, game: "starcatch", best: score, at: Date.now() });
        }
        arena.querySelectorAll(".lv-target").forEach((x) => x.remove());
        arena.insertAdjacentHTML("beforeend", `<div class="lv-arena-msg"><div class="lv-big">${rec ? "🏆" : "🎉"}</div><div class="lv-h">${score} points!${rec ? " New best!" : ""}</div><button type="button" class="lv-btn" data-act="levGame">▶ Play again</button></div>`);
        if (rec) ui.confetti && ui.confetti(60);
      }
    }, 1000);
    spawn();
  });

  /* A star belongs to the day the chore was FOR (its period), not the moment it was checked off,
     so ticking Monday's chore on Wednesday still counts for Monday. */
  const doneDay = (x) => { const m = String(x.period || "").match(/^x?(\d{4}-\d{2}-\d{2})$/); return m ? m[1] : U.iso(new Date(x.at)); };
  H.leviDoneDay = doneDay;
  /* ---------- My workouts: big tap-to-log buttons; saved in the family workout log (Fitness tab) ---------- */
  const MOVES = [["Run", "🏃"], ["Bike", "🚲"], ["Football", "🏈"], ["Trampoline", "🤸"], ["Swim", "🏊"], ["Dance", "💃"], ["Push-ups & sit-ups", "💪"], ["Walk", "🚶"], ["Soccer", "⚽"], ["Basketball", "🏀"], ["Jump rope", "🪢"], ["Something else", "⭐"]];
  const moveEmo = (n) => (MOVES.find((m) => m[0] === n) || [, "💪"])[1];
  const myWorkouts = (from, to) => Store.all("workout", (w) => w.who === KID && w.date >= from && w.date <= to).sort((a, b) => (b.at || 0) - (a.at || 0));
  const workoutCard = () => {
    const today = U.iso(U.today()), mon = U.iso(U.monday(U.today())), week = myWorkouts(mon, U.iso(U.addDays(U.monday(U.today()), 6)));
    const mins = week.reduce((a, w) => a + (+w.minutes || 0), 0), todays = week.filter((w) => w.date === today);
    return `<section class="lv-card lv-work"><div class="grow">
      <div class="lv-lt"><div class="lv-lbl">💪 My workouts</div><span class="lv-count">${week.length}</span><span class="lv-s" style="margin:0">this week · ${mins} min</span></div>
      <div class="lv-moves">${MOVES.map(([n, e]) => `<button type="button" class="lv-move" data-act="levWork" data-n="${U.esc(n)}"><span>${e}</span><small>${U.esc(n)}</small></button>`).join("")}</div>
      ${todays.length ? `<div class="lv-work-today">${todays.map((w) => `<button type="button" class="lv-wk" data-act="levWorkDel" data-id="${w.id}" aria-label="Remove ${U.esc(w.name)}">${moveEmo(w.name)} ${U.esc(w.name)} · ${w.minutes} min <span aria-hidden="true">×</span></button>`).join("")}</div>`
        : `<div class="lv-s">Tap what you did to log it!</div>`}
    </div></section>`;
  };
  H.act("levWork", (el) => {
    const name = el.dataset.n; let min = 0, feel = 0;
    const s = ui.sheet({
      title: `${moveEmo(name)} ${name}`, eyebrow: "Great job moving!",
      body: `<div class="lv-wsheet">
        ${name === "Something else" ? `<input class="input" id="wn" maxlength="30" placeholder="What did you do?" style="margin-bottom:14px">` : ""}
        <div class="lv-mq">How long?</div>
        <div class="lv-chips" id="wm">${[5, 10, 15, 20, 30, 45, 60].map((m) => `<button type="button" class="lv-chip" data-m="${m}">${m} min</button>`).join("")}</div>
        <div class="lv-mq" style="margin-top:18px">How did it feel?</div>
        <div class="lv-chips" id="wf">${[[1, "😮‍💨 Hard"], [3, "🙂 Good"], [5, "🤩 Awesome"]].map(([v, l]) => `<button type="button" class="lv-chip" data-f="${v}">${l}</button>`).join("")}</div>
      </div>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save disabled>Save 💪</button></div>`,
      onMount: (box) => {
        const save = box.querySelector("[data-save]");
        box.querySelectorAll("[data-m]").forEach((b) => (b.onclick = () => { box.querySelectorAll("[data-m]").forEach((x) => x.classList.remove("on")); b.classList.add("on"); min = +b.dataset.m; save.disabled = false; }));
        box.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { box.querySelectorAll("[data-f]").forEach((x) => x.classList.remove("on")); b.classList.add("on"); feel = +b.dataset.f; }));
        save.onclick = () => {
          if (!min || save.dataset.busy) return; save.dataset.busy = "1";
          const typed = name === "Something else" ? (box.querySelector("#wn").value || "").trim() : "";
          Store.put("workout", { who: KID, date: U.iso(U.today()), type: "other", name: typed || name, minutes: min, feel: feel || undefined, ex: [], at: Date.now(), source: "levi" });
          s.close(); fx(40, `${min} minutes of ${(typed || name).toLowerCase()}! 💪`);
        };
      },
    });
  });
  H.act("levWorkDel", (el) => {
    const w = Store.get(el.dataset.id); if (!w) return;
    Store.del(w.id); ui.toast("Removed", { undo: () => Store.put("workout", Object.assign({}, w, { deleted: false })) });
  });

  const starNav = { mode: "week", offset: 0 };
  const isDadDay = (d) => { const lv = L.levi && L.levi(d); return !!(lv && lv.start === "dad" && lv.end === "dad"); };
  const possibleOn = (d) => {
    if (isDadDay(d)) return 0;
    return L.choresFor(KID).filter((c) => c.freq === "daily" && L.isDueOn(c, d)).reduce((s, c) => s + (c.stars || 1), 0);
  };
  const starWeek = () => {
    const todayD = U.today(), today = U.iso(todayD);
    const starsOn = (first, last) => {
      const done = Store.all("done", (x) => x.by === KID && (x.stars || 0) > 0 && doneDay(x) >= first && doneDay(x) <= last);
      const bonus = Store.all("bonusstar", (x) => x.who === KID && (x.stars || 0) > 0 && (x.date || U.iso(new Date(x.at))) >= first && (x.date || U.iso(new Date(x.at))) <= last);
      const map = {};
      done.forEach((x) => { const k = doneDay(x); map[k] = (map[k] || 0) + (x.stars || 0); });
      bonus.forEach((x) => { const k = x.date || U.iso(new Date(x.at)); map[k] = (map[k] || 0) + (x.stars || 0); });
      return map;
    };
    let body = "", label = "", total = 0, possible = 0;
    if (starNav.mode === "year") {
      const yr = todayD.getFullYear() + starNav.offset;
      const first = `${yr}-01-01`, last = `${yr}-12-31`, map = starsOn(first, last);
      const months = Array.from({ length: 12 }, (_, m) => {
        const mStart = new Date(yr, m, 1), mEnd = new Date(yr, m + 1, 0);
        let mEarn = 0, mPoss = 0;
        for (let d = new Date(mStart); d <= mEnd; d = U.addDays(d, 1)) {
          const k = U.iso(d);
          mEarn += map[k] || 0;
          if (k <= today) mPoss += possibleOn(d);
        }
        return { m, name: U.monthName(mStart, "short"), earn: mEarn, poss: mPoss, fut: U.iso(mStart) > today };
      });
      total = months.reduce((a, x) => a + x.earn, 0);
      possible = months.reduce((a, x) => a + x.poss, 0);
      label = String(yr);
      body = `<div class="lv-ygrid">${months.map((x) => {
        const pct = x.poss ? Math.min(100, Math.round((x.earn / x.poss) * 100)) : 0;
        return `<button type="button" class="lv-ymon ${x.fut ? "future" : ""}" data-act="levStarJumpMonth" data-yr="${yr}" data-m="${x.m}" ${x.fut ? "disabled" : ""}>
          <div class="lv-ym-n">${U.esc(x.name)}</div>
          <div class="lv-ym-s">⭐ ${x.earn}${x.poss ? `/${x.poss}` : ""}</div>
          <div class="bar" style="height:6px;margin-top:4px"><i style="width:${pct}%;background:linear-gradient(90deg,#F2C14E,#E58E3A)"></i></div>
        </button>`;
      }).join("")}</div>`;
    } else if (starNav.mode === "month") {
      const mStart = new Date(todayD.getFullYear(), todayD.getMonth() + starNav.offset, 1);
      const mEnd = new Date(mStart.getFullYear(), mStart.getMonth() + 1, 0);
      const first = U.iso(mStart), last = U.iso(mEnd), map = starsOn(first, last);
      const days = Array.from({ length: mEnd.getDate() }, (_, i) => U.addDays(mStart, i));
      const pad = (mStart.getDay() + 6) % 7;
      total = Object.values(map).reduce((a, b) => a + b, 0);
      possible = days.reduce((a, d) => a + (U.iso(d) <= today ? possibleOn(d) : 0), 0);
      label = starNav.offset === 0 ? `This month · ${U.monthName(mStart)}` : U.fmtDate(mStart, { month: "long", year: "numeric" });
      body = `<div class="lv-mcal">
        <div class="lv-mhdr">${["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => `<span>${d}</span>`).join("")}</div>
        <div class="lv-mgrid">${Array.from({ length: pad }, () => `<span></span>`).join("")}${days.map((d) => {
          const k = U.iso(d), n = map[k] || 0, dad = isDadDay(d), poss = k <= today ? possibleOn(d) : 0;
          return `<button type="button" class="lv-mday ${n ? "has" : ""} ${dad ? "dad-day" : ""} ${k === today ? "today" : ""} ${k > today ? "future" : ""}" data-act="levStarDay" data-date="${k}" ${n ? "" : "disabled"} aria-label="${U.fmtDate(d, { month: "short", day: "numeric" })}: ${n} of ${poss} stars">
            <span class="lv-md">${d.getDate()}${dad ? " 🚙" : ""}</span>${n ? `<span class="lv-ms">⭐${n}${poss ? `/${poss}` : ""}</span>` : poss ? `<span class="lv-ms" style="opacity:.45">0/${poss}</span>` : ""}
          </button>`;
        }).join("")}</div>
      </div>`;
    } else {
      const mon = U.addDays(U.monday(todayD), starNav.offset * 7);
      const days = Array.from({ length: 7 }, (_, i) => U.addDays(mon, i));
      const first = U.iso(mon), last = U.iso(days[6]), map = starsOn(first, last);
      const perDay = days.map((d) => { const k = U.iso(d), poss = k <= today ? possibleOn(d) : 0; return { d, k, n: map[k] || 0, poss, dad: isDadDay(d) }; });
      total = perDay.reduce((a, x) => a + x.n, 0);
      possible = perDay.reduce((a, x) => a + x.poss, 0);
      const best = Math.max(1, ...perDay.map((x) => Math.max(x.n, x.poss)));
      label = starNav.offset === 0 ? "This week" : starNav.offset === -1 ? "Last week" : `${U.fmtDate(mon, { month: "short", day: "numeric" })} – ${U.fmtDate(days[6], { month: "short", day: "numeric" })}`;
      body = `<div class="lv-bars">${perDay.map((x) => `<button type="button" class="lv-bday-col ${x.dad ? "dad-day" : ""} ${x.k === today ? "today" : ""} ${x.k > today ? "future" : ""}" data-act="levStarDay" data-date="${x.k}" ${x.n ? "" : "disabled"} aria-label="${U.dayName(x.d, "long")}: ${x.n} of ${x.poss} stars">
        <span class="lv-bn">${x.dad && !x.n ? "🚙" : x.n ? `${x.n}${x.poss ? `/${x.poss}` : ""}` : x.poss ? `0/${x.poss}` : ""}</span><span class="lv-bbar"><i style="height:${Math.round((x.n / best) * 100)}%"></i></span><span class="lv-bd">${U.dayName(x.d).slice(0, 2)}</span></button>`).join("")}</div>`;
    }
    return `<section class="lv-card lv-sweek"><div class="grow">
      <div class="lv-lt" style="flex-wrap:wrap;gap:8px">
        <div class="lv-lbl">⭐ My stars · ${U.esc(label)}</div>
        <span class="lv-count">${total}${possible ? `/${possible}` : ""}</span>
        <div class="lv-snav">
          <button type="button" class="lv-sbtn ${starNav.mode === "week" ? "on" : ""}" data-act="levStarMode" data-m="week">Week</button>
          <button type="button" class="lv-sbtn ${starNav.mode === "month" ? "on" : ""}" data-act="levStarMode" data-m="month">Month</button>
          <button type="button" class="lv-sbtn ${starNav.mode === "year" ? "on" : ""}" data-act="levStarMode" data-m="year">Year</button>
          <button type="button" class="lv-sbtn" data-act="levStarStep" data-d="-1" aria-label="Previous">‹</button>
          ${starNav.offset < 0 ? `<button type="button" class="lv-sbtn" data-act="levStarStep" data-d="0">Now</button><button type="button" class="lv-sbtn" data-act="levStarStep" data-d="1" aria-label="Next">›</button>` : ""}
        </div>
      </div>
      ${body}
      <div class="lv-s">${total ? `You earned <b>${total}</b>${possible ? ` of <b>${possible}</b> possible` : ""} ${total === 1 ? "star" : "stars"}!${starNav.mode !== "year" ? " 🚙 = Dad’s week · Tap any day to see how." : " Tap a month to zoom in."}` : "No stars here yet — check off a chore to earn some!"}</div>
    </div></section>`;
  };
  H.act("levStarMode", (el) => { starNav.mode = el.dataset.m; starNav.offset = 0; H.render(); });
  H.act("levStarStep", (el) => { const d = +el.dataset.d; starNav.offset = d === 0 ? 0 : Math.min(0, starNav.offset + d); H.render(); });
  H.act("levStarJumpMonth", (el) => {
    const todayD = U.today(), targetYr = +el.dataset.yr, targetM = +el.dataset.m;
    starNav.mode = "month";
    starNav.offset = (targetYr - todayD.getFullYear()) * 12 + (targetM - todayD.getMonth());
    H.render();
  });
  H.act("levStarDay", (el) => {
    const k = el.dataset.date, d = U.parse(k);
    const done = Store.all("done", (x) => x.by === KID && (x.stars || 0) > 0 && doneDay(x) === k).map((x) => { const c = Store.get(x.chore) || {}; return { at: x.at, emo: c.emoji || "⭐", title: c.title || "Chore", stars: x.stars }; });
    const bonus = Store.all("bonusstar", (x) => x.who === KID && (x.stars || 0) > 0 && (x.date || U.iso(new Date(x.at))) === k).map((x) => { const by = H.member(x.by); return { at: x.at, emo: "💛", title: `Extra from ${(by && by.name) || "Mom & Dad"}${x.note ? `: “${x.note}”` : ""}`, stars: x.stars }; });
    const items = done.concat(bonus).sort((a, b) => a.at - b.at);
    ui.sheet({
      title: `${U.dayName(d, "long")}’s stars ⭐`, eyebrow: U.fmtDate(d, { month: "long", day: "numeric" }),
      body: `<div class="list">${items.map((x) => `<div class="item"><span style="font-size:28px">${x.emo}</span><div class="grow"><div class="title">${U.esc(x.title)}</div><div class="small muted">${new Date(x.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</div></div><b style="color:#B07A12">+${x.stars} ⭐</b></div>`).join("")}</div>`,
    });
  });

  /* ---------- Love Notes & Letters + Questions from Mom & Dad ---------- */
  const notesCard = () => {
    const cut = Date.now() - 10 * 864e5;
    const notes = Store.all("parentnote", (x) => x.who === KID && (x.pinned || !x.seenAt || x.at >= cut)).sort((a, b) => (!a.seenAt ? 1 : 0) - (!b.seenAt ? 1 : 0) || (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.at - a.at).slice(0, 4);
    const sent = Store.all("levinote", (x) => x.who === KID && x.at >= cut).sort((a, b) => b.at - a.at).slice(0, 3);
    const unread = notes.filter((n) => !n.seenAt).length;
    return `<section class="lv-card lv-letters"><div class="grow">
      <div class="lv-lt"><div class="lv-lbl">💌 Letters with Mom &amp; Dad</div>${unread ? `<span class="lv-new-pill">${unread} new!</span>` : ""}
        <button type="button" class="lv-btn" style="margin-left:auto;min-height:40px;font-size:15px;padding:0 14px" data-act="levWriteLetter">✉️ Write a letter</button></div>
      ${notes.length ? `<div class="lv-letter-list">${notes.map((n) => {
        const by = H.member(n.by);
        return `<button type="button" class="lv-letter ${n.seenAt ? "" : "unread"}" data-act="levOpenNote" data-id="${n.id}">
          <span class="lv-le">${n.emoji || "💌"}</span>
          <div class="grow"><div class="lv-lt-t">${U.esc(n.title || "A note for you")}</div><div class="lv-s" style="margin:2px 0 0">From ${U.esc((by && by.name) || "Mom & Dad")} · ${n.seenAt ? "Tap to read again" : "Tap to open! ✨"}</div></div>
          <span class="lv-lgo">${n.seenAt ? "💛" : "Open →"}</span>
        </button>`;
      }).join("")}</div>` : `<div class="lv-s" style="margin-top:6px">Write a letter to Mom, Dad, or both anytime! 💛</div>`}
      ${sent.length ? `<div class="lv-sent-list" style="margin-top:10px;display:flex;flex-direction:column;gap:6px">${sent.map((l) => {
        const toLabel = l.to === "ben" ? "Dad" : l.to === "brittney" ? "Mom" : "Mom & Dad";
        return `<div class="lv-sent-row"><span>${l.emoji || "✉️"}</span><span class="grow"><b>To ${toLabel}:</b> “${U.esc((l.body || "").slice(0, 70))}${(l.body || "").length > 70 ? "…" : ""}”</span><span class="small">${l.seenAt ? "Read ✓" : "Sent 💌"}</span></div>`;
      }).join("")}</div>` : ""}
    </div></section>`;
  };
  H.act("levWriteLetter", () => {
    let to = "both";
    const s = ui.sheet({
      title: "Write a letter ✉️", eyebrow: "To Mom, Dad, or both",
      body: `<form id="lwf">
        <div class="field"><label>Who is it for?</label>
          <div class="lv-chips" id="lwTo">
            <button type="button" class="lv-chip" data-to="brittney">👩 Mom</button>
            <button type="button" class="lv-chip" data-to="ben">👨 Dad</button>
            <button type="button" class="lv-chip on" data-to="both">💛 Both</button>
          </div>
        </div>
        <div class="field"><label>Pick a sticker</label>${ui.emojiPicker("emoji", "💛", ["💛", "🤗", "🌟", "🙏", "🎉", "😢", "🦁", "❤️"])}</div>
        <div class="field"><label>Your letter</label><textarea class="input lv-in" name="body" rows="4" required maxlength="400" placeholder="Type or tap the mic 🎤 to write to Mom or Dad…"></textarea></div>
      </form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Send letter 💌</button></div>`,
      onMount: (box) => {
        box.querySelectorAll("[data-to]").forEach((b) => (b.onclick = () => {
          to = b.dataset.to;
          box.querySelectorAll("[data-to]").forEach((x) => x.classList.remove("on"));
          b.classList.add("on");
        }));
        const f = box.querySelector("#lwf");
        box.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          Store.put("levinote", { who: KID, to, emoji: d.emoji || "💛", body: d.body.trim(), at: Date.now() });
          s.close();
          fx(50, `Letter sent to ${to === "ben" ? "Dad" : to === "brittney" ? "Mom" : "Mom & Dad"}! 💌`);
        };
      },
    });
  });
  H.act("levOpenNote", (el) => {
    const n = Store.get(el.dataset.id); if (!n) return;
    const by = H.member(n.by);
    ui.sheet({
      title: `${n.emoji || "💌"} ${n.title || "A note for you"}`,
      eyebrow: `From ${(by && by.name) || "Mom & Dad"}, with love`,
      body: `<div class="lv-letter-body">${U.esc(n.body || "").replace(/\n/g, "<br>")}</div>`,
      foot: `<div class="r"><button class="btn primary" data-hug-back>${n.seenAt ? "💛 Send another hug!" : "💛 I read it! Send a hug back"}</button></div>`,
      onMount: (box, s) => {
        box.querySelector("[data-hug-back]").onclick = () => {
          Store.patch(n.id, { seenAt: n.seenAt || Date.now(), hugBack: Date.now() });
          s.close();
          fx(55, `Hug sent to ${(by && by.name) || "Mom & Dad"}! 💛`);
        };
      },
    });
  });

  const questionsCard = () => {
    const today = U.iso(U.today());
    const qs = Store.all("parentq", (x) => x.who === KID && (!x.answer && !x.answerChip || U.iso(new Date(x.answeredAt || x.at)) === today)).sort((a, b) => (a.answer || a.answerChip ? 1 : 0) - (b.answer || b.answerChip ? 1 : 0) || b.at - a.at).slice(0, 3);
    if (!qs.length) return "";
    return `<section class="lv-card lv-qcard"><div class="grow">
      <div class="lv-lt"><div class="lv-lbl">💬 Questions from Mom &amp; Dad</div></div>
      ${qs.map((q) => {
        const by = H.member(q.by), answered = !!(q.answer || q.answerChip);
        return `<div class="lv-qitem">
          <div class="lv-qh">${U.esc((by && by.name) || "Mom & Dad")} asks: <b>${U.esc(q.question)}</b></div>
          ${answered ? `<div class="lv-qans">💛 You said: <b>${q.answerChip ? U.esc(q.answerChip) : ""}${q.answerChip && q.answer ? " — " : ""}${U.esc(q.answer || "")}</b></div>`
            : `${q.chips && q.chips.length ? `<div class="lv-chips" style="margin:8px 0">${q.chips.map((c) => `<button type="button" class="lv-chip" data-act="levAnsChip" data-id="${q.id}" data-c="${U.esc(c)}">${U.esc(c)}</button>`).join("")}</div>` : ""}
              <button type="button" class="lv-btn" style="margin-top:6px;min-height:44px;font-size:16px" data-act="levAnsWrite" data-id="${q.id}">💬 Answer in my own words</button>`}
        </div>`;
      }).join("")}
    </div></section>`;
  };
  H.act("levAnsChip", (el) => {
    const q = Store.get(el.dataset.id); if (!q) return;
    Store.patch(q.id, { answerChip: el.dataset.c, answeredAt: Date.now() });
    fx(35, "Sent to Mom & Dad! 💛");
  });
  H.act("levAnsWrite", (el) => {
    const q = Store.get(el.dataset.id); if (!q) return;
    const by = H.member(q.by);
    const s = ui.sheet({
      title: q.question, eyebrow: `${(by && by.name) || "Mom & Dad"} wants to know`,
      body: `<form id="aqf"><textarea class="input lv-in" name="answer" rows="3" required maxlength="240" placeholder="Type or tap the mic 🎤 to share…"></textarea></form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Send to Mom &amp; Dad 💛</button></div>`,
      onMount: (box) => {
        const f = box.querySelector("#aqf");
        box.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          Store.patch(q.id, { answer: f.answer.value.trim(), answeredAt: Date.now() });
          s.close(); fx(40, "Sent to Mom & Dad! 💛");
        };
      },
    });
  });

  /* ---------- Tin Can Phone Contacts (friends & family numbers for Levi) ----------
     Styled like his real Tin Can phone (mint green + blue). Collapsible (remembered per device),
     the list scrolls inside the card, and search + Family/Friends filter work instantly without
     redrawing the page (so the keyboard never closes while he types). */
  const phone = { group: "all", q: "" };
  const PHONE_EMO = ["👩", "👨", "👵", "👴", "👧", "👦", "🧒", "👶", "🐶", "☎️", "💛", "🌟"];
  const phoneContacts = () => Store.all("contact", (x) => !x.who || x.who === KID)
    .sort((a, b) => (a.group === b.group ? (a.name || "").localeCompare(b.name || "") : a.group === "friend" ? 1 : -1));
  const phoneOpen = () => Store.local("levPhoneOpen") !== false;
  const phoneKey = (c) => [c.name, c.note, c.phone, String(c.phone || "").replace(/\D/g, ""), c.group === "friend" ? "friend" : "family"].join(" ").toLowerCase();
  /* ---------- Phone time: 9:00 AM – 7:00 PM (grown-ups can change via settings.phoneHours {start, end} in hours) ----------
     Live strip (clock + countdown) updates in place every second; no re-render. */
  const phoneHours = () => { const h = Store.settings().phoneHours || {}; return { start: h.start ?? 9, end: h.end ?? 19 }; };
  const atHour = (d, h) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0); return x; };
  const tm = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const phoneStatus = (now = new Date()) => {
    const { start, end } = phoneHours(), s = atHour(now, start), e = atHour(now, end);
    if (now >= s && now < e) return { on: true, left: e - now, pct: ((e - now) / (e - s)) * 100, s, e };
    const next = now < s ? s : atHour(U.addDays(now, 1), start), prevEnd = now >= e ? e : atHour(U.addDays(now, -1), end);
    return { on: false, until: next - now, pct: ((now - prevEnd) / (next - prevEnd)) * 100, next, tomorrow: now >= e, s, e };
  };
  const fmtDur = (ms) => {
    const t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), sec = t % 60;
    if (h) return `${h} hr${m ? ` ${m} min` : ""}`;
    if (m >= 10) return `${m} min`;
    if (m) return sec ? `${m} min ${sec} sec` : `${m} min`;
    return `${sec} sec`;
  };
  const phoneTimeView = () => {
    const now = new Date(), st = phoneStatus(now), soon = st.on && st.left <= 15 * 60e3;
    const [clock, ampm] = tm(now).split(" ");
    return {
      cls: st.on ? (soon ? "soon" : "on") : "off", clock, ampm: ampm || "",
      emoji: st.on ? (soon ? "⏰" : "📞") : "😴",
      head: st.on ? (soon ? "Almost time to say goodbye!" : "It’s phone time!") : "Phone is sleeping",
      sub: st.on ? `${fmtDur(st.left)} left to talk` : `You can call ${st.tomorrow ? "tomorrow " : ""}at ${tm(st.next)} · in ${fmtDur(st.until)}`,
      pct: Math.max(0, Math.min(100, st.pct)), hours: `${tm(st.s)} – ${tm(st.e)}`, st,
    };
  };
  const timeStrip = () => {
    const v = phoneTimeView();
    return `<div class="lv-ph-time ${v.cls}" role="status" aria-live="off">
      <div class="lv-pt-clock"><small>Right now</small><b><span data-pt="clock">${v.clock}</span><i data-pt="ampm">${v.ampm}</i></b></div>
      <div class="lv-pt-main">
        <div class="lv-pt-head"><span data-pt="emoji">${v.emoji}</span> <b data-pt="head">${v.head}</b></div>
        <div class="lv-pt-bar" aria-hidden="true"><i data-pt="bar" style="width:${v.pct}%"></i></div>
        <div class="lv-pt-sub" data-pt="sub">${v.sub}</div>
      </div>
      <div class="lv-pt-hours"><small>Phone time</small><b>${v.hours}</b></div>
    </div>`;
  };
  setInterval(() => {
    const box = document.querySelector(".lv-ph-time"); if (!box) return;
    const v = phoneTimeView(), set = (k, val) => { const el = box.querySelector(`[data-pt="${k}"]`); if (el && el.textContent !== val) el.textContent = val; };
    if (!box.classList.contains(v.cls)) { box.classList.remove("on", "soon", "off"); box.classList.add(v.cls); }
    set("clock", v.clock); set("ampm", v.ampm); set("emoji", v.emoji); set("head", v.head); set("sub", v.sub);
    const bar = box.querySelector('[data-pt="bar"]'), w = v.pct.toFixed(2) + "%"; if (bar && bar.style.width !== w) bar.style.width = w;
  }, 1000);

  /* Show/hide tiles in place: no re-render, so the search box keeps focus */
  const applyPhoneFilter = (root = document) => {
    const card = root.querySelector(".lv-phone"); if (!card) return;
    const q = phone.q.trim().toLowerCase(), digits = q.replace(/\D/g, "");
    let n = 0;
    card.querySelectorAll(".lv-contact").forEach((el) => {
      const k = el.dataset.k || "", g = el.dataset.g;
      const hit = (phone.group === "all" || g === phone.group) && (!q || k.includes(q) || (digits.length >= 2 && k.includes(digits)));
      el.hidden = !hit; if (hit) n++;
    });
    card.querySelectorAll("[data-act='levPhoneFilter']").forEach((b) => { const on = b.dataset.g === phone.group; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    const none = card.querySelector(".lv-ph-none"); if (none) none.hidden = n > 0;
    const clr = card.querySelector(".lv-ph-clear"); if (clr) clr.hidden = !phone.q;
    const cnt = card.querySelector(".lv-ph-shown"); const txt = q || phone.group !== "all" ? `${n} found` : ""; if (cnt && cnt.textContent !== txt) cnt.textContent = txt;
  };
  const phoneCard = () => {
    const all = phoneContacts(), open = phoneOpen();
    const peek = all.slice(0, 5).map((c) => `<span>${c.emoji || "☎️"}</span>`).join("");
    const head = `<button type="button" class="lv-ph-head" data-act="levPhoneToggle" aria-expanded="${open}" aria-controls="lvPhBody">
        <span class="lv-ph-can" aria-hidden="true">☎️</span>
        <span class="lv-ph-title"><b>My Tin Can Phone</b><small>${all.length ? `${all.length} ${all.length === 1 ? "number" : "numbers"}${open ? "" : " · Tap to open"}` : "Add your first number!"}</small></span>
        ${!open && peek ? `<span class="lv-ph-peek" aria-hidden="true">${peek}</span>` : ""}
        <span class="lv-ph-chev ${open ? "open" : ""}" aria-hidden="true">⌄</span>
      </button>`;
    if (!open) return `<section class="lv-card lv-phone closed"><div class="grow">${head}${timeStrip()}</div></section>`;
    return `<section class="lv-card lv-phone"><div class="grow">
      ${head}
      ${timeStrip()}
      <div id="lvPhBody">
        <div class="lv-ph-tools">
          ${all.length ? `<label class="lv-ph-search"><span aria-hidden="true">🔍</span>
            <input type="search" id="lvPhQ" value="${U.esc(phone.q)}" placeholder="Who do you want to call?" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Search names or numbers">
            <button type="button" class="lv-ph-clear" data-act="levPhoneClear" aria-label="Clear search" ${phone.q ? "" : "hidden"}>✕</button></label>
          <div class="lv-ph-pills" role="group" aria-label="Show">
            <button type="button" class="lv-ph-pill" data-act="levPhoneFilter" data-g="all">All</button>
            <button type="button" class="lv-ph-pill" data-act="levPhoneFilter" data-g="family">💛 Family</button>
            <button type="button" class="lv-ph-pill" data-act="levPhoneFilter" data-g="friend">🤝 Friends</button>
          </div>` : ""}
          <button type="button" class="lv-ph-add" data-act="levPhoneAdd">＋ Add number</button>
        </div>
        ${all.length ? `<div class="lv-ph-shown" aria-live="polite"></div>
        <div class="lv-phone-grid">${all.map((c) => {
          const grp = c.group === "friend" ? "friend" : "family";
          return `<button type="button" class="lv-contact" data-act="levPhoneOpen" data-id="${c.id}" data-g="${grp}" data-k="${U.esc(phoneKey(c))}">
            <span class="lv-c-emo">${c.emoji || "☎️"}</span>
            <span class="lv-c-info">
              <span class="lv-c-name">${U.esc(c.name)}</span>
              <span class="lv-c-sub"><span class="lv-c-tag is-${grp}">${grp === "friend" ? "Friend" : "Family"}</span>${c.note ? `<span class="lv-c-note">${U.esc(c.note)}</span>` : ""}</span>
              <span class="lv-c-num num">${U.esc(c.phone)}</span>
            </span>
          </button>`;
        }).join("")}
          <div class="lv-ph-none" hidden><span>🙈</span><b>Nobody found!</b><small>Try fewer letters, or tap ✕ to see everyone.</small></div>
        </div>`
        : `<div class="lv-s" style="margin-top:12px">Tap <b>＋ Add number</b> to save Mom, Dad, and your favorite people. ☎️</div>`}
      </div>
    </div></section>`;
  };
  H.act("levPhoneToggle", () => { Store.local("levPhoneOpen", !phoneOpen()); H.render(); });
  H.act("levPhoneFilter", (el) => { phone.group = el.dataset.g; applyPhoneFilter(); });
  H.act("levPhoneClear", () => { phone.q = ""; const i = document.getElementById("lvPhQ"); if (i) { i.value = ""; i.focus(); } applyPhoneFilter(); });
  document.addEventListener("input", (e) => { if (e.target.id !== "lvPhQ") return; phone.q = e.target.value; applyPhoneFilter(); });
  /* After any redraw of Levi's tab, re-apply the current search/filter to the fresh tiles */
  new MutationObserver(() => { const c = document.querySelector(".lv-phone"); if (c && !c.dataset.f) { c.dataset.f = "1"; applyPhoneFilter(); } }).observe(document.body, { childList: true, subtree: true });
  const openPhoneForm = (existing) => {
    let grp = (existing && existing.group) || "family";
    const s = ui.sheet({
      title: existing ? "Edit contact ☎️" : "Add a Tin Can number ☎️",
      eyebrow: "Friends & family Levi can call",
      body: `<form id="lpf">
        <div class="field"><label>Name</label><input class="input lv-in" name="name" required maxlength="40" value="${existing ? U.esc(existing.name) : ""}" placeholder="Mom, Grandma, Leo…" autocomplete="off"></div>
        <div class="field"><label>Phone / Tin Can Number</label><input class="input lv-in" name="phone" type="tel" inputmode="tel" required maxlength="30" value="${existing ? U.esc(existing.phone) : ""}" placeholder="480-555-0123 or 101" autocomplete="off"></div>
        <div class="field"><label>Who are they?</label>
          <div class="lv-chips" id="lpGrp">
            <button type="button" class="lv-chip ${grp === "family" ? "on" : ""}" data-grp="family">💛 Family</button>
            <button type="button" class="lv-chip ${grp === "friend" ? "on" : ""}" data-grp="friend">🤝 Friend</button>
          </div>
        </div>
        <div class="field"><label>Short note (optional)</label><input class="input lv-in" name="note" maxlength="40" value="${existing && existing.note ? U.esc(existing.note) : ""}" placeholder="Dad’s mom, soccer buddy…" autocomplete="off"></div>
        <div class="field"><label>Picture</label>${ui.emojiPicker("emoji", (existing && existing.emoji) || "☎️", PHONE_EMO)}</div>
      </form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${existing ? "Save changes" : "Save number ☎️"}</button></div>`,
      onMount: (box) => {
        box.querySelectorAll("[data-grp]").forEach((b) => (b.onclick = () => {
          grp = b.dataset.grp;
          box.querySelectorAll("[data-grp]").forEach((x) => x.classList.remove("on"));
          b.classList.add("on");
        }));
        const f = box.querySelector("#lpf"), save = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f), rec = { name: d.name.trim(), phone: d.phone.trim(), group: grp, note: (d.note || "").trim(), emoji: d.emoji || "☎️" };
          if (existing) Store.patch(existing.id, rec);
          else Store.put("contact", Object.assign({ who: KID, at: Date.now() }, rec));
          s.close();
          fx(35, existing ? "Updated! ☎️" : `Added ${rec.name} to Levi’s phone book! ☎️`);
        };
        box.querySelector("[data-save]").onclick = save;
        f.addEventListener("submit", (e) => { e.preventDefault(); save(); });
      },
    });
  };
  H.act("levPhoneAdd", () => openPhoneForm(null));
  H.act("levPhoneOpen", (el) => {
    const c = Store.get(el.dataset.id); if (!c) return;
    const grp = c.group === "friend" ? "Friend" : "Family";
    const s = ui.sheet({
      title: `${c.emoji || "☎️"} ${c.name}`,
      eyebrow: c.note ? `${grp} · ${c.note}` : grp,
      body: `<div class="lv-dial-box">
        <div class="lv-dial-emo">${c.emoji || "☎️"}</div>
        <div class="lv-dial-num num">${U.esc(c.phone)}</div>
        ${(() => { const st = phoneStatus(); return st.on
          ? `<div class="lv-s">Press these numbers on your Tin Can Phone! ☎️</div><div class="lv-dial-when on">📞 Phone time · ${fmtDur(st.left)} left</div>`
          : `<div class="lv-dial-when off">😴 The phone is sleeping. You can call ${st.tomorrow ? "tomorrow " : ""}at ${tm(st.next)}.</div>`; })()}
      </div>`,
      foot: `<div class="r" style="justify-content:space-between;width:100%">
        <div style="display:flex;gap:8px"><button class="btn" data-edit>✏️ Edit</button><button class="btn" data-del>🗑️ Remove</button></div>
        <button class="btn primary" data-close>Done</button>
      </div>`,
      onMount: (box) => {
        box.querySelector("[data-edit]").onclick = () => { s.close(); openPhoneForm(c); };
        box.querySelector("[data-del]").onclick = async () => {
          if (!(await ui.confirm(`Remove ${c.name} from Levi’s Tin Can Phone?`, { ok: "Remove", danger: true }))) return;
          s.close();
          ui.softDelete ? ui.softDelete(c.id, `Removed ${c.name}`) : Store.del(c.id);
        };
      },
    });
  });

  /* ---------- Levi's Goals (check off daily devotionals, streaks, create own + age-7 suggestions) ---------- */
  const GOAL_SUGGESTIONS = [
    { title: "Daily devotional", emoji: "🙏", type: "habit", perWeek: 7, cat: "faith" },
    { title: "Read 15 minutes", emoji: "📚", type: "habit", perWeek: 7, cat: "learning" },
    { title: "Play outside or sports", emoji: "⚽", type: "habit", perWeek: 5, cat: "health" },
    { title: "Do 1 kind thing", emoji: "💛", type: "habit", perWeek: 7, cat: "faith" },
    { title: "Practice music", emoji: "🎵", type: "habit", perWeek: 5, cat: "learning" },
    { title: "Read 10 books", emoji: "📖", type: "number", start: 0, target: 10, unit: "books", cat: "learning" },
  ];
  const STREAK_MILES = [3, 7, 14, 30];
  const isMultiGoal = (g) => { const w = g.who || []; return w.includes("family") || w.length > 1; };
  const goalChecksFor = (g) => {
    if (!isMultiGoal(g)) return g.checks || [];
    return (g.checksBy && g.checksBy[KID]) || [];
  };
  const goalStreak = (g) => {
    let d = U.today(), n = 0;
    const c = new Set(goalChecksFor(g));
    if (!c.has(U.iso(d))) d = U.addDays(d, -1);
    while (c.has(U.iso(d))) { n++; d = U.addDays(d, -1); }
    return n;
  };
  const goalsCard = () => {
    const today = U.iso(U.today());
    const goals = Store.all("goal", (g) => !g.done && ((g.who || []).includes(KID) || ((g.who || []).includes("family") && g.type === "habit")));
    return `<section class="lv-card lv-goals"><div class="grow">
      <div class="lv-lt"><div class="lv-lbl">🎯 My Goals</div><span class="lv-count">${goals.length}</span>
        <button type="button" class="lv-btn" style="margin-left:auto;min-height:40px;font-size:15px;padding:0 14px" data-act="levGoalAdd">+ New goal</button></div>
      ${goals.length ? `<div class="lv-goal-list">${goals.map((g) => {
        if (g.type === "habit") {
          const checks = goalChecksFor(g), doneToday = checks.includes(today), streak = goalStreak(g);
          const nextMile = STREAK_MILES.find((m) => m > streak);
          const mon = U.monday(U.today());
          const wkDays = Array.from({ length: 7 }, (_, i) => { const dt = U.addDays(mon, i), k = U.iso(dt); return { k, lbl: U.dayName(dt).slice(0, 2), on: checks.includes(k), isToday: k === today, future: k > today }; });
          return `<div class="lv-goal-item">
            <div class="lv-gi-top">
              <span class="lv-gi-e">${g.emoji || "🎯"}</span>
              <div class="grow"><div class="lv-gi-t">${U.esc(g.title)}</div>
                <div class="lv-gi-sub">${streak ? `🔥 <b>${streak}-day streak!</b>` : "Start your streak today!"}${nextMile ? ` · ${nextMile - streak}d to ${nextMile}-day badge` : " · 🏆 30-day champ!"}</div>
              </div>
              <button type="button" class="lv-gcheck ${doneToday ? "done" : ""}" data-act="levGoalCheck" data-id="${g.id}">${doneToday ? "✓ Done!" : "Check off"}</button>
            </div>
            <div class="lv-gweek" aria-label="This week">${wkDays.map((d) => `<span class="lv-gw-d ${d.on ? "on" : ""} ${d.isToday ? "today" : ""} ${d.future ? "future" : ""}"><b>${d.lbl}</b><i>${d.on ? "✓" : "·"}</i></span>`).join("")}</div>
            <div class="lv-streaks">${STREAK_MILES.map((m) => `<span class="lv-st-pill ${streak >= m ? "on" : ""}">${streak >= m ? "🔥" : "🔒"} ${m}d</span>`).join("")}</div>
          </div>`;
        }
        if (g.type === "number") {
          const log = g.log || [], cur = log.length ? +log[log.length - 1].v : (+g.start || 0), tgt = +g.target || 1;
          const pct = U.clamp(Math.round(((cur - (+g.start || 0)) / Math.max(1, tgt - (+g.start || 0))) * 100), 0, 100);
          return `<div class="lv-goal-item">
            <div class="lv-gi-top">
              <span class="lv-gi-e">${g.emoji || "🎯"}</span>
              <div class="grow"><div class="lv-gi-t">${U.esc(g.title)}</div>
                <div class="lv-gi-sub">${cur} of ${tgt}${g.unit ? " " + U.esc(g.unit) : ""} (${pct}%)</div>
                <div class="bar" style="height:8px;margin-top:6px"><i style="width:${pct}%;background:linear-gradient(90deg,#4F8A5B,#7BB686)"></i></div>
              </div>
              <button type="button" class="lv-gcheck" data-act="levGoalPlus" data-id="${g.id}">+1</button>
            </div>
          </div>`;
        }
        const items = g.items || [], doneN = items.filter((x) => x.done).length;
        return `<div class="lv-goal-item">
          <div class="lv-gi-top"><span class="lv-gi-e">${g.emoji || "🎯"}</span><div class="grow"><div class="lv-gi-t">${U.esc(g.title)}</div><div class="lv-gi-sub">${doneN} of ${items.length} steps</div></div></div>
          ${items.length ? `<div class="lv-chips" style="margin-top:8px">${items.map((x, idx) => `<button type="button" class="lv-chip ${x.done ? "on" : ""}" data-act="levGoalStep" data-id="${g.id}" data-i="${idx}">${x.done ? "✓ " : ""}${U.esc(x.text || x.title || "Step")}</button>`).join("")}</div>` : ""}
        </div>`;
      }).join("")}</div>`
        : `<div class="lv-s" style="margin-top:8px">Tap <b>+ New goal</b> to pick a fun goal like daily devotionals or reading! 🎯</div>`}
    </div></section>`;
  };

  H.act("levGoalCheck", (el) => {
    const g = Store.get(el.dataset.id); if (!g) return;
    const today = U.iso(U.today()), multi = isMultiGoal(g);
    const list = goalChecksFor(g).slice();
    const idx = list.indexOf(today);
    if (idx >= 0) list.splice(idx, 1); else list.push(today);
    if (multi) {
      const cb = Object.assign({}, g.checksBy || {}, { [KID]: list });
      Store.patch(g.id, { checksBy: cb });
    } else {
      Store.patch(g.id, { checks: list });
    }
    if (idx < 0) {
      const updated = Store.get(g.id), streak = goalStreak(updated);
      if (STREAK_MILES.includes(streak)) {
        ui.confetti && ui.confetti(65);
        ui.celebrate(`${streak}-Day Streak! 🔥`, g.emoji || "🎯", `Way to stick with “${g.title}”, Levi!`);
      } else {
        fx(35, streak > 1 ? `🔥 ${streak}-day streak on ${g.title}!` : `Awesome! Checked off ${g.title}! 🌟`);
      }
    }
  });
  H.act("levGoalPlus", (el) => {
    const g = Store.get(el.dataset.id); if (!g) return;
    const log = (g.log || []).slice(), cur = log.length ? +log[log.length - 1].v : (+g.start || 0), next = cur + 1;
    log.push({ d: U.iso(U.today()), v: next });
    const done = next >= (+g.target || 1);
    Store.patch(g.id, { log, done, doneAt: done ? U.iso(U.today()) : undefined });
    if (done) { ui.confetti && ui.confetti(65); ui.celebrate(`Goal Complete! 🎉`, g.emoji || "🏆", `You finished “${g.title}”!`); }
    else fx(30, `${next} of ${g.target}! Keep going! 🌟`);
  });
  H.act("levGoalStep", (el) => {
    const g = Store.get(el.dataset.id); if (!g) return;
    const items = (g.items || []).map((x, i) => i === +el.dataset.i ? Object.assign({}, x, { done: !x.done }) : x);
    const done = items.length && items.every((x) => x.done);
    Store.patch(g.id, { items, done, doneAt: done ? U.iso(U.today()) : undefined });
    if (done) { ui.confetti && ui.confetti(60); ui.celebrate(`Goal Complete! 🎉`, g.emoji || "🏆", `You finished “${g.title}”!`); }
    else fx(20);
  });
  H.act("levGoalAdd", () => {
    const s = ui.sheet({
      title: "Add a Goal 🎯", eyebrow: "Pick a suggestion or make your own",
      body: `<div style="margin-bottom:14px"><div class="small muted" style="font-weight:700;margin-bottom:8px">Great goals for age 7 (tap to add):</div>
        <div class="lv-chips">${GOAL_SUGGESTIONS.map((sg, i) => `<button type="button" class="lv-chip" data-pick-goal="${i}">${sg.emoji} ${U.esc(sg.title)}</button>`).join("")}</div></div>
        <form id="lgf" style="border-top:1px solid var(--line);padding-top:12px">
          <div class="field"><label>Or write your own goal</label><input class="input lv-in" name="title" required maxlength="60" placeholder="Learn 5 new Bible verses…"></div>
          <div class="row2">
            <div class="field"><label>Type</label><select class="input" name="type"><option value="habit">Every day (streak)</option><option value="number">Count up (target number)</option></select></div>
            <div class="field"><label>Target (for Count up)</label><input class="input" type="number" name="target" min="1" value="10"></div>
          </div>
          <div class="field"><label>Icon</label>${ui.emojiPicker("emoji", "🎯", ["🎯", "🙏", "📖", "📚", "⚽", "🎵", "💛", "🧱", "🏃", "🌟"])}</div>
        </form>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Create Goal 🎯</button></div>`,
      onMount: (box) => {
        box.querySelectorAll("[data-pick-goal]").forEach((b) => (b.onclick = () => {
          const sg = GOAL_SUGGESTIONS[+b.dataset.pickGoal];
          Store.put("goal", Object.assign({ who: [KID], created: U.iso(U.today()), checks: [], log: [] }, sg));
          s.close(); fx(40, `Added goal: ${sg.emoji} ${sg.title}! 🎯`);
        }));
        const f = box.querySelector("#lgf");
        box.querySelector("[data-save]").onclick = () => {
          if (!f.reportValidity()) return;
          const d = ui.formData(f);
          Store.put("goal", { who: [KID], title: d.title.trim(), emoji: d.emoji || "🎯", type: d.type, perWeek: 7, start: 0, target: Math.max(1, +d.target || 10), unit: "", cat: "learning", created: U.iso(U.today()), checks: [], log: [] });
          s.close(); fx(40, `Added goal: ${d.title.trim()}! 🎯`);
        };
      },
    });
  });

  /* ---------- Would You Rather (fun daily game) + Page Customizer ---------- */
  const WYR = [
    ["Have a pet dinosaur 🦕", "Fly a rocket ship 🚀"],
    ["Eat only pizza for a week 🍕", "Eat only ice cream for a week 🍦"],
    ["Be able to breathe underwater 🐠", "Be able to fly like an eagle 🦅"],
    ["Live in a giant treehouse 🌳", "Live in a snow castle 🏰"],
    ["Have super speed ⚡", "Be able to turn invisible 👻"],
    ["Play in the NFL 🏈", "Be an astronaut 🧑‍🚀"],
    ["Talk to dogs 🐶", "Talk to dolphins 🐬"],
  ];
  const wyrCard = () => {
    const [a, b] = WYR[dayIdx(WYR.length)];
    const picked = Store.local("levWyr_" + U.iso(U.today()));
    return `<section class="lv-card lv-wyr"><div class="grow">
      <div class="lv-lbl">🤔 Would you rather…</div>
      <div class="lv-wyr-row">
        <button type="button" class="lv-wyr-b ${picked === "a" ? "on" : ""}" data-act="levWyr" data-c="a">${a}</button>
        <span class="lv-wyr-or">OR</span>
        <button type="button" class="lv-wyr-b ${picked === "b" ? "on" : ""}" data-act="levWyr" data-c="b">${b}</button>
      </div>
    </div></section>`;
  };
  H.act("levWyr", (el) => { Store.local("levWyr_" + U.iso(U.today()), el.dataset.c); fx(25, "Haha, great pick! 😄"); H.render(); });

  const THEMES = [
    ["sky", "🌤️", "Sky & Snow", "linear-gradient(135deg,#BFE3F7,#FFF4D6)"],
    ["space", "🚀", "Outer Space", "linear-gradient(135deg,#161B3A,#3A2B7A)"],
    ["dino", "🦕", "Dino Jungle", "linear-gradient(135deg,#8ED89E,#E9F3BA)"],
    ["sports", "🏈", "Game Day", "linear-gradient(135deg,#85CA7E,#FFE99C)"],
    ["sunset", "🌅", "Sunset Beach", "linear-gradient(135deg,#FFA98F,#FFE7AE)"],
    ["arcade", "⚡", "Neon Arcade", "linear-gradient(135deg,#7CE8E0,#D6B4FC)"],
  ];
  const STICKERS = ["", "🦖", "🚀", "🏈", "🦁", "⚡", "🎮", "❄️", "🌟", "🎸", "🏀"];
  const AVATARS = ["🧒", "👦", "😎", "🤠", "🦁", "🦖", "🚀", "🏈", "🎮", "⚡", "🌟", "🐻", "🐶", "🦊"];
  H.act("levStyle", () => {
    const cfg = Store.settings(), curT = cfg.leviTheme || "sky", curS = cfg.leviSticker || "";
    const kid = H.member(KID), curA = (kid && kid.emoji) || "🧒";
    const applyLive = (theme, sticker, av) => {
      const page = document.querySelector(".levi-tab");
      if (page) {
        THEMES.forEach(([k]) => page.classList.remove("lv-t-" + k));
        page.classList.add("lv-t-" + (theme || "sky"));
      }
      const hi = document.querySelector(".lv-hello .lv-hi");
      if (hi) {
        const sp = hi.querySelector("span");
        if (sp) sp.outerHTML = sticker ? `<span>${sticker}</span>` : `<span class="lv-wave" aria-hidden="true">👋</span>`;
      }
      if (av) {
        document.querySelectorAll(".lv-av-btn .av, .nav-kid .av").forEach((el) => { if (!el.querySelector("img")) el.textContent = av; });
      }
    };
    const s = ui.sheet({
      title: "Customize My Page 🎨", eyebrow: "Tap any wallpaper, avatar, or sticker to preview it live!",
      body: `<div class="field"><label>My Avatar</label>
        <div class="lv-chips">${AVATARS.map((a) => `<button type="button" class="lv-chip ${curA === a ? "on" : ""}" data-av="${a}">${a}</button>`).join("")}</div></div>
        <div class="field"><label>Wallpaper</label>
        <div class="lv-theme-grid">${THEMES.map(([k, e, l, grad]) => `<button type="button" class="lv-theme-b ${curT === k ? "on" : ""}" data-t="${k}" style="--tg:${grad}"><i class="lv-tswatch"></i><span>${e}</span><b>${l}</b></button>`).join("")}</div></div>
        <div class="field"><label>My Sticker</label>
        <div class="lv-chips">${STICKERS.map((st) => `<button type="button" class="lv-chip ${curS === st ? "on" : ""}" data-st="${st}">${st || "None"}</button>`).join("")}</div></div>`,
      foot: `<div class="r"><button class="btn primary" data-done-style>Done ✨</button></div>`,
      onMount: (box) => {
        let selT = curT, selS = curS, selA = curA;
        box.querySelectorAll("[data-av]").forEach((b) => (b.onclick = () => {
          selA = b.dataset.av;
          Store.patch(KID, { emoji: selA });
          box.querySelectorAll("[data-av]").forEach((x) => x.classList.remove("on")); b.classList.add("on");
          applyLive(selT, selS, selA);
          fx(20);
        }));
        box.querySelectorAll("[data-t]").forEach((b) => (b.onclick = () => {
          selT = b.dataset.t;
          Store.put("settings", Object.assign({}, Store.settings(), { leviTheme: selT }));
          box.querySelectorAll("[data-t]").forEach((x) => x.classList.remove("on")); b.classList.add("on");
          applyLive(selT, selS, selA);
          fx(20);
        }));
        box.querySelectorAll("[data-st]").forEach((b) => (b.onclick = () => {
          selS = b.dataset.st;
          Store.put("settings", Object.assign({}, Store.settings(), { leviSticker: selS }));
          box.querySelectorAll("[data-st]").forEach((x) => x.classList.remove("on")); b.classList.add("on");
          applyLive(selT, selS, selA);
        }));
        box.querySelector("[data-done-style]").onclick = () => { s.close(); H.render(); };
      },
    });
  });

  H.view("levi", () => {
    const m = H.member(KID); if (!m) return `<div class="empty">Levi isn’t set up on this device yet.</div>`;
    const cfg = Store.settings(), theme = cfg.leviTheme || "sky", sticker = cfg.leviSticker || "";
    const snow = (theme === "sky" && U.today().getMonth() === 11) ? `<div class="lv-snowfall" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--x:${(i * 6.3 + 2) % 100}%;--d:${7 + (i % 5) * 1.6}s;--w:${-(i % 7) * 1.3}s;--s:${12 + (i % 4) * 5}px">${i % 4 ? "❄" : "✦"}</i>`).join("")}</div>` : "";
    const bank = L.stars(KID), stars = bank.balance;
    const hr = new Date().getHours(), hello = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
    const cls = enter ? "enter" : ""; enter = false;
    return `<div class="levi-tab lv-t-${U.esc(theme)} ${cls}">
      ${snow}
      <div class="lv-hello"><button type="button" class="lv-av-btn" data-act="levStyle" aria-label="Change my avatar and style">${ui.avatar(m, 72)}</button><div><div class="lv-hi">${hello}, ${U.esc(m.name)}! ${sticker ? `<span>${sticker}</span>` : `<span class="lv-wave" aria-hidden="true">👋</span>`}</div><div class="lv-s">${U.fmtDate(U.today(), { weekday: "long", month: "long", day: "numeric" })}</div></div>
        <div style="margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <button type="button" class="lv-style-btn" data-act="levStyle" aria-label="Customize my page">🎨 Style</button>
          <button type="button" class="lv-stars" data-act="levParty" aria-label="${stars} stars to spend. ${bank.earned} earned all-time.">
            <span class="lv-st-main">⭐ <b class="num">${stars}</b></span>
            <span class="lv-st-sub">to spend · <span class="num">${bank.earned}</span> earned</span></button>
        </div></div>
      ${xmas()}
      ${notesCard()}
      ${questionsCard()}
      ${moodCard()}
      ${phoneCard()}
      <div class="lv-grid">${myWeek()}${birthday()}${encourage()}${funRow()}${wordCard()}${wyrCard()}</div>
      ${H.kidBoard ? H.kidBoard(KID) : ""}
      ${starWeek()}
      <div class="lv-row" style="grid-template-columns:repeat(2,minmax(0,1fr))">${tonight()}${lunch()}</div>
      ${rateCards()}
      ${goalsCard()}
      ${workoutCard()}
      ${gameCard()}
      <div class="lv-top">${listCard("xmas")}${listCard("wish")}</div>
    </div>`;
  });

  H.act("levRate", (el) => {
    const { k, date } = el.dataset, n = +el.dataset.n;
    edit[k] = true; saveScore(k, date, n);
  });
  H.act("levRateDone", (el) => {
    const k = el.dataset.k; edit[k] = false;
    const iso = (k === "dinner" ? lastDinner() : lastLunch() || {}).iso, v = iso ? curScore(k, iso) : 0;
    fx(v >= 4 ? 40 : 0, v >= 4 ? "Yum! Thanks, Levi! 😋" : v && v <= 2 ? "Got it. We’ll remember! 👍" : "Thanks for telling us!");
    H.render();
  });
  H.act("levRateEdit", (el) => { edit[el.dataset.k] = true; H.render(); });
  H.act("levNudge", (el) => {
    const { k, date } = el.dataset, old = curScore(k, date); if (!old) return;
    saveScore(k, date, Math.max(0.1, old + 0.1 * +el.dataset.d));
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
  const EMO_GUESS = [[/trampoline/i, "🤸"], [/watch/i, "⌚"], [/bb|gun|nerf/i, "🎯"], [/bike|scooter/i, "🚲"], [/dog|puppy/i, "🐶"], [/cat|kitten/i, "🐱"],
    [/switch|nintendo|xbox|playstation|game|tetris|smash|mario|zelda/i, "🎮"], [/madden|football|nfl|jersey|gloves/i, "🏈"], [/cd|music|speaker|headphone/i, "💿"], [/telescope|space/i, "🔭"],
    [/shades|sunglasses|glasses/i, "🕶️"], [/drone/i, "🚁"], [/lamp|flashlight|light/i, "🔦"], [/goggles|night vision/i, "🥽"], [/knife|leatherman|multi.?tool/i, "🔪"], [/axe|hatchet/i, "🪓"],
    [/lego/i, "🧱"], [/book/i, "📚"], [/ball/i, "⚽"], [/dino/i, "🦖"], [/art|paint|draw/i, "🎨"], [/camp|tent/i, "⛺"]];
  const guessEmo = (t) => (EMO_GUESS.find(([re]) => re.test(t)) || [, "🎁"])[1];
  H.act("levWishPaste", (el) => {
    const list = el.dataset.list;
    const s = ui.sheet({
      title: list === "xmas" ? "Paste the Christmas list 🎄" : "Paste the wish list ⭐", eyebrow: "For grown-ups",
      body: `<p class="small muted" style="margin-top:0">One item per line. Duplicates are skipped, and each item gets a picture automatically.</p>
        <textarea class="input" id="wl" rows="12" placeholder="A trampoline&#10;A digital watch&#10;Telescope"></textarea>`,
      foot: `<div class="r"><button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Add to list</button></div>`,
      onMount: (box) => box.querySelector("[data-save]").onclick = () => {
        const key = (t) => t.trim().toLowerCase().replace(/^(a|an|the|new)\s+/, "").replace(/[^a-z0-9]+/g, " ").trim();
        const have = new Set(listItems(list).map((w) => key(w.title)));
        const lines = box.querySelector("#wl").value.split(/\r?\n/).map((x) => x.replace(/^[\s•*\-–\d.)]+/, "").trim()).filter(Boolean);
        let n = 0, at = Date.now();
        lines.forEach((t) => { const k = key(t); if (!k || have.has(k)) return; have.add(k); Store.put("wish", { who: KID, list, title: t.slice(0, 60), emoji: guessEmo(t), at: at++ }); n++; });
        s.close(); ui.toast(n ? `Added ${n} ${n === 1 ? "item" : "items"}${lines.length > n ? ` · ${lines.length - n} already on the list` : ""} 💛` : "Those are already on the list");
      },
    });
  });
  H.act("levWishDel", async (el) => {
    const w = Store.get(el.dataset.id); if (!w) return;
    if (!(await ui.confirm(`Take “${w.title}” off your list?`, { ok: "Yes, remove it", danger: false }))) return;
    ui.softDelete ? ui.softDelete(w.id, "Removed") : Store.del(w.id);
  });
  /* Tap a card: it boings and its emoji bursts out from your finger */
  let lastBurst = 0;
  document.addEventListener("pointerdown", (e) => {
    const card = e.target.closest(".levi-tab .lv-card"); if (!card) return;
    if (e.target.closest("button:not(.lv-card), input, a, .lv-arena, .lv-starbox")) return;
    const now = Date.now(); if (now - lastBurst < 350) return; lastBurst = now;
    card.classList.remove("boing"); void card.offsetWidth; card.classList.add("boing");
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const src = (card.querySelector(".lv-big, .lv-age b, .lv-xnum b") || {}).textContent || "✨";
    const pool = [src.trim().slice(0, 2), "✨", "⭐", src.trim().slice(0, 2)];
    for (let i = 0; i < 9; i++) {
      const p = document.createElement("span"); p.className = "lv-burst"; p.textContent = pool[i % pool.length];
      const ang = (Math.PI * 2 * i) / 9 + Math.random() * 0.5, dist = 70 + Math.random() * 70;
      p.style.left = e.clientX + "px"; p.style.top = e.clientY + "px";
      p.style.setProperty("--dx", Math.cos(ang) * dist + "px"); p.style.setProperty("--dy", Math.sin(ang) * dist - 40 + "px");
      document.body.appendChild(p); setTimeout(() => p.remove(), 900);
    }
  }, { passive: true });
  H.act("levJoke", (el) => { el.classList.toggle("open"); if (el.classList.contains("open")) fx(24); });
  H.act("levParty", (el) => { fx(40); el.classList.remove("wiggle"); void el.offsetWidth; el.classList.add("wiggle"); });

  /* Lunch picker: big tiles, school-lunch recipes only, no editing */
  /* What's in the kitchen: everything checked off on this shopping week's grocery list (and last week's,
     so Monday/Tuesday still count). Staples (salt, oil…) are assumed. A lunch shows only if every
     ingredient is on hand. */
  const norm = (x) => String(x || "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z ]+/g, " ").replace(/\b(fresh|large|small|sliced|shredded|whole|baby|mini|plain|deli|low|fat|organic)\b/g, " ").replace(/s\b/g, "").replace(/\s+/g, " ").trim();
  const onHand = () => {
    const cur = L.tripStart(U.today()), prev = U.addDays(cur, -7), have = new Set();
    [prev, cur].forEach((mon) => { if (!H.groceryItems) return; H.groceryItems(mon).forEach((g) => { if (g.got) have.add(norm(g.name)); }); });
    return have;
  };
  const canMake = (r, have) => (r.ingredients || []).every((g) => {
    if (!g.item || g.q == null || g.q === "") return true; // staples
    const n = norm(g.item); if (!n) return true;
    for (const h of have) { if (h === n || h.includes(n) || n.includes(h)) return true; }
    return false;
  });
  H.act("levLunch", (el) => {
    const iso = el.dataset.date, have = onHand();
    const lunches = Store.all("recipe", (r) => (r.tags || []).includes("school-lunch") && (r.tags || []).includes("lunch"));
    const opts = lunches.filter((r) => canMake(r, have)).sort((a, b) => a.name.localeCompare(b.name));
    const s = ui.sheet({
      title: "What do you want for lunch?", eyebrow: U.fmtDate(U.parse(iso), { weekday: "long" }), wide: true,
      body: `<div class="lv-pick">${opts.map((r) => { const lr = Store.all("lunchrating", (x) => x.recipe === r.id && x.score > 0), avg = lr.length ? lr.reduce((a, x) => a + x.score, 0) / lr.length : 0; return `<button class="lv-opt" data-r="${r.id}"><span>${r.emoji || "🎒"}</span><b>${U.esc(r.name)}</b>${avg ? `<small class="lv-opt-r">★ ${avg.toFixed(1)}</small>` : ""}</button>`; }).join("") || `<div class="lv-none"><span>🛒</span><b>We need to go shopping!</b><div class="lv-s">None of your lunches have all their food in the kitchen right now. Ask Mom or Dad.</div></div>`}</div>
        ${opts.length && opts.length < lunches.length ? `<p class="lv-s" style="margin:12px 0 0">Only lunches we have the food for are shown.</p>` : ""}`,
      onMount: (box) => box.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
        const cur = L.planFor(iso).find((x) => x.slot === "school");
        if (cur) Store.patch(cur.id, { recipe: b.dataset.r, cook: "family" }); else Store.put("plan", { date: iso, slot: "school", recipe: b.dataset.r, cook: "family" });
        s.close(); ui.celebrate("Great pick!", (Store.get(b.dataset.r) || {}).emoji || "🎒", "Your lunch is set.");
      })),
    });
  });
})();
