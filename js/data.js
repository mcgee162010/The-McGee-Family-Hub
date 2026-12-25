/* ==========================================================================
   McGee Family Hub — seed content + cloud sync
   Seed: real family data comes from private/family.js; everything else is
   clearly-marked SAMPLE content the family can edit or delete.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L;

  /* ---------- SAMPLE recipes (one family menu, serves 3) ---------- */
  const R = (id, name, emoji, serves, prep, cook, ingredients, steps, tags = [], g) => ({
    id: "recipe_" + id, name, emoji, serves, prep, cook, steps, tags, demo: true,
    g: g || null,
    ingredients: ingredients.map(([q, unit, item, aisle]) => ({ q, unit, item, aisle })),
  });
  const RECIPES = [
    R("parfait", "Greek yogurt parfaits", "🫐", 3, 5, 0, [[3, "cups", "Plain Greek yogurt", "dairy"], [1.5, "cups", "Berries", "produce"], [3, "tbsp", "Chia seeds", "pantry"], [0.5, "cup", "Walnuts", "pantry"]], "Layer yogurt, berries, chia and walnuts in three bowls or jars.", ["breakfast", "no-cook"], "linear-gradient(150deg,#E8E2F3,#F6ECD4)"),
    R("eggmuffins", "Veggie egg muffins", "🧁", 3, 10, 20, [[9, "", "Eggs", "dairy"], [1, "cup", "Spinach", "produce"], [1, "", "Bell pepper", "produce"], [0.5, "cup", "Shredded cheese", "dairy"]], "Heat oven to 350°F.\nWhisk eggs, fold in chopped veggies and cheese.\nFill a greased 12-cup muffin tin and bake 20 minutes.\nKeeps 4 days in the fridge.", ["breakfast", "make-ahead"], "linear-gradient(150deg,#FBEFD0,#E6EEE3)"),
    R("shake", "Berry protein shakes", "🥤", 3, 5, 0, [[3, "scoops", "Protein powder", "pantry"], [3, "cups", "Unsweetened almond milk", "dairy"], [3, "cups", "Spinach", "produce"], [3, "tbsp", "Peanut butter", "pantry"], [1, "", "Banana", "produce"], [1.5, "cups", "Frozen berries", "frozen"]], "Blend everything until smooth. Split into three glasses.", ["breakfast", "quick"], "linear-gradient(150deg,#F4D9E1,#E8E2F3)"),
    R("cottage", "Cottage cheese bowls", "🥣", 3, 5, 0, [[3, "cups", "Cottage cheese", "dairy"], [1.5, "cups", "Berries", "produce"], [6, "tbsp", "Pumpkin seeds", "pantry"]], "Divide cottage cheese into bowls. Top with berries and seeds.", ["breakfast", "no-cook"]),
    R("omelet", "Veggie omelets & toast", "🍳", 3, 10, 10, [[9, "", "Eggs", "dairy"], [1, "", "Bell pepper", "produce"], [2, "cups", "Spinach", "produce"], [1, "", "Avocado", "produce"], [1, "loaf", "Sprouted-grain bread", "bakery"]], "Sauté veggies, add whisked eggs, fold. Serve with toast and sliced avocado.", ["breakfast"]),
    R("pancakes", "Protein pancakes", "🥞", 3, 10, 15, [[1.5, "cups", "Cottage cheese", "dairy"], [6, "", "Eggs", "dairy"], [1.5, "cups", "Old-fashioned oats", "pantry"], [1.5, "cups", "Berries", "produce"]], "Blend cottage cheese, eggs and oats.\nCook ¼-cup pancakes on a hot griddle, 2 minutes a side.\nTop with berries.", ["breakfast", "weekend"], "linear-gradient(150deg,#F6ECD4,#F4E3D8)"),
    R("lemonchicken", "Sheet-pan lemon-herb chicken", "🍋", 5, 15, 35, [[2.5, "lb", "Chicken thighs, boneless", "meat"], [2, "crowns", "Broccoli", "produce"], [3, "", "Sweet potatoes", "produce"], [2, "", "Lemons", "produce"], [null, "", "Olive oil", "pantry"]], "Heat oven to 425°F.\nCube sweet potatoes and roast 10 minutes.\nAdd chicken and broccoli, drizzle with oil, lemon and herbs.\nRoast 25 minutes more.\nMakes leftovers for 2 lunches.", ["dinner", "leftovers"], "linear-gradient(150deg,#FBF0C4,#E6EEE3)"),
    R("tacowraps", "Turkey taco lettuce wraps", "🌮", 5, 15, 15, [[2, "lb", "Ground turkey", "meat"], [2, "heads", "Butter lettuce", "produce"], [2, "bags", "Riced cauliflower", "frozen"], [1, "can", "Black beans", "pantry"], [2, "", "Avocados", "produce"], [1, "", "Lime", "produce"], [1, "jar", "Salsa", "pantry"], [1, "packet", "Taco seasoning", "pantry"]], "Brown turkey with seasoning.\nWarm cauliflower rice with lime and cilantro.\nBuild wraps with beans, avocado and salsa.", ["dinner", "kid-favorite"], "linear-gradient(150deg,#F4E3D8,#E6EEE3)"),
    R("salmon", "Baked salmon & asparagus", "🐟", 5, 10, 15, [[2.5, "lb", "Salmon fillets", "meat"], [2, "bunches", "Asparagus", "produce"], [1, "cup", "Quinoa", "pantry"], [1, "", "Lemon", "produce"]], "Heat oven to 400°F.\nRoast salmon and asparagus 12–15 minutes.\nCook quinoa while it bakes.", ["dinner"], "linear-gradient(150deg,#F7DCCF,#E2EDF1)"),
    R("fajitas", "Steak fajita bowls", "🥩", 5, 15, 15, [[2, "lb", "Flank steak", "meat"], [3, "", "Bell peppers", "produce"], [2, "", "Yellow onions", "produce"], [2, "bags", "Riced cauliflower", "frozen"], [2, "", "Avocados", "produce"], [2, "", "Limes", "produce"], [1, "packet", "Fajita seasoning", "pantry"]], "Sear seasoned steak, rest and slice.\nCook peppers and onions in the same pan.\nServe over cauliflower rice with guacamole.", ["dinner"]),
    R("burgers", "Lettuce-wrap burgers", "🍔", 3, 10, 12, [[1.5, "lb", "Ground beef", "meat"], [1, "head", "Butter lettuce", "produce"], [2, "lb", "Carrots", "produce"], [1, "pint", "Cherry tomatoes", "produce"]], "Form 4 patties and grill 4–5 minutes a side.\nRoast carrots at 425°F for 25 minutes.\nServe patties in lettuce with tomatoes.", ["dinner", "kid-favorite"]),
    R("bolognese", "Turkey bolognese & zoodles", "🍝", 6, 15, 30, [[2, "lb", "Ground turkey", "meat"], [2, "jars", "Marinara, no sugar added", "pantry"], [6, "", "Zucchini", "produce"], [1, "", "Yellow onion", "produce"], [1, "head", "Garlic", "produce"], [0.5, "cup", "Parmesan", "dairy"]], "Brown turkey with onion and garlic.\nAdd marinara and simmer 20 minutes.\nSpiralize zucchini and sauté 2 minutes.\nMakes Sunday lunch for 3.", ["dinner", "leftovers"], "linear-gradient(150deg,#F4D9CF,#F6ECD4)"),
    R("salsaverde", "Salsa-verde chicken", "🫑", 5, 5, 25, [[2.5, "lb", "Chicken breasts", "meat"], [1, "jar", "Salsa verde", "pantry"], [2, "bags", "Riced cauliflower", "frozen"], [1, "bunch", "Cilantro", "produce"]], "Pressure-cook chicken and salsa verde 15 minutes, natural release 10.\nShred and serve over cilantro-lime cauliflower rice.", ["dinner", "instant-pot", "make-ahead"], "linear-gradient(150deg,#E6EEE3,#FBF0C4)"),
    R("leftovers", "Leftovers", "🥡", 2, 0, 5, [], "Reheat last night’s dinner.", ["lunch"]),
    R("salad", "Big green salad", "🥗", 3, 10, 0, [[4, "cups", "Spring mix", "produce"], [1, "", "Cucumber", "produce"], [0.5, "cup", "Feta", "dairy"]], "Toss greens, cucumber and feta with olive oil and lemon.", ["lunch", "side"]),
    R("apple", "Apples & peanut butter", "🍎", 3, 3, 0, [[3, "", "Apples", "produce"], [3, "tbsp", "Peanut butter", "pantry"]], "Slice and share.", ["snack", "kid-favorite"]),
    R("eggs", "Hard-boiled eggs", "🥚", 3, 2, 12, [[6, "", "Eggs", "dairy"]], "Boil 10–12 minutes, ice bath, peel.", ["snack", "make-ahead"]),
  ];
  const WEEK_PLAN = [
    ["parfait", "leftovers", "lemonchicken"], ["eggmuffins", "leftovers", "tacowraps"], ["shake", "leftovers", "salmon"],
    ["eggmuffins", "salad", "fajitas"], ["cottage", "leftovers", "burgers"], ["omelet", "salad", "bolognese"], ["pancakes", "leftovers", "salsaverde"],
  ];

  const CHORES = [
    // [who, title, emoji, freq, extra]
    ["ben", "Run & unload dishwasher", "🍽️", "daily", {}], ["brittney", "Wash bottles & pump parts", "🍼", "daily", {}],
    ["ben", "Wipe counters & stove", "🧽", "daily", {}], ["brittney", "One load of laundry", "🧺", "daily", {}],
    ["family", "10-minute house reset", "⏱️", "daily", {}], ["ben", "Take out trash", "🗑️", "weekly", { days: [3] }],
    ["brittney", "Plan meals & grocery order", "📝", "weekly", { days: [6] }], ["ben", "Vacuum & mop floors", "🧹", "weekly", { days: [6] }],
    ["brittney", "Change bed sheets", "🛏️", "weekly", { days: [0] }], ["ben", "Clean bathrooms", "🚿", "weekly", { days: [0] }],
    ["ben", "Replace HVAC filter", "🌬️", "monthly", { dom: 1 }], ["brittney", "Deep-clean fridge", "🧊", "monthly", { dom: 15 }],
    ["ben", "Test smoke detectors", "🚨", "monthly", { dom: 1 }], ["family", "Donate outgrown clothes", "👕", "asneeded", {}],
    // Levi (kid board)
    ["levi", "Make my bed", "🛏️", "daily", { kid: true, stars: 1 }], ["levi", "Brush teeth", "🪥", "daily", { kid: true, stars: 1 }],
    ["levi", "Pack my backpack", "🎒", "daily", { kid: true, stars: 1, days: [1, 2, 3, 4, 5] }], ["levi", "Feed Phoenix", "🐕", "daily", { kid: true, stars: 2 }], ["levi", "Pick up dog poop", "💩", "daily", { kid: true, stars: 2 }],
    ["levi", "Clear my plate", "🍽️", "daily", { kid: true, stars: 1 }], ["levi", "Read for 20 minutes", "📚", "daily", { kid: true, stars: 2 }],
    ["levi", "Pick up my room", "🧸", "weekly", { kid: true, stars: 3, days: [6] }], ["levi", "Help with laundry", "🧦", "weekly", { kid: true, stars: 3, days: [0] }],
  ];
  const REWARDS = [["Pick the family movie", "🎬", 10], ["Extra 20 min screen time", "📱", 15], ["Ice cream date with Mom or Dad", "🍦", 25], ["Choose Saturday adventure", "🗺️", 40]];

  H.seed = () => {
    const P = window.HUB_PRIVATE;
    if (Store.meta.seeded) {
      /* One-time fix: the stroller walk can't overlap the 7–8 AM school drop-off. */
      const walk = Store.get("ev_s5");
      if (walk && walk.start === "07:00") Store.put("event", Object.assign({}, walk, { start: "09:00", endTime: "09:45" }));
      if (P && P.version > (Store.meta.privateVersion || 0) && P.leviPlan) {
        const cur = Store.get("levi-plan") || {};
        Store.put("levi-plan", Object.assign({}, cur, P.leviPlan, { swaps: cur.swaps || P.leviPlan.swaps || [], enabled: cur.enabled !== false }));
        Store.meta.privateVersion = P.version; Store.save();
      }
      return false;
    }
    const put = (kind, data) => { const r = Object.assign({}, data, { kind }); r.createdAt = r.updatedAt = Date.now(); Store.recs[r.id] = r; Store.dirty.add(r.id); };
    // Members (real if private file present; generic otherwise)
    const members = P ? P.members : [
      { id: "ben", name: "Dad", role: "Dad", color: "#4E7A93", emoji: "🧔", order: 1 }, { id: "brittney", name: "Mom", role: "Mom", color: "#C07A68", emoji: "👩", order: 2 },
      { id: "levi", name: "Levi", role: "Big brother", color: "#D5A13A", emoji: "🧒", order: 3, kid: true }, { id: "lila", name: "Lila Jo", role: "Baby sister", color: "#A98BB8", emoji: "👶", order: 4, baby: true },
    ];
    members.forEach((m) => put("member", m));
    put("settings", Object.assign({ id: "settings", familyName: "The McGee Family", tagline: "Together is our favorite place.", stepGoal: 10000, weekStart: 0, theme: "light" }, P ? P.settings : {}));
    if (P && P.leviPlan) {
      put("levi-plan", P.leviPlan);
      (P.leviPlan.school.events || []).forEach(([date, title, emoji], i) => put("event", { id: "school_" + i, title, emoji, date, allDay: true, who: ["levi"], category: "school" }));
    }
    // Sample recipes, plans, chores
    RECIPES.forEach((r) => put("recipe", r));
    const mon = U.monday(U.today());
    WEEK_PLAN.forEach((day, i) => {
      const date = U.iso(U.addDays(mon, i));
      ["breakfast", "lunch", "dinner"].forEach((slot, j) => put("plan", { id: `plan_${date}_${slot}`, date, slot, recipe: "recipe_" + day[j], cook: slot === "dinner" ? (i % 2 ? "brittney" : "ben") : "family", demo: true }));
      if (i % 2 === 0) put("plan", { id: `plan_${date}_snack`, date, slot: "snack", recipe: i % 4 ? "recipe_eggs" : "recipe_apple", cook: "family", demo: true });
    });
    CHORES.forEach(([who, title, emoji, freq, x], i) => put("chore", Object.assign({ id: "chore_s" + i, who, title, emoji, freq, order: i, demo: true }, x)));
    REWARDS.forEach(([title, emoji, cost], i) => put("reward", { id: "reward_s" + i, who: "levi", title, emoji, cost, demo: true }));
    // Sample calendar items
    const d = (n) => U.iso(U.addDays(U.today(), n));
    put("event", { id: "ev_s1", title: "Family dinner & game night", emoji: "🎲", date: d(((5 - U.today().getDay()) + 7) % 7 || 7), start: "18:00", endTime: "20:00", who: ["family"], category: "family", recur: { freq: "weekly" }, demo: true });
    put("event", { id: "ev_s2", title: "Sunday church", emoji: "⛪", date: d((7 - U.today().getDay()) % 7 || 7), start: "09:00", endTime: "10:30", who: ["family"], category: "faith", recur: { freq: "weekly" }, demo: true });
    put("event", { id: "ev_s3", title: "Lila Jo’s checkup", emoji: "🩺", date: d(9), start: "10:00", endTime: "10:45", who: ["lila", "brittney"], category: "appt", demo: true });
    put("event", { id: "ev_s4", title: "Sunday meal prep", emoji: "🥗", date: d((7 - U.today().getDay()) % 7 || 7), start: "14:00", endTime: "15:30", who: ["family"], category: "meal", recur: { freq: "weekly" }, demo: true });
    put("event", { id: "ev_s5", title: "Stroller walk", emoji: "🚶", date: d(1), start: "09:00", endTime: "09:45", who: ["brittney", "lila"], category: "fitness", recur: { freq: "weekly", byDay: [1, 3, 5] }, demo: true });
    // Grocery manual extras (sample)
    [["Diapers, size 2", "baby"], ["Wipes", "baby"], ["Paper towels", "household"], ["Sparkling water", "beverages"]].forEach(([name, cat], i) =>
      put("grocery", { id: "gro_s" + i, name, cat, qty: 1, unit: "", source: "manual", demo: true }));
    Store.meta.seeded = Date.now();
    Store.meta.privateVersion = P ? P.version : 0;
    Store.save(); Store.emit();
    return true;
  };
  /* Family link: #setup=<compressed data>. Everything after "#" stays on the iPad (never sent to GitHub).
     Imports once per link, so later edits on the iPad aren't overwritten on each launch. */
  H.importFromLink = async () => {
    const m = location.hash.match(/^#setup=([A-Za-z0-9_-]+)/); if (!m) return false;
    const code = m[1];
    let h = 5381; for (let i = 0; i < code.length; i++) h = ((h << 5) + h + code.charCodeAt(i)) | 0;
    if (Store.meta.linkImported === h && Store.get("levi-plan")) return false; // re-import if Levi's calendar went missing
    try {
      const b64 = code.replace(/-/g, "+").replace(/_/g, "/"), bin = atob(b64 + "===".slice((b64.length + 3) % 4));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const text = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).text();
      const n = Store.importAll(JSON.parse(text));
      Store.meta.linkImported = h; Store.save(); Store.emit();
      H.ui.toast(`Family calendar loaded (${n} items)`);
      return true;
    } catch (e) { console.error(e); H.ui.toast("That family link couldn’t be read. Ask Dad for a fresh one."); return false; }
  };
  /* Levi's calendar is protected: if it is ever missing, deleted or switched off on this device,
     it is restored from the private family file on the next load. */
  H.protectLevi = () => {
    const P = window.HUB_PRIVATE; if (!P || !P.leviPlan) return false;
    const cur = Store.recs["levi-plan"];
    if (!cur || cur.deleted || cur.enabled === false || !cur.rotation) {
      Store.put("levi-plan", Object.assign({}, cur && !cur.deleted ? cur : {}, P.leviPlan, { swaps: (cur && cur.swaps) || P.leviPlan.swaps || [], enabled: true }));
      return true;
    }
    return false;
  };
  /* One-time edits that ship in the private file (so personal details never land in public code). */
  H.applyPrivatePatches = () => {
    const P = window.HUB_PRIVATE; if (!P || !P.patches) return;
    const done = Store.meta.patches || {};
    P.patches.forEach((x) => { if (done[x.id]) return; if (x.put) Store.put(x.put.kind, Object.assign({}, Store.get(x.put.id) || {}, x.put)); done[x.id] = Date.now(); });
    Store.meta.patches = done; Store.save();
  };
  /* Remove all sample content in one go. */
  H.clearSamples = () => { let n = 0; Object.values(Store.recs).forEach((r) => { if (r.demo && !r.deleted) { r.deleted = true; Store.touch(r); n++; } }); Store.save(); Store.emit(); H.Sync.schedule(); return n; };
  H.sampleCount = () => Object.values(Store.recs).filter((r) => r.demo && !r.deleted).length;

  /* ==========================================================================
     SYNC — Supabase (optional). One table, row-level security by family.
     Works offline: local changes queue in Store.dirty and push when online.
     ========================================================================== */
  const Sync = (H.Sync = { status: "local", client: null, user: null, family: null, channel: null });
  /* Family sync project. The anon key is public by design; row-level security keeps the data family-only.
     Fill these in once and every device connects automatically (no typing keys on each iPad). */
  const BUILTIN = { url: "https://piluuhobjignbukryrlq.supabase.co", key: "sb_publishable_uK1BTXS0TPlYEmg53bsWtA_DIGUWx0v" };
  const cfg = () => { const c = Store.local("supabase"); return c && c.url ? c : BUILTIN; };
  Sync.configured = () => { const c = cfg(); return !!(c.url && c.key); };
  Sync.setStatus = (s, detail = "") => { Sync.status = s; Sync.detail = detail; document.dispatchEvent(new CustomEvent("hub:sync", { detail: { status: s, detail } })); };
  Sync.loadLib = () => new Promise((res, rej) => {
    if (window.supabase) return res(window.supabase);
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js";
    s.onload = () => res(window.supabase); s.onerror = () => rej(new Error("Could not load sync library (offline?)"));
    document.head.appendChild(s);
  });
  Sync.init = async () => {
    if (!Sync.configured()) { Sync.setStatus("local"); return; }
    try {
      Sync.setStatus("connecting");
      const lib = await Sync.loadLib();
      const c = cfg();
      Sync.client = lib.createClient(c.url, c.key, { auth: { persistSession: true, autoRefreshToken: true } });
      const { data } = await Sync.client.auth.getSession();
      Sync.user = data.session ? data.session.user : null;
      Sync.client.auth.onAuthStateChange((_e, session) => { Sync.user = session ? session.user : null; if (Sync.user) Sync.start(); else Sync.setStatus("signedout"); });
      if (Sync.user) await Sync.start(); else Sync.setStatus("signedout");
    } catch (e) { console.error(e); Sync.setStatus("error", e.message); }
  };
  Sync.signIn = async (email) => {
    const { error } = await Sync.client.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split("#")[0] } });
    if (error) throw error;
  };
  /* Email + password: works inside an iPad Home Screen app (no email link to follow). */
  Sync.passwordIn = async (email, password) => {
    const a = Sync.client.auth;
    let r = await a.signInWithPassword({ email, password });
    if (!r.error) return "in";
    if (!/invalid login credentials/i.test(r.error.message)) throw r.error;
    r = await a.signUp({ email, password, options: { emailRedirectTo: location.origin + "/" } });
    if (r.error) { if (/already registered/i.test(r.error.message)) throw new Error("Wrong password for that email."); throw r.error; }
    return r.data.session ? "in" : "confirm";
  };
  Sync.verify = async (email, token) => { const { error } = await Sync.client.auth.verifyOtp({ email, token, type: "email" }); if (error) throw error; };
  Sync.signOut = async () => { if (Sync.client) await Sync.client.auth.signOut(); Sync.stop(); Sync.setStatus("signedout"); };
  Sync.start = async () => {
    try {
      Sync.setStatus("syncing");
      const { data: fam, error } = await Sync.client.rpc("hub_my_family");
      if (error) throw error;
      Sync.family = fam;
      if (!fam) { Sync.setStatus("nofamily"); return; }
      let filled = 0;
      if (!Store.meta.syncedOnce || !Store.meta.pulledAt) {
        /* First sync on a device: never throw away anything the family typed. Only starter content this device
           generated on its own (samples, the auto-built menu) yields to the family's copy. Anything a person
           created or edited here (chores, events, goals, ratings…) is kept and uploaded. */
        const auto = (r) => r && (r.demo || r.auto || /^(recipe_m_|recipe_b_|plan_m_|prep_m_|gro_pantry_|trip_2026-12-02)/.test(r.id));
        [...Store.dirty].forEach((id) => { if (auto(Store.recs[id])) { delete Store.recs[id]; Store.dirty.delete(id); } });
        Store.save();
        const seen = await Sync.pull(true);
        filled = fillGaps(seen);
        Store.meta.syncedOnce = Date.now(); Store.save(); Store.emit();
      } else {
        /* One full catch-up per release picks up anything an earlier pull skipped (e.g. Levi's phone numbers). */
        const full = Store.meta.fullPullV !== H.version;
        await Sync.pull(full);
        if (full) { Store.meta.fullPullV = H.version; Store.save(); }
      }
      await Sync.push();
      Sync.subscribe();
      Sync.setStatus("live", filled ? `shared ${filled} items with the family` : "");
    } catch (e) { console.error(e); Sync.setStatus("error", e.message); }
  };
  Sync.stop = () => { if (Sync.channel) { Sync.client.removeChannel(Sync.channel); Sync.channel = null; } };
  Sync.createFamily = async (name) => { const { data, error } = await Sync.client.rpc("hub_create_family", { fam_name: name }); if (error) throw error; Sync.family = data; Store.meta.syncedOnce = Date.now(); await Sync.push(true); await Sync.start(); return data; };
  /* A joining device must not upload its own starter samples, or they'd reappear on every device
     after someone cleared them. Drop local-only sample records; the family copy comes down in pull(). */
  const dropLocalSamples = () => { [...Store.dirty].forEach((id) => { const r = Store.recs[id]; if (r && r.demo && !r.deleted) { delete Store.recs[id]; Store.dirty.delete(id); } }); Store.save(); };
  Sync.join = async (code) => { const { data, error } = await Sync.client.rpc("hub_join_family", { code }); if (error) throw error; Sync.family = data; Store.meta.seeded = Date.now(); dropLocalSamples(); await Sync.start(); return data; };
  Sync.invite = async () => { const { data, error } = await Sync.client.rpc("hub_invite_code"); if (error) throw error; return data; };
  /* Records carry the time they were made on their device, not when they reached the server. A device that
     uploads late (asleep, offline) can land records older than this device's last pull, which a plain
     "newer than pulledAt" pull would skip forever. So incremental pulls look back an hour (merge is
     last-write-wins, so re-reading is harmless), and Sync now / a new release do one full catch-up. */
  const PULL_OVERLAP = 60 * 60e3;
  Sync.pull = async (full) => {
    const since = full ? 0 : Math.max(0, (Store.meta.pulledAt || 0) - PULL_OVERLAP);
    let from = 0, changed = 0;
    const seen = new Set();
    for (;;) {
      const { data, error } = await Sync.client.from("hub_records").select("id,kind,data,deleted,updated_at").eq("family_id", Sync.family).gt("updated_at", since).order("updated_at").range(from, from + 999);
      if (error) throw error;
      data.forEach((row) => { seen.add(row.id); const rec = Object.assign({}, row.data, { id: row.id, kind: row.kind, deleted: row.deleted, updatedAt: row.updated_at }); if (Store.merge(rec, { silent: true })) changed++; Store.meta.pulledAt = Math.max(Store.meta.pulledAt || 0, row.updated_at); });
      if (data.length < 1000) break; from += 1000;
    }
    if (changed) Store.emit();
    Store.save();
    return seen;
  };
  /* Upload anything the family database is missing. Records that existed on a device before it joined
     (e.g. Levi's calendar from the family link) were never marked as changed, so they never uploaded.
     Only a device that has Levi's calendar holds the family's real data, so only it fills the gaps;
     a fresh phone never pushes its generic starter records over the family's. Samples are never uploaded. */
  const fillGaps = (seen) => {
    if (!Store.get("levi-plan")) return 0;
    let n = 0;
    for (const id in Store.recs) { const r = Store.recs[id]; if (!seen.has(id) && !r.demo && !Store.dirty.has(id)) { Store.dirty.add(id); n++; } }
    if (n) Store.save();
    return n;
  };
  Sync.push = async (all) => {
    if (!Sync.client || !Sync.family) return;
    const ids = all ? Object.keys(Store.recs) : [...Store.dirty];
    if (!ids.length) return;
    const rows = ids.map((id) => Store.recs[id]).filter(Boolean).map((r) => { const { id, kind, deleted, updatedAt, ...data } = r; return { id, family_id: Sync.family, kind, data, deleted: !!deleted, updated_at: updatedAt || Date.now() }; });
    for (let i = 0; i < rows.length; i += 400) {
      const { error } = await Sync.client.from("hub_records").upsert(rows.slice(i, i + 400), { onConflict: "family_id,id" });
      if (error) throw error;
    }
    ids.forEach((id) => Store.dirty.delete(id));
    Store.save();
  };
  Sync.subscribe = () => {
    Sync.stop();
    Sync.channel = Sync.client.channel("hub-" + Sync.family)
      .on("postgres_changes", { event: "*", schema: "public", table: "hub_records", filter: `family_id=eq.${Sync.family}` }, (p) => {
        const row = p.new; if (!row || !row.id) return;
        Store.merge(Object.assign({}, row.data, { id: row.id, kind: row.kind, deleted: row.deleted, updatedAt: row.updated_at }));
        Store.meta.pulledAt = Math.max(Store.meta.pulledAt || 0, row.updated_at);
      })
      .subscribe();
  };
  let timer = null;
  Sync.schedule = () => {
    if (!Sync.client || !Sync.family) return;
    clearTimeout(timer);
    timer = setTimeout(async () => { try { Sync.setStatus("syncing"); await Sync.push(); Sync.setStatus("live"); } catch (e) { Sync.setStatus("offline", e.message); } }, 250);
  };
  addEventListener("online", () => Sync.family && Sync.start());
  document.addEventListener("visibilitychange", () => { if (!Sync.family) return; if (document.hidden) Sync.push().catch(() => {}); else Sync.pull().catch(() => {}); });
  addEventListener("pagehide", () => { if (Sync.family && Store.dirty.size) Sync.push().catch(() => {}); });
})();
