/* ==========================================================================
   McGee Family Hub — December 2026 menu (one shop per week, Wednesdays)
   Applied once. Starts from an empty kitchen: trip 1 includes a pantry
   starter, and nothing assumes leftovers already in the fridge.
   Servings scale automatically: 2 adults, plus Levi when he's home.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, U = H.U, Store = H.Store, L = H.L;
  const PACK = "menu-2026-12";

  /* [key, name, emoji, serves, prep, cook, tags, ingredients [qty, unit, item, aisle], steps] */
  const RECIPES = [
    // ---------- Breakfast ----------
    ["parfait", "Greek yogurt parfaits", "🫐", 4, 5, 0, ["breakfast", "no-cook"], [[4, "cups", "Plain Greek yogurt", "dairy"], [2, "cups", "Berries", "produce"], [4, "tbsp", "Chia seeds", "pantry"], [0.5, "cups", "Walnuts", "pantry"]], "Layer yogurt, berries, chia and walnuts. Drizzle with a little honey for Levi."],
    ["muffins", "Veggie egg muffins", "🧁", 4, 10, 20, ["breakfast", "make-ahead"], [[12, "", "Eggs", "dairy"], [2, "cups", "Spinach", "produce"], [1, "", "Bell peppers", "produce"], [0.5, "cups", "Shredded cheese", "dairy"]], "Heat oven to 350°F.\nWhisk eggs with salt and pepper. Fold in chopped spinach, pepper and cheese.\nFill a greased 12-cup muffin tin. Bake 20 minutes.\nKeeps 4 days in the fridge, 2 months frozen. Reheat 45 seconds."],
    ["shake", "Berry protein shakes", "🥤", 4, 5, 0, ["breakfast", "quick"], [[4, "scoops", "Protein powder", "pantry"], [4, "cups", "Unsweetened almond milk", "dairy"], [2, "cups", "Spinach", "produce"], [4, "tbsp", "Peanut butter", "pantry"], [1, "", "Bananas", "produce"], [2, "cups", "Frozen berries", "frozen"]], "Blend everything until smooth."],
    ["pancakes", "Protein pancakes & berries", "🥞", 4, 10, 15, ["breakfast", "weekend"], [[2, "cups", "Cottage cheese", "dairy"], [8, "", "Eggs", "dairy"], [2, "cups", "Old-fashioned oats", "pantry"], [2, "cups", "Berries", "produce"]], "Blend cottage cheese, eggs, oats, 1 tsp baking powder and a dash of vanilla.\nCook ¼-cup pancakes on a hot buttered griddle, 2 minutes a side.\nTop with berries."],
    ["scramble", "Scrambled eggs, turkey sausage & toast", "🍳", 4, 5, 15, ["breakfast", "weekend"], [[10, "", "Eggs", "dairy"], [1, "packs", "Turkey breakfast sausage (12 oz)", "meat"], [4, "slices", "Sprouted-grain bread", "bakery"], [1, "", "Avocados", "produce"]], "Brown sausage links.\nSoft-scramble eggs in butter.\nServe with toast and sliced avocado."],
    ["cottage", "Cottage cheese & fruit bowls", "🥣", 4, 5, 0, ["breakfast", "no-cook"], [[4, "cups", "Cottage cheese", "dairy"], [2, "cups", "Berries", "produce"], [8, "tbsp", "Pumpkin seeds", "pantry"]], "Top cottage cheese with berries and seeds."],
    ["xmasbake", "Christmas morning egg bake", "🎄", 6, 15, 40, ["breakfast", "holiday", "make-ahead"], [[12, "", "Eggs", "dairy"], [1, "packs", "Turkey breakfast sausage (12 oz)", "meat"], [1, "cups", "Shredded cheese", "dairy"], [2, "cups", "Spinach", "produce"], [1, "", "Bell peppers", "produce"], [1, "cups", "Unsweetened almond milk", "dairy"]], "Assemble Christmas Eve: brown and crumble sausage, layer with spinach and peppers in a greased 9×13.\nWhisk eggs, milk, salt and pepper; pour over. Top with cheese. Refrigerate overnight.\nBake at 350°F for 40 minutes while the kids open stockings."],
    // ---------- Lunch ----------
    ["wraps", "Turkey & avocado lettuce wraps", "🥬", 4, 10, 0, ["lunch", "no-cook"], [[1, "lb", "Deli turkey", "meat"], [1, "heads", "Butter lettuce", "produce"], [2, "", "Avocados", "produce"], [1, "pints", "Cherry tomatoes", "produce"], [4, "slices", "Cheddar slices", "dairy"]], "Pile turkey, cheese, avocado and tomato into lettuce leaves. Swipe with mayo and mustard."],
    // ---------- Dinner ----------
    ["salmon", "Baked salmon, asparagus & quinoa", "🐟", 4, 10, 15, ["dinner"], [[2, "lb", "Salmon fillets", "meat"], [2, "bunches", "Asparagus", "produce"], [1, "cups", "Quinoa (dry)", "pantry"], [1, "", "Lemons", "produce"]], "Heat oven to 400°F.\nRoast salmon and asparagus with olive oil, salt, pepper and lemon, 12–15 minutes.\nCook quinoa while it bakes.\nCook salmon the day you buy it."],
    ["tacos", "Turkey taco lettuce wraps", "🌮", 4, 15, 15, ["dinner", "kid-favorite"], [[1.5, "lb", "Ground turkey", "meat"], [1, "heads", "Butter lettuce", "produce"], [1, "bags", "Riced cauliflower (12 oz)", "frozen"], [1, "cans", "Black beans", "pantry"], [2, "", "Avocados", "produce"], [1, "", "Limes", "produce"], [1, "jars", "Salsa", "pantry"], [1, "packets", "Taco seasoning", "pantry"], [1, "cups", "Shredded cheese", "dairy"]], "Brown turkey with taco seasoning.\nWarm cauliflower rice with lime juice.\nBuild wraps with beans, cheese, avocado and salsa."],
    ["pizza", "Friday pizza night", "🍕", 4, 10, 15, ["dinner", "kid-favorite"], [[2, "", "Cauliflower pizza crusts", "frozen"], [1, "jars", "Pizza sauce", "pantry"], [2, "cups", "Mozzarella, shredded", "dairy"], [1, "packs", "Turkey pepperoni", "meat"], [5, "cups", "Spring mix", "produce"], [1, "", "Cucumbers", "produce"]], "Heat oven to 425°F.\nTop crusts with sauce, cheese and pepperoni. Let Levi build his own.\nBake 12–15 minutes. Serve with a big salad."],
    ["lemonchicken", "Sheet-pan lemon-herb chicken", "🍋", 4, 15, 35, ["dinner", "sheet-pan"], [[2, "lb", "Chicken thighs, boneless", "meat"], [2, "crowns", "Broccoli", "produce"], [2, "", "Sweet potatoes", "produce"], [2, "", "Lemons", "produce"]], "Heat oven to 425°F.\nCube sweet potatoes, toss with oil and roast 10 minutes.\nAdd chicken and broccoli with lemon, garlic powder, Italian seasoning, salt and pepper.\nRoast 25 minutes more."],
    ["chili", "Turkey chili", "🌶️", 4, 15, 30, ["dinner", "one-pot"], [[1.5, "lb", "Ground turkey", "meat"], [2, "cans", "Diced tomatoes", "pantry"], [1, "cans", "Kidney beans", "pantry"], [1, "", "Bell peppers", "produce"], [1, "", "Yellow onions", "produce"], [1, "packets", "Chili seasoning", "pantry"], [1, "cups", "Shredded cheese", "dairy"]], "Brown turkey with diced onion and pepper.\nAdd tomatoes, beans, seasoning and 1 cup water. Simmer 25 minutes.\nTop with cheese."],
    ["fajitas", "Steak fajita bowls", "🥩", 4, 15, 15, ["dinner"], [[1.5, "lb", "Flank steak", "meat"], [3, "", "Bell peppers", "produce"], [1, "", "Yellow onions", "produce"], [1, "bags", "Riced cauliflower (12 oz)", "frozen"], [2, "", "Avocados", "produce"], [2, "", "Limes", "produce"], [1, "packets", "Fajita seasoning", "pantry"]], "Sear seasoned steak 4–5 minutes a side. Rest and slice thin.\nCook peppers and onions in the same pan.\nServe over cauliflower rice with mashed avocado and lime."],
    ["greek", "Greek chicken bowls", "🫒", 4, 20, 20, ["dinner"], [[2, "lb", "Chicken breasts", "meat"], [2, "", "Cucumbers", "produce"], [1, "pints", "Cherry tomatoes", "produce"], [0.5, "cups", "Feta", "dairy"], [1, "tubs", "Tzatziki (12 oz)", "dairy"], [1, "", "Red onions", "produce"], [0.5, "cups", "Quinoa (dry)", "pantry"], [1, "", "Lemons", "produce"]], "Toss chicken with olive oil, lemon, garlic powder and Italian seasoning. Bake at 425°F 20 minutes.\nCook quinoa.\nBuild bowls with cucumber, tomato, onion, feta and tzatziki."],
    ["cod", "Crispy cod tacos & slaw", "🐠", 4, 15, 15, ["dinner"], [[1.5, "lb", "Cod fillets", "meat"], [1, "packs", "Low-carb tortillas", "bakery"], [1, "bags", "Coleslaw mix (14 oz)", "produce"], [2, "", "Limes", "produce"], [1, "", "Avocados", "produce"], [0.5, "cups", "Plain Greek yogurt", "dairy"]], "Season cod with chili powder, cumin, salt and pepper. Bake at 425°F 12 minutes.\nToss slaw with yogurt, lime and a pinch of salt.\nFlake fish into warm tortillas. Top with slaw and avocado.\nCook cod the day you buy it."],
    ["pork", "Pork tenderloin, green beans & cauliflower mash", "🥓", 4, 15, 25, ["dinner"], [[2, "lb", "Pork tenderloin", "meat"], [1, "lb", "Green beans", "produce"], [1, "heads", "Cauliflower", "produce"], [3, "tbsp", "Butter", "dairy"]], "Rub pork with oil, paprika, garlic powder, salt and pepper. Sear, then roast at 425°F 18–20 minutes to 145°F.\nSteam cauliflower and mash with butter.\nRoast green beans alongside the pork."],
    ["burgers", "Lettuce-wrap burgers & roasted carrots", "🍔", 4, 10, 25, ["dinner", "kid-favorite"], [[1.5, "lb", "Ground beef 85%", "meat"], [1, "heads", "Butter lettuce", "produce"], [2, "lb", "Carrots", "produce"], [1, "pints", "Cherry tomatoes", "produce"], [4, "slices", "Cheddar slices", "dairy"]], "Roast carrots at 425°F 25 minutes.\nForm 4–5 patties; cook 4 minutes a side. Top with cheddar.\nServe in lettuce with tomatoes."],
    ["bolognese", "Turkey bolognese & zucchini noodles", "🍝", 4, 15, 30, ["dinner"], [[1.5, "lb", "Ground turkey", "meat"], [1, "jars", "Marinara, no sugar added", "pantry"], [4, "", "Zucchini", "produce"], [1, "", "Yellow onions", "produce"], [1, "heads", "Garlic", "produce"], [0.5, "cups", "Parmesan", "dairy"]], "Brown turkey with onion and garlic.\nAdd marinara and simmer 20 minutes.\nSpiralize zucchini and sauté 2 minutes. Top with parmesan."],
    ["salsaverde", "Salsa-verde chicken bowls", "🫑", 4, 5, 25, ["dinner", "instant-pot"], [[2, "lb", "Chicken breasts", "meat"], [1, "jars", "Salsa verde", "pantry"], [1, "bags", "Riced cauliflower (12 oz)", "frozen"], [1, "bunches", "Cilantro", "produce"], [1, "", "Avocados", "produce"], [1, "", "Limes", "produce"]], "Pressure-cook chicken and salsa verde 15 minutes, natural release 10.\nShred. Serve over cilantro-lime cauliflower rice with avocado."],
    ["shrimp", "Shrimp & veggie stir-fry", "🍤", 4, 10, 12, ["dinner", "quick"], [[1.5, "lb", "Shrimp, peeled (frozen)", "frozen"], [2, "bags", "Stir-fry vegetables (16 oz)", "frozen"], [1, "bags", "Riced cauliflower (12 oz)", "frozen"], [1, "bunches", "Green onions", "produce"]], "Thaw shrimp under cold water.\nStir-fry vegetables 5 minutes, add shrimp until pink.\nToss with coconut aminos, garlic powder and ginger. Serve over cauliflower rice."],
    ["sausage", "Chicken sausage, peppers & potatoes", "🌭", 4, 10, 30, ["dinner", "sheet-pan"], [[2, "packs", "Chicken sausage (12 oz)", "meat"], [3, "", "Bell peppers", "produce"], [1, "", "Yellow onions", "produce"], [1.5, "lb", "Baby potatoes", "produce"]], "Heat oven to 425°F.\nHalve potatoes and roast 10 minutes.\nAdd sliced sausage, peppers and onion with oil and Italian seasoning. Roast 20 minutes more."],
    ["ham", "Christmas Eve spiral ham dinner", "🍖", 8, 15, 90, ["dinner", "holiday"], [[1, "", "Spiral ham, half (about 4 lb)", "meat"], [1.5, "lb", "Green beans", "produce"], [3, "", "Sweet potatoes", "produce"]], "Bake ham covered at 325°F about 12 minutes per pound. Glaze with honey and Dijon the last 15 minutes.\nRoast sweet potatoes and green beans.\nLeftovers are Christmas Day lunch."],
    ["turkey", "Christmas roast turkey breast", "🦃", 6, 20, 90, ["dinner", "holiday"], [[3, "lb", "Bone-in turkey breast", "meat"], [1, "heads", "Cauliflower", "produce"], [1.5, "lb", "Brussels sprouts", "produce"], [3, "tbsp", "Butter", "dairy"]], "Rub turkey with butter, salt, pepper and Italian seasoning. Roast at 375°F about 90 minutes to 165°F. Rest 15 minutes.\nRoast halved Brussels sprouts.\nMash steamed cauliflower with butter."],
    // ---------- Snacks ----------
    ["apples", "Apples & peanut butter", "🍎", 4, 3, 0, ["snack", "kid-favorite"], [[4, "", "Apples", "produce"], [4, "tbsp", "Peanut butter", "pantry"]], "Slice and share."],
    ["eggsnack", "Hard-boiled eggs & baby carrots", "🥚", 4, 2, 12, ["snack", "make-ahead"], [[8, "", "Eggs", "dairy"], [1, "lb", "Baby carrots", "produce"]], "Boil 10–12 minutes, ice bath, peel. Keeps 5 days."],
    ["cheese", "String cheese & almonds", "🧀", 4, 1, 0, ["snack"], [[4, "", "String cheese", "dairy"], [0.5, "cups", "Almonds", "pantry"]], "Grab and go."],
    ["hummus", "Hummus & veggies", "🥕", 4, 5, 0, ["snack"], [[0.5, "tubs", "Hummus (10 oz)", "pantry"], [1, "", "Cucumbers", "produce"], [1, "", "Bell peppers", "produce"]], "Slice veggies for dipping."],
    ["bites", "Oat energy bites", "🍪", 8, 15, 0, ["snack", "make-ahead"], [[1, "cups", "Old-fashioned oats", "pantry"], [0.5, "cups", "Peanut butter", "pantry"], [2, "tbsp", "Chia seeds", "pantry"], [2, "tbsp", "Honey", "pantry"]], "Stir oats, peanut butter, chia and 2 tbsp honey. Roll into 16 balls. Chill. Keeps 1 week."],
  ];
  /* Peanut butter appears in tbsp and cups; normalise to tbsp for one grocery line. */
  RECIPES.forEach((r) => r[7].forEach((g) => { if (g[2] === "Peanut butter" && g[1] === "cups") { g[0] *= 16; g[1] = "tbsp"; } }));
  L.BUY["string cheese|"] = [12, "12-pack"];
  L.BUY["cheddar slices|slices"] = [10, "8 oz pack"];
  L.BUY["deli turkey|lb"] = [0.5, "8 oz pack"];

  /* Week template, trip day 0 = Wednesday (shop day) … 6 = Tuesday */
  const BREAKFAST = ["parfait", "muffins", "shake", "pancakes", "scramble", "muffins", "cottage"];
  const SNACK = ["apples", "eggsnack", "cheese", "hummus", "bites", "apples", "cheese"];
  /* Dinners: fish the day of the trip, frozen shrimp later, pizza Fridays. */
  const DINNER = {
    "2026-12-02": "salmon", "2026-12-03": "tacos", "2026-12-04": "pizza", "2026-12-05": "lemonchicken", "2026-12-06": "chili", "2026-12-07": "fajitas", "2026-12-08": "greek",
    "2026-12-09": "cod", "2026-12-10": "pork", "2026-12-11": "pizza", "2026-12-12": "burgers", "2026-12-13": "bolognese", "2026-12-14": "salsaverde", "2026-12-15": "shrimp",
    "2026-12-16": "salmon", "2026-12-17": "sausage", "2026-12-18": "tacos", "2026-12-19": "lemonchicken", "2026-12-20": "chili", "2026-12-21": "greek", "2026-12-22": "fajitas",
    "2026-12-23": "shrimp", "2026-12-24": "ham", "2026-12-25": "turkey", "2026-12-26": "burgers", "2026-12-27": "bolognese", "2026-12-28": "pork", "2026-12-29": "salsaverde",
    "2026-12-30": "cod", "2026-12-31": "pizza",
  };
  const PANTRY = [
    ["Olive oil (16.9 oz)", "pantry"], ["Avocado oil spray", "pantry"], ["Kosher salt", "pantry"], ["Black pepper", "pantry"], ["Garlic powder", "pantry"],
    ["Italian seasoning", "pantry"], ["Smoked paprika", "pantry"], ["Chili powder", "pantry"], ["Ground cumin", "pantry"], ["Ground ginger", "pantry"],
    ["Ground cinnamon", "pantry"], ["Vanilla extract", "pantry"], ["Baking powder", "pantry"], ["Honey", "pantry"], ["Coconut aminos (or low-sodium soy sauce)", "pantry"],
    ["Dijon mustard", "pantry"], ["Avocado-oil mayo", "pantry"], ["Aluminum foil", "household"], ["Parchment paper", "household"], ["Gallon freezer bags", "household"],
  ];

  H.applyMenuPacks = () => {
    /* Levi's daily dog-poop pickup (real chore, not a sample). */
    if (!(Store.meta.packs || {})["chore-poop"]) {
      if (!Store.all("chore", (c) => c.who === "levi" && /poop/i.test(c.title)).length)
        Store.put("chore", { id: "chore_levi_poop", who: "levi", title: "Pick up dog poop", emoji: "💩", freq: "daily", kid: true, stars: 2, order: 17, demo: false, notes: "Backyard, every day. Bags are by the back door." });
      Store.meta.packs = Object.assign({}, Store.meta.packs, { "chore-poop": Date.now() }); Store.save();
    }
    if ((Store.meta.packs || {})[PACK]) return false;
    const rid = (k) => "recipe_m_" + k;
    // 1. Clear Mon Nov 30 → Dec 31 (sample meals included), and old prep for those weeks
    Store.all("plan", (p) => p.date >= "2026-11-30" && p.date <= "2026-12-31").forEach((p) => Store.del(p.id));
    // 2. Recipes
    RECIPES.forEach(([k, name, emoji, serves, prep, cook, tags, ing, steps]) =>
      Store.put("recipe", { id: rid(k), name, emoji, serves, prep, cook, tags, steps, demo: false, ingredients: ing.map(([q, unit, item, aisle]) => ({ q, unit, item, aisle })) }));
    // 3. Plans Dec 2 → Dec 31
    for (let d = U.parse("2026-12-02"); d <= U.parse("2026-12-31"); d = U.addDays(d, 1)) {
      const iso = U.iso(d), i = (d.getDay() - 3 + 7) % 7, prev = U.iso(U.addDays(d, -1));
      const put = (slot, key, extra = {}) => Store.put("plan", Object.assign({ id: `plan_m_${iso}_${slot}`, date: iso, slot, recipe: rid(key), cook: "family", auto: true }, extra));
      if (iso !== "2026-12-02") put("breakfast", iso === "2026-12-25" ? "xmasbake" : BREAKFAST[i]);
      if (iso === "2026-12-02") put("lunch", "wraps"); else put("lunch", DINNER[prev], { leftover: true });
      put("dinner", DINNER[iso], { cook: i % 2 ? "brittney" : "ben" });
      put("snack", SNACK[i]);
    }
    // 4. Prep tasks on each shop day
    ["2026-12-02", "2026-12-09", "2026-12-16", "2026-12-23", "2026-12-30"].forEach((t) => {
      const wk = U.iso(U.monday(U.parse(t))), sat = U.iso(U.addDays(U.parse(t), 3));
      const task = (title, date, mins) => Store.put("prep", { id: `prep_m_${date}_${title.slice(0, 12).replace(/\W/g, "")}`, week: U.iso(U.monday(U.parse(date))), title, date, mins, who: "family" });
      task("Grocery trip, then wash & chop produce", t, 75);
      if (t !== "2026-12-30") {
        task("Bake 2 batches of egg muffins (freeze Monday’s)", t, 35);
        task("Portion & freeze proteins for Sat–Tue dinners", t, 15);
        task("Make oat energy bites", sat, 15);
      }
      if (t === "2026-12-23") task("Assemble Christmas morning egg bake", "2026-12-24", 20);
    });
    // 5. Pantry starter for today’s trip (empty kitchen)
    PANTRY.forEach(([name, cat], i) => Store.put("grocery", { id: "gro_pantry_" + i, name, cat, qty: 1, unit: "", source: "manual", trip: "2026-12-02", got: false }));
    // 6. Weekly shop day + calendar rhythm
    Store.set({ shopDay: 3 });
    Store.put("event", { id: "ev_shop", title: "Grocery trip", emoji: "🛒", date: "2026-12-02", start: "10:00", endTime: "11:15", who: ["family"], category: "meal", recur: { freq: "weekly" } });
    const prep = Store.get("ev_s4");
    if (prep) Store.put("event", Object.assign({}, prep, { title: "Meal prep (after the grocery trip)", date: "2026-12-02", start: "18:30", endTime: "19:30", recur: { freq: "weekly", byDay: [3] }, demo: false }));
    Store.meta.packs = Object.assign({}, Store.meta.packs, { [PACK]: Date.now() });
    Store.save();
    return true;
  };
  /* Wed Dec 2: dinner out after the school program. Salmon comes off this trip; Thursday lunch becomes wraps. */
  const base = H.applyMenuPacks;
  H.applyMenuPacks = () => {
    base();
    if ((Store.meta.packs || {})["dinner-out-2026-12-02"]) return;
    Store.put("recipe", { id: "recipe_m_out", name: "Dinner out", emoji: "🍽️", serves: 4, prep: 0, cook: 0, tags: ["dinner"], ingredients: [], steps: "No cooking tonight. Enjoy!" });
    const d = Store.get("plan_m_2026-12-02_dinner"); if (d) Store.patch(d.id, { recipe: "recipe_m_out", cook: "family", notes: "After the Christmas program" });
    const l = Store.get("plan_m_2026-12-03_lunch"); if (l) Store.patch(l.id, { recipe: "recipe_m_wraps", leftover: false, auto: true });
    /* Salmon moves to next Wednesday (shop day, cooked fresh); cod slides to Dec 30. */
    const w9 = Store.get("plan_m_2026-12-09_dinner"); if (w9) Store.patch(w9.id, { recipe: "recipe_m_salmon" });
    const l10 = Store.get("plan_m_2026-12-10_lunch"); if (l10) Store.patch(l10.id, { recipe: "recipe_m_salmon" });
    /* Program runs 5–7 PM: tonight's meal prep moves to Thursday evening. */
    const prep = Store.get("ev_s4"); if (prep) Store.put("event", Object.assign({}, prep, { except: [...(prep.except || []), "2026-12-02"] }));
    Store.put("event", { id: "ev_prep_1203", title: "Meal prep (moved from Wednesday)", emoji: "🥗", date: "2026-12-03", start: "19:00", endTime: "20:00", who: ["family"], category: "meal" });
    Store.put("prep", { id: "prep_m_2026-12-02_Bake2batche", week: "2026-11-30", title: "Bake 2 batches of egg muffins (freeze Monday’s)", date: "2026-12-03", mins: 35, who: "family" });
    Store.meta.packs = Object.assign({}, Store.meta.packs, { "dinner-out-2026-12-02": Date.now() }); Store.save();
  };
  /* Menu starts Thu Dec 3. Today is free, except egg bites for breakfast.
     Egg bites are the go-to weekday breakfast; weekends keep pancakes and a scramble. */
  const base2 = H.applyMenuPacks;
  H.applyMenuPacks = () => {
    base2();
    if ((Store.meta.packs || {})["eggbites-start-1203"]) return;
    Store.put("recipe", { id: "recipe_m_eggbites", name: "Egg bites", emoji: "🥚", serves: 4, prep: 10, cook: 30, tags: ["breakfast", "make-ahead", "kid-favorite"],
      ingredients: [[8, "", "Eggs", "dairy"], [1, "cups", "Cottage cheese", "dairy"], [0.75, "cups", "Shredded cheese", "dairy"], [1, "cups", "Spinach", "produce"], [0.5, "", "Bell peppers", "produce"], [4, "slices", "Turkey bacon", "meat"]].map(([q, unit, item, aisle]) => ({ q, unit, item, aisle })),
      steps: "Heat oven to 300°F. Set a pan of hot water on the lower rack.\nBlend eggs, cottage cheese, half the cheese, salt and pepper until smooth.\nCook and chop turkey bacon. Divide bacon, spinach and diced pepper into a greased 12-cup muffin tin or silicone mold.\nPour in egg mixture, top with remaining cheese.\nBake 25–30 minutes until just set.\nKeeps 5 days in the fridge or 2 months frozen. Reheat 30–45 seconds.",
      notes: "3 bites per person. Make 2 dozen on prep night." });
    // Today: free day, egg bites only
    Store.all("plan", (p) => p.date === "2026-12-02").forEach((p) => Store.del(p.id));
    Store.put("plan", { id: "plan_m_2026-12-02_breakfast", date: "2026-12-02", slot: "breakfast", recipe: "recipe_m_eggbites", cook: "family", auto: true });
    // Weekday breakfasts Dec 3 → 31 become egg bites (Christmas morning keeps the egg bake)
    Store.all("plan", (p) => p.slot === "breakfast" && p.date >= "2026-12-03" && p.date <= "2026-12-31" && p.date !== "2026-12-25")
      .forEach((p) => { const dw = U.parse(p.date).getDay(); if (dw >= 1 && dw <= 5) Store.patch(p.id, { recipe: "recipe_m_eggbites" }); });
    // Prep: egg bites instead of muffins; nothing scheduled for today except the trip
    Store.all("prep", (t) => t.date === "2026-12-02" && !/grocery/i.test(t.title)).forEach((t) => Store.del(t.id));
    Store.all("prep", (t) => /egg muffins/i.test(t.title)).forEach((t) => Store.patch(t.id, { title: "Bake 2 dozen egg bites", mins: 40 }));
    if (!Store.all("prep", (t) => t.date === "2026-12-03" && /egg bites/i.test(t.title)).length)
      Store.put("prep", { id: "prep_m_eggbites_1203", week: "2026-11-30", title: "Bake 2 dozen egg bites", date: "2026-12-03", mins: 40, who: "family" });
    Store.meta.packs = Object.assign({}, Store.meta.packs, { "eggbites-start-1203": Date.now() }); Store.save();
  };

  /* This week's groceries were already ordered on Fry's (Dec 2). Record it with an exact snapshot of the
     meals, so the hub keeps them as-is and flags anything that changes. Old timestamp: a real record from
     another device (e.g. one with a pickup time) always wins. */
  /* v175: grocery weeks moved from Sunday → Saturday back to pickup day → day before next pickup (Wed → Tue).
     Records saved under a Sunday week start are re-keyed to the pickup week that contains that Sunday's pickup,
     so an order placed for "Sun Dec 13 – Sat Dec 19" (pickup Wed Dec 16) becomes the "Wed Dec 16 – Tue Dec 22" order. */
  const baseWk = H.applyMenuPacks;
  H.applyMenuPacks = () => {
    baseWk && baseWk();
    if ((Store.meta.packs || {})["pickup-weeks-v175"]) return;
    const sd = Store.settings().shopDay ?? 3;
    const isOldStart = (iso) => /^\d{4}-\d{2}-\d{2}$/.test(iso || "") && U.parse(iso).getDay() === 0 && sd !== 0;
    const newStart = (iso) => U.iso(U.addDays(U.parse(iso), sd));                 // Sunday + shop day = that week's pickup
    let moved = 0;
    Object.values(Store.recs).filter((r) => r && !r.deleted).forEach((r) => {
      if (r.kind === "trip" && isOldStart(r.start)) {
        const ns = newStart(r.start), nid = "trip_" + ns;
        if (!Store.get(nid)) {
          /* Keep the exact snapshot of what was ordered: days the old order never covered (e.g. the next Sun–Tue) correctly show "Not in order". */
          Store.put("trip", Object.assign({}, r, { id: nid, start: ns }));
          const ev = Store.get("ev_pickup_" + r.start); if (ev) { Store.put("event", Object.assign({}, ev, { id: "ev_pickup_" + ns })); Store.del(ev.id); }
          moved++;
        }
        Store.del(r.id);
      } else if (r.kind === "gstate" && isOldStart(r.week)) {
        const ns = newStart(r.week), nid = r.id.replace("gp_" + r.week + "_", "gp_" + ns + "_");
        if (nid !== r.id && !Store.get(nid)) Store.put("gstate", Object.assign({}, r, { id: nid, week: ns }));
        if (nid !== r.id) Store.del(r.id);
      } else if (r.kind === "grocery" && isOldStart(r.trip)) {
        Store.patch(r.id, { trip: newStart(r.trip) });
      } else if (r.kind === "prep" && isOldStart(r.week)) {
        Store.patch(r.id, { week: newStart(r.week) });
      }
    });
    Store.meta.packs = Object.assign({}, Store.meta.packs, { "pickup-weeks-v175": Date.now() }); Store.save();
    if (moved) console.info(`Grocery weeks: moved ${moved} order(s) to pickup weeks`);
  };
  const base3 = H.applyMenuPacks;
  H.applyMenuPacks = () => {
    base3();
    if ((Store.meta.packs || {})["ordered-2026-12-02"]) return;
    const have = Store.get("trip_2026-12-02");
    if (have && !have.recipes) Store.patch(have.id, { recipes: L.snapshot("2026-12-02") });
    if (!have) {
      const at = Date.UTC(2026, 11, 2, 19, 0);
      const meals = L.tripMeals("2026-12-02");
      const rec = Store.put("trip", { id: "trip_2026-12-02", start: "2026-12-02", at, by: "ben", meals: meals.map((x) => x.id), recipes: L.snapshot("2026-12-02"), pickupDate: "", pickupTime: "" });
      rec.updatedAt = at; Store.save();
    }
    Store.meta.packs = Object.assign({}, Store.meta.packs, { "ordered-2026-12-02": Date.now() }); Store.save();
  };

  /* Repair: an old bug stamped every completion as done by the device user ("family").
     For chores that belong to one person, credit that person. */
  const base4 = H.applyMenuPacks;
  H.applyMenuPacks = () => {
    base4();
    if ((Store.meta.packs || {})["fix-done-by"]) return;
    Store.all("done", (d) => !d.by || d.by === "family").forEach((d) => { const c = Store.get(d.chore); if (c && c.who && c.who !== "family") Store.patch(d.id, { by: c.who }); });
    Store.meta.packs = Object.assign({}, Store.meta.packs, { "fix-done-by": Date.now() }); Store.save();
  };

  /* Theme nights from next shopping week on (Dec 16+): Taco Tuesday and Friday Pizza Night.
     This week (Dec 9–15) is already ordered, so it stays as bought; Fri Dec 11 is pizza already.
     Only touches dinners that are still the original menu pick, in weeks not ordered yet; holidays win. */
  const base9 = H.applyMenuPacks;
  H.applyMenuPacks = () => {
    base9();
    if ((Store.meta.packs || {})["theme-nights-1216"]) return;
    const SWAP = { "2026-12-18": ["tacos", "pizza"], "2026-12-22": ["fajitas", "tacos"], "2026-12-29": ["salsaverde", "tacos"] };
    Object.entries(SWAP).forEach(([iso, [from, to]]) => {
      const p = Store.get(`plan_m_${iso}_dinner`);
      if (!p || p.recipe !== "recipe_m_" + from || L.tripRec(L.trip(U.parse(iso)).start)) return;
      const before = { ...p };
      Store.patch(p.id, { recipe: "recipe_m_" + to });
      L.syncLeftovers(before, Store.get(p.id));
    });
    Store.meta.packs = Object.assign({}, Store.meta.packs, { "theme-nights-1216": Date.now() }); Store.save();
  };

  /* Oat energy bites was missing honey in its ingredient list (it was only in the steps). */
  const base10 = H.applyMenuPacks;
  H.applyMenuPacks = () => {
    base10();
    if ((Store.meta.packs || {})["bites-honey-1215"]) return;
    const r = Store.get("recipe_m_bites");
    if (r && !(r.ingredients || []).some((g) => /honey/i.test(g.item || ""))) {
      Store.patch(r.id, { ingredients: [...(r.ingredients || []), { q: 2, unit: "tbsp", item: "Honey", aisle: "pantry" }] });
    }
    Store.meta.packs = Object.assign({}, Store.meta.packs, { "bites-honey-1215": Date.now() }); Store.save();
  };
})();
