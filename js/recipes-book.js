/* ==========================================================================
   FAMILY RECIPE BOOK — family recipes + a broad library.
   Each recipe: [key, name, emoji, serves, prep, cook, ease(1 easy·2 medium·3 project),
                 meal tags, diet tags, ingredients [qty, unit, item, aisle], steps (\n), notes, source]
   Diet tags: low-carb · gluten-free · dairy-free · vegetarian · high-protein · kid-friendly
   Loaded per version (pack "book-vN"); family edits and favorites are always kept.
   ========================================================================== */
(function () {
  "use strict";
  const H = window.H, Store = H.Store;
  const PACK = "book-v4";

  const B = [
    /* ---------------- Family recipes ---------------- */
    ["mapletato", "Maple cinnamon sweet potato bake", "🍠", 6, 15, 50, 1, ["side"], ["gluten-free", "vegetarian", "kid-friendly"],
      [[3, "lb", "Sweet potatoes", "produce"], [4, "tbsp", "Butter", "dairy"], [3, "tbsp", "Pure maple syrup", "pantry"], [2, "tbsp", "Light brown sugar", "pantry"], [1, "tsp", "Ground cinnamon", "pantry"], [0.5, "tsp", "Smoked paprika", "pantry"], [1, "tsp", "Kosher salt", "pantry"], [0.25, "tsp", "Black pepper", "pantry"], [0.5, "cups", "Chopped pecans (optional)", "pantry"]],
      "Heat the oven to 400°F. Grease a 9x13 dish or line a sheet pan with parchment.\nPeel the sweet potatoes and cut into 1-inch cubes.\nWhisk the melted butter, maple syrup, brown sugar, cinnamon, paprika, salt and pepper in a large bowl.\nAdd the sweet potatoes and toss until every piece is coated.\nSpread in a single layer. Roast 40 minutes, stirring once halfway.\nSprinkle the pecans on top, stir, and roast 5 more minutes until bubbly.\nRest 5 minutes so the glaze thickens. Serve warm.",
      "Don’t crowd the pan. Use two sheet pans if the potatoes overlap, or they’ll steam instead of caramelize. Savory version: swap the maple, sugar and cinnamon for olive oil, garlic powder and rosemary. Great next to steak.", "Family recipe"],
    ["tetrazzini", "Turkey tetrazzini", "🦃", 8, 20, 25, 2, ["dinner"], ["kid-friendly"],
      [[8, "oz", "Spaghetti", "pantry"], [0.25, "cups", "Dry breadcrumbs", "pantry"], [3, "tbsp", "Butter", "dairy"], [0.75, "cups", "Parmesan", "dairy"], [0.5, "cups", "Yellow onion, chopped", "produce"], [0.25, "cups", "All-purpose flour", "pantry"], [0.25, "tsp", "Kosher salt", "pantry"], [0.125, "tsp", "Ground white pepper", "pantry"], [1, "cans", "Chicken broth (14.5 oz)", "pantry"], [1, "cans", "Evaporated milk (12 oz)", "pantry"], [2, "cups", "Cooked turkey breast, chopped", "meat"], [2, "cans", "Sliced mushrooms (4 oz)", "pantry"], [1, "cups", "Frozen peas", "frozen"], [2, "tbsp", "Dry sherry", "pantry"]],
      "Heat the oven to 350°F. Grease a 9x13 baking dish.\nCook the spaghetti, drain and keep warm.\nMix the breadcrumbs with 2 tbsp melted butter, then stir in ¼ cup Parmesan. Set aside for the topping.\nMelt the remaining butter in a saucepan over medium heat. Cook the onion 1–2 minutes until tender.\nStir in the flour, salt and white pepper. Cook 1 minute, stirring.\nTake off the heat and slowly stir in the broth. Bring to a boil, stirring constantly.\nStir in the evaporated milk and the remaining Parmesan. Cook on low until the cheese melts.\nTake off the heat. Stir in the turkey, drained mushrooms, thawed peas and sherry.\nMix the pasta and sauce, pour into the dish and sprinkle the breadcrumb topping over it.\nBake 20–25 minutes until the top is lightly browned. Serve right away.",
      "Perfect for leftover holiday turkey. Rotisserie chicken works too. Leave out the sherry if you like; add 2 tbsp more broth.", "Family recipe (newspaper clipping)"],
    ["sausagecups", "Sausage cups", "🧁", 12, 15, 15, 1, ["snack", "breakfast"], ["kid-friendly", "high-protein"],
      [[1, "lb", "Breakfast sausage", "meat"], [1, "packs", "Wonton wrappers (16 oz)", "produce"], [1, "cups", "Shredded Monterey Jack", "dairy"], [1, "cups", "Shredded cheddar", "dairy"], [0.5, "cups", "Ranch dressing", "pantry"]],
      "Heat the oven to 350°F.\nBrown the sausage and drain the fat.\nPress a wonton wrapper into each muffin cup. Bake 5 minutes, then let cool slightly.\nMix the sausage, both cheeses and the ranch.\nSpoon the filling into the wrapper cups.\nBake 10 minutes until bubbly and golden.",
      "Makes about 24. Great for game day or a party tray. Wonton wrappers are usually in the produce section near the tofu.", "Family recipe card"],

    /* ---------------- Added from family cookbooks & favorite sites ---------------- */
    ["congee", "White rice congee", "🍚", 6, 10, 45, 1, ["breakfast", "soup"], ["gluten-free", "dairy-free", "vegetarian"],
      [[1.5, "cups", "White jasmine rice", "pantry"], [0.5, "cups", "White sticky (glutinous) rice", "pantry"]],
      "Rinse the rice in a bowl of water, swirl and drain. Repeat until the water runs clear. (Soak overnight if you remember. It cooks softer.)\nStovetop: put the rice and 4 cups water in a medium pot. Bring to a boil over high heat.\nTurn down to a simmer and cook about 45 minutes, stirring often, until the grains open and turn creamy.\nCheck the water as it cooks. If it gets thick or dry, stir in another cup.\nRice-cooker option: cook the rice as usual, then simmer it covered with 4 cups water for 45 minutes, stirring often.\nServe hot.",
      "Congee loves water, so add more any time it thickens. No sticky rice? Use 3½ cups jasmine rice in total. Keeps 5 days in the fridge, or freeze 3-cup portions in quart bags for up to 3 months. Toppings are on page 156 of the book.", "The First Forty Days (p. 155)"],
    ["oatcongee", "Oats & chia congee", "🥣", 6, 5, 30, 1, ["breakfast"], ["vegetarian", "kid-friendly"],
      [[2, "cups", "Old-fashioned oats", "pantry"], [1.5, "cups", "Steel-cut oats", "pantry"], [1, "", "Fresh ginger (1-inch knob)", "produce"], [0.25, "cups", "Chia seeds", "pantry"], [0.5, "cups", "Quinoa flakes (optional)", "pantry"], [1, "cups", "Milk (or coconut or nut milk)", "dairy"], [2, "tbsp", "Butter or coconut oil", "dairy"], [0.25, "cups", "Pure maple syrup", "pantry"], [1, "cups", "Berries (optional)", "produce"], [0.25, "cups", "Chopped almonds (optional)", "pantry"]],
      "Bring 4½ cups water to a boil (add ½ cup more if using quinoa flakes).\nAdd both oats, the peeled and halved ginger, and a pinch of salt.\nCook on medium, lid three-quarters on, for 10 minutes.\nTurn to low and simmer 15 more minutes, adding water if it gets thick. Watch that it doesn’t boil over.\nStir in the chia and quinoa flakes for the last 15 minutes of cooking.\nWhen it’s soft and creamy, remove the ginger. Serve warm with milk, butter or coconut oil, maple syrup, fruit and almonds.",
      "Soak the oats overnight with a squeeze of lemon and a pinch of salt for easier digestion and a faster cook. To freeze: portion ½ cup into greased muffin tins, freeze 4–5 hours, pop out into a big bag, and reheat 1–2 with a splash of milk. Great for nursing moms.", "The First Forty Days (p. 163)"],
    ["sausagestew", "Hearty sausage stew", "🍲", 8, 20, 120, 2, ["dinner", "soup"], ["dairy-free", "high-protein"],
      [[0.25, "cups", "Avocado or olive oil", "pantry"], [0.5, "", "Yellow onion", "produce"], [6, "", "Tomatoes (or 1 can whole tomatoes)", "produce"], [6, "", "Small red potatoes", "produce"], [2, "cups", "Mushrooms", "produce"], [8, "cups", "Chicken broth", "pantry"], [4, "tbsp", "Tomato paste", "pantry"], [4, "", "Garlic cloves", "produce"], [1, "lb", "Sausage (Italian, chorizo or chicken)", "meat"], [1, "cups", "Israeli couscous (or millet)", "pantry"], [1, "bunches", "Swiss chard or spinach", "produce"]],
      "Warm the oil with a pinch of salt in a large pot over medium-low heat.\nAdd the chopped onion and cook 5 minutes until it starts to brown.\nAdd the quartered tomatoes and cubed potatoes. Cook 3 minutes, stirring so the potatoes don’t stick.\nAdd the quartered mushrooms and cook 10 minutes, stirring now and then.\nAdd the broth, tomato paste and garlic (plus a Parmesan rind if you have one). Cover and cook on low for 1½ hours.\nFor the last 15–20 minutes, add the sausage in 2-inch pieces and the couscous (or millet). Cover and cook.\nStir in the chopped greens until wilted. Season with salt and pepper and serve hot.",
      "Use any sausage you like; a spicy one adds a warming kick. Serve over extra couscous or millet. Keeps 5 days in the fridge or 3 months frozen. A Parmesan rind adds depth (leave it out to keep it dairy-free).", "The First Forty Days (p. 148)"],
    ["kabocha", "Creamy kabocha & red lentil soup", "🎃", 8, 15, 65, 1, ["dinner", "lunch", "soup"], ["vegetarian", "dairy-free", "gluten-free"],
      [[3, "tbsp", "Sesame or coconut oil", "pantry"], [0.5, "", "Yellow onion", "produce"], [0.5, "", "Shallot", "produce"], [1, "", "Kabocha squash (or butternut)", "produce"], [1, "tsp", "Ground cumin", "pantry"], [1, "tbsp", "Curry powder", "pantry"], [8, "cups", "Vegetable broth", "pantry"], [2, "cups", "Red lentils", "pantry"], [2, "tsp", "Tamari or coconut aminos", "pantry"], [2, "tbsp", "Nutritional yeast (optional)", "pantry"]],
      "Warm the oil in a large pot over medium heat. Add the chopped onion and shallot and brown lightly, about 5 minutes.\nAdd the peeled, cubed squash, cumin and curry powder. Sauté 5 more minutes.\nTurn to medium-low, add the broth and bring to a boil. Cover, turn to low and cook 40 minutes.\nAdd the lentils and cook 10–15 minutes more, until the lentils and squash are tender.\nCool slightly, then blend until creamy (or leave it a little chunky). A hand blender works right in the pot.\nSeason with tamari and nutritional yeast to taste.",
      "Kabocha is easier to peel if you microwave it for 2–3 minutes first. Keeps 5 days in the fridge or 3 months frozen. Comforting on hard days.", "The First Forty Days"],
    ["chickensoup", "Ultimate chicken soup", "🍗", 4, 10, 20, 1, ["dinner", "lunch", "soup"], ["gluten-free", "dairy-free", "high-protein"],
      [[2, "tbsp", "Olive oil", "pantry"], [4, "", "Carrots", "produce"], [3, "", "Parsnips", "produce"], [3, "", "Celery stalks", "produce"], [0.5, "", "Yellow onion", "produce"], [1, "", "Leek", "produce"], [4, "", "Garlic cloves", "produce"], [1, "lb", "Chicken breast", "meat"], [1, "packs", "Fresh thyme", "produce"], [1, "packs", "Fresh tarragon", "produce"], [1, "", "Bay leaf", "pantry"], [5, "cups", "Low-sodium chicken broth", "pantry"], [1, "bunches", "Parsley", "produce"]],
      "Heat the oil in a large pot over medium heat. Add the sliced carrots, parsnips, celery, leek and onion. Cook 4–5 minutes, stirring often.\nAdd the garlic, 1 tsp salt and ½ tsp pepper. Stir 1 minute.\nAdd 2 sprigs each of thyme and tarragon, the bay leaf, the whole chicken breasts and the broth.\nBring to a boil, turn to low, cover and simmer 15 minutes until the chicken reaches 165°F.\nLift out the chicken, shred it with two forks and return it to the pot for 1–2 minutes.\nRemove the herb sprigs and bay leaf. Stir in chopped parsley and serve.",
      "No parsnips? Use potatoes or sweet potatoes (cook a few minutes longer). Rotisserie chicken works too; add it at the end. Dried herbs: start with ½ tsp each. Keeps 4–5 days or 3 months frozen.", "Downshiftology (Lisa Bryan)"],
    ["sliders", "Cheeseburger sliders", "🍔", 12, 8, 22, 1, ["dinner", "lunch", "snack"], ["kid-friendly", "high-protein"],
      [[2, "lb", "Lean ground beef (90/10)", "meat"], [0.5, "tbsp", "Olive oil", "pantry"], [1, "tsp", "Kosher salt", "pantry"], [1, "tsp", "Black pepper", "pantry"], [1, "tsp", "Garlic powder", "pantry"], [0.5, "", "Yellow onion", "produce"], [0.25, "cups", "Mayonnaise", "pantry"], [8, "slices", "Cheddar slices", "dairy"], [6, "oz", "Shredded cheddar", "dairy"], [24, "", "Hawaiian dinner rolls", "bakery"], [2, "tbsp", "Butter", "dairy"], [1, "tbsp", "Sesame seeds", "pantry"]],
      "Heat the oven to 350°F. Butter a rimmed baking sheet.\nHeat the oil in a large skillet over medium-high. Add the finely diced onion, then the beef. Season with salt, pepper and garlic powder.\nCook, breaking up the beef, just until cooked through. Spoon off the extra fat.\nStir the mayo into the beef.\nSlice the rolls in half as one slab. Set the bottoms on the pan and cover with the cheese slices.\nSpread the beef evenly on top, squaring the edges with a spatula. Cover with the shredded cheddar.\nPut the roll tops on. Brush with melted butter and sprinkle with sesame seeds right away.\nBake uncovered 12–15 minutes until the cheese melts and the tops are golden.",
      "Makes 24 sliders (feeds about 12, or halve it for the family with the same bake time). Spoon off the fat so the buns don’t get soggy. Make ahead: assemble up to a day early, refrigerate, and add about 3 minutes to the bake. Reheat single sliders 15–20 seconds in the microwave. Great with pickles and potato wedges. No mayo? Greek yogurt works.", "Natasha’s Kitchen"],
    /* ---------------- Breakfast ---------------- */
    ["overnightoats", "Overnight oats", "🥣", 4, 10, 0, 1, ["breakfast"], ["vegetarian", "kid-friendly"],
      [[2, "cups", "Old-fashioned oats", "pantry"], [2, "cups", "Milk", "dairy"], [1, "cups", "Plain Greek yogurt", "dairy"], [2, "tbsp", "Chia seeds", "pantry"], [2, "tbsp", "Pure maple syrup", "pantry"], [2, "cups", "Berries", "produce"]],
      "Stir the oats, milk, yogurt, chia and maple syrup together.\nDivide into 4 jars and refrigerate overnight.\nTop with berries in the morning.", "Keeps 4 days in the fridge. Add a spoon of peanut butter for staying power.", ""],
    ["frittata", "Veggie & feta frittata", "🍳", 6, 10, 25, 1, ["breakfast", "dinner"], ["low-carb", "gluten-free", "vegetarian", "high-protein"],
      [[10, "", "Eggs", "dairy"], [0.5, "cups", "Milk", "dairy"], [2, "cups", "Spinach", "produce"], [1, "", "Bell peppers", "produce"], [0.5, "", "Yellow onion", "produce"], [0.5, "cups", "Feta", "dairy"], [1, "tbsp", "Olive oil", "pantry"]],
      "Heat the oven to 375°F.\nSauté the onion and pepper in oil in an oven-safe skillet for 5 minutes. Add the spinach until wilted.\nWhisk the eggs, milk, salt and pepper. Pour over the veggies and sprinkle with feta.\nCook on the stove 3 minutes, then bake 15–18 minutes until set in the center.", "Slices reheat well for weekday breakfasts.", ""],
    ["bananapancakes", "Banana oat blender pancakes", "🥞", 4, 5, 15, 1, ["breakfast"], ["gluten-free", "vegetarian", "kid-friendly"],
      [[2, "", "Bananas", "produce"], [2, "", "Eggs", "dairy"], [1.5, "cups", "Old-fashioned oats", "pantry"], [0.75, "cups", "Milk", "dairy"], [1, "tsp", "Baking powder", "pantry"], [1, "tsp", "Ground cinnamon", "pantry"]],
      "Blend everything until smooth. Let sit 5 minutes to thicken.\nCook ¼-cup scoops on a buttered pan over medium heat, 2 minutes per side.", "Use certified gluten-free oats if needed.", ""],
    ["breakfastburritos", "Freezer breakfast burritos", "🌯", 8, 25, 15, 2, ["breakfast"], ["high-protein", "kid-friendly"],
      [[12, "", "Eggs", "dairy"], [1, "lb", "Breakfast sausage", "meat"], [1, "bags", "Frozen diced hash browns", "frozen"], [1.5, "cups", "Shredded cheddar", "dairy"], [8, "", "Large flour tortillas", "bakery"], [1, "jars", "Salsa", "pantry"]],
      "Brown the sausage. Cook the hash browns until crisp.\nScramble the eggs softly.\nFill each tortilla with eggs, sausage, potatoes and cheese. Roll tightly.\nWrap each in foil and freeze. Reheat from frozen: microwave 2 minutes (no foil), or bake at 375°F for 25 minutes in foil.", "A month of grab-and-go breakfasts in one session.", ""],
    ["chiapudding", "Coconut chia pudding", "🥥", 4, 5, 0, 1, ["breakfast", "snack"], ["dairy-free", "gluten-free", "vegetarian"],
      [[0.5, "cups", "Chia seeds", "pantry"], [1, "cans", "Coconut milk (13.5 oz)", "pantry"], [1, "cups", "Unsweetened almond milk", "dairy"], [2, "tbsp", "Pure maple syrup", "pantry"], [1, "tsp", "Vanilla extract", "pantry"], [1, "cups", "Mango or berries", "produce"]],
      "Whisk everything except the fruit. Wait 5 minutes and whisk again.\nRefrigerate at least 4 hours. Top with fruit.", "", ""],
    ["frenchtoastbake", "Overnight French toast bake", "🍞", 8, 15, 45, 2, ["breakfast"], ["vegetarian", "kid-friendly"],
      [[1, "loaves", "Brioche or challah", "bakery"], [8, "", "Eggs", "dairy"], [2, "cups", "Milk", "dairy"], [0.5, "cups", "Pure maple syrup", "pantry"], [1, "tbsp", "Vanilla extract", "pantry"], [2, "tsp", "Ground cinnamon", "pantry"], [2, "tbsp", "Butter", "dairy"]],
      "Cube the bread and spread in a buttered 9x13 dish.\nWhisk the eggs, milk, maple, vanilla and cinnamon. Pour over the bread and press down.\nCover and refrigerate overnight.\nBake uncovered at 350°F for 45 minutes until puffed and golden.", "A holiday-morning favorite.", ""],

    /* ---------------- Quick dinners (30 min or less) ---------------- */
    ["chickenquesadillas", "Chicken quesadillas", "🫓", 4, 10, 10, 1, ["dinner", "lunch"], ["kid-friendly", "high-protein"],
      [[3, "cups", "Rotisserie chicken, shredded", "meat"], [2, "cups", "Shredded Mexican cheese", "dairy"], [8, "", "Flour tortillas", "bakery"], [1, "cans", "Black beans", "pantry"], [1, "jars", "Salsa", "pantry"], [1, "", "Avocado", "produce"]],
      "Layer chicken, beans and cheese on half of each tortilla and fold.\nCook in a dry skillet over medium heat 2–3 minutes per side until crisp and melty.\nCut into wedges. Serve with salsa and sliced avocado.", "", ""],
    ["teriyakisalmon", "Sheet-pan teriyaki salmon & broccoli", "🐟", 4, 10, 15, 1, ["dinner"], ["dairy-free", "high-protein"],
      [[1.5, "lb", "Salmon fillets", "meat"], [2, "crowns", "Broccoli", "produce"], [0.5, "cups", "Teriyaki sauce", "pantry"], [1, "tbsp", "Sesame seeds", "pantry"], [2, "tbsp", "Avocado oil", "pantry"]],
      "Heat the oven to 425°F.\nToss the broccoli with oil, salt and pepper on a sheet pan. Roast 5 minutes.\nAdd the salmon, brush with teriyaki and roast 10–12 minutes.\nSprinkle with sesame seeds.", "Use coconut aminos for gluten-free.", ""],
    ["shrimptacos", "Garlic-lime shrimp tacos", "🌮", 4, 15, 8, 1, ["dinner"], ["dairy-free", "high-protein"],
      [[1.5, "lb", "Shrimp, peeled", "meat"], [3, "", "Garlic cloves", "produce"], [2, "", "Limes", "produce"], [1, "tsp", "Chili powder", "pantry"], [8, "", "Corn tortillas", "bakery"], [1, "bags", "Coleslaw mix", "produce"], [1, "", "Avocado", "produce"]],
      "Toss the shrimp with garlic, chili powder, salt and the juice of 1 lime.\nSear in a hot skillet 2 minutes per side.\nWarm the tortillas. Fill with slaw, shrimp and avocado, plus a squeeze of lime.", "Corn tortillas keep it gluten-free.", ""],
    ["beefbroccoli", "Beef & broccoli", "🥦", 4, 15, 12, 2, ["dinner"], ["dairy-free", "high-protein"],
      [[1.5, "lb", "Flank steak", "meat"], [2, "crowns", "Broccoli", "produce"], [0.5, "cups", "Low-sodium soy sauce", "pantry"], [2, "tbsp", "Honey", "pantry"], [1, "tbsp", "Cornstarch", "pantry"], [3, "", "Garlic cloves", "produce"], [1, "tbsp", "Fresh ginger", "produce"]],
      "Slice the steak thin against the grain. Toss with 1 tbsp cornstarch.\nWhisk the soy, honey, garlic, ginger and ¼ cup water.\nSear the beef in batches in a hot oiled pan. Remove.\nStir-fry the broccoli 4 minutes, add the sauce and beef, and toss until glossy.", "Serve over rice or cauliflower rice.", ""],
    ["pestochicken", "Pesto chicken & cherry tomatoes", "🍝", 4, 10, 20, 1, ["dinner"], ["low-carb", "gluten-free", "high-protein"],
      [[2, "lb", "Chicken breast", "meat"], [0.5, "cups", "Basil pesto", "pantry"], [2, "pints", "Cherry tomatoes", "produce"], [1, "cups", "Mozzarella, shredded", "dairy"]],
      "Heat the oven to 400°F.\nPlace the chicken in a baking dish, spread with pesto and scatter the tomatoes around it.\nBake 18–20 minutes. Top with mozzarella and bake 3 more minutes.", "", ""],
    ["eggfriedrice", "Veggie egg fried rice", "🍚", 4, 10, 10, 1, ["dinner", "lunch"], ["vegetarian", "dairy-free", "kid-friendly"],
      [[4, "cups", "Cooked rice (day-old)", "pantry"], [4, "", "Eggs", "dairy"], [2, "cups", "Frozen peas & carrots", "frozen"], [3, "", "Green onions", "produce"], [3, "tbsp", "Low-sodium soy sauce", "pantry"], [1, "tbsp", "Sesame oil", "pantry"]],
      "Scramble the eggs in a hot oiled pan. Remove.\nStir-fry the peas and carrots 3 minutes.\nAdd the rice and spread it out to crisp, 3–4 minutes.\nAdd the soy, sesame oil, eggs and green onions. Toss.", "Add leftover chicken or shrimp for more protein.", ""],
    ["chickencaesarwraps", "Chicken Caesar wraps", "🥗", 4, 15, 0, 1, ["lunch", "dinner"], ["high-protein", "kid-friendly"],
      [[3, "cups", "Rotisserie chicken, shredded", "meat"], [1, "heads", "Romaine", "produce"], [0.5, "cups", "Caesar dressing", "pantry"], [0.5, "cups", "Parmesan", "dairy"], [4, "", "Large flour tortillas", "bakery"]],
      "Chop the romaine. Toss with the chicken, dressing and Parmesan.\nRoll up tightly in the tortillas and cut in half.", "", ""],
    ["blackbeansoup", "15-minute black bean soup", "🫘", 4, 5, 15, 1, ["dinner", "lunch", "soup"], ["vegetarian", "gluten-free", "dairy-free"],
      [[3, "cans", "Black beans", "pantry"], [1, "jars", "Salsa", "pantry"], [2, "cups", "Vegetable broth", "pantry"], [1, "tsp", "Ground cumin", "pantry"], [1, "", "Limes", "produce"]],
      "Simmer the beans (with their liquid), salsa, broth and cumin for 10 minutes.\nBlend half the soup and stir it back in.\nFinish with lime juice. Top with avocado or sour cream.", "", ""],
    ["turkeyburgerbowls", "Turkey burger bowls", "🍔", 4, 10, 15, 1, ["dinner"], ["low-carb", "gluten-free", "high-protein"],
      [[1.5, "lb", "Ground turkey", "meat"], [1, "heads", "Romaine", "produce"], [2, "", "Tomatoes", "produce"], [1, "", "Red onion", "produce"], [1, "cups", "Shredded cheddar", "dairy"], [0.5, "cups", "Pickles, chopped", "pantry"]],
      "Brown the turkey with salt, pepper and garlic powder. Break it into crumbles.\nBuild bowls: chopped romaine, turkey, tomato, onion, pickles and cheese.\nDrizzle with ketchup-mustard or burger sauce.", "", ""],

    /* ---------------- Sheet pan & one pot ---------------- */
    ["sheetpanfajitas", "Sheet-pan chicken fajitas", "🫑", 4, 15, 20, 1, ["dinner"], ["dairy-free", "gluten-free", "high-protein"],
      [[2, "lb", "Chicken breast", "meat"], [3, "", "Bell peppers", "produce"], [1, "", "Yellow onion", "produce"], [2, "tbsp", "Fajita seasoning", "pantry"], [2, "tbsp", "Olive oil", "pantry"], [8, "", "Corn tortillas", "bakery"]],
      "Heat the oven to 425°F.\nSlice the chicken, peppers and onion into strips. Toss with oil and seasoning on a sheet pan.\nRoast 20 minutes, tossing once.\nServe in warm tortillas.", "", ""],
    ["sausageveg", "Sausage & veggie sheet pan", "🌭", 4, 10, 25, 1, ["dinner"], ["gluten-free", "dairy-free", "low-carb"],
      [[2, "packs", "Smoked sausage (12 oz)", "meat"], [2, "crowns", "Broccoli", "produce"], [2, "", "Zucchini", "produce"], [1, "", "Red onion", "produce"], [2, "tbsp", "Olive oil", "pantry"], [1, "tsp", "Italian seasoning", "pantry"]],
      "Heat the oven to 425°F.\nSlice everything into bite-size pieces. Toss with oil and seasoning.\nRoast 25 minutes, stirring once.", "", ""],
    ["chickenpotpie", "Skillet chicken pot pie", "🥧", 6, 20, 25, 2, ["dinner"], ["kid-friendly"],
      [[3, "cups", "Rotisserie chicken, shredded", "meat"], [1, "bags", "Frozen mixed vegetables", "frozen"], [3, "tbsp", "Butter", "dairy"], [0.33, "cups", "All-purpose flour", "pantry"], [2, "cups", "Chicken broth", "pantry"], [0.5, "cups", "Milk", "dairy"], [1, "", "Refrigerated pie crust", "dairy"]],
      "Heat the oven to 400°F.\nMelt the butter in an oven-safe skillet, stir in the flour and cook 1 minute.\nWhisk in the broth and milk and simmer until thick. Add the chicken and veggies with salt and pepper.\nLay the crust on top, cut a few slits, and bake 25 minutes until golden.", "Ultimate comfort food.", ""],
    ["lemonorzo", "Lemon chicken orzo soup", "🍋", 6, 15, 25, 1, ["dinner", "lunch", "soup"], ["dairy-free", "high-protein"],
      [[1.5, "lb", "Chicken breast", "meat"], [1, "cups", "Orzo", "pantry"], [8, "cups", "Chicken broth", "pantry"], [3, "", "Carrots", "produce"], [3, "", "Celery stalks", "produce"], [1, "", "Yellow onion", "produce"], [2, "", "Lemons", "produce"], [2, "cups", "Spinach", "produce"]],
      "Sauté the diced onion, carrot and celery in oil for 5 minutes.\nAdd the broth and whole chicken breasts. Simmer 15 minutes. Remove the chicken and shred it.\nAdd the orzo and cook 8 minutes. Stir in the chicken, spinach, lemon juice and zest.", "Great when someone’s under the weather.", ""],
    ["chili2", "Classic beef chili", "🌶️", 8, 15, 45, 1, ["dinner", "soup"], ["gluten-free", "dairy-free", "high-protein"],
      [[2, "lb", "Ground beef", "meat"], [2, "cans", "Kidney beans", "pantry"], [2, "cans", "Diced tomatoes", "pantry"], [1, "cans", "Tomato sauce", "pantry"], [1, "", "Yellow onion", "produce"], [3, "tbsp", "Chili powder", "pantry"], [1, "tbsp", "Ground cumin", "pantry"]],
      "Brown the beef and onion. Drain.\nAdd everything else plus 1 cup water. Simmer 30–45 minutes, stirring now and then.", "Freezes beautifully.", ""],
    ["onepotpasta", "One-pot tomato basil pasta", "🍅", 4, 5, 15, 1, ["dinner"], ["vegetarian", "kid-friendly"],
      [[12, "oz", "Linguine", "pantry"], [1, "pints", "Cherry tomatoes", "produce"], [1, "", "Yellow onion", "produce"], [4, "", "Garlic cloves", "produce"], [4.5, "cups", "Vegetable broth", "pantry"], [1, "bunches", "Fresh basil", "produce"], [0.5, "cups", "Parmesan", "dairy"]],
      "Put the pasta, halved tomatoes, sliced onion, garlic and broth in a wide pot.\nBoil, stirring often, about 10 minutes until the pasta is done and the liquid is mostly gone.\nStir in the basil and Parmesan.", "", ""],
    ["jambalaya", "Chicken & sausage jambalaya", "🍲", 6, 15, 30, 2, ["dinner"], ["dairy-free", "gluten-free"],
      [[1, "lb", "Chicken thighs, boneless", "meat"], [1, "packs", "Andouille sausage (12 oz)", "meat"], [1.5, "cups", "Long-grain rice", "pantry"], [1, "cans", "Diced tomatoes", "pantry"], [3, "cups", "Chicken broth", "pantry"], [1, "", "Bell peppers", "produce"], [1, "", "Yellow onion", "produce"], [2, "tbsp", "Cajun seasoning", "pantry"]],
      "Brown the sausage and cubed chicken in a large pot. Remove.\nSauté the onion and pepper 5 minutes.\nAdd the rice, tomatoes, broth, seasoning and meat. Cover and simmer 20 minutes until the rice is tender.", "", ""],

    /* ---------------- Slow cooker & Instant Pot ---------------- */
    ["pulledpork", "Slow-cooker pulled pork", "🐖", 10, 15, 480, 1, ["dinner"], ["gluten-free", "dairy-free", "high-protein"],
      [[4, "lb", "Pork shoulder", "meat"], [1, "cups", "BBQ sauce", "pantry"], [0.5, "cups", "Apple cider vinegar", "pantry"], [2, "tbsp", "Brown sugar", "pantry"], [1, "tbsp", "Smoked paprika", "pantry"], [10, "", "Brioche buns", "bakery"]],
      "Rub the pork with paprika, brown sugar, salt and pepper.\nAdd it to the slow cooker with the vinegar. Cook on low 8 hours.\nShred, stir in the BBQ sauce, and pile onto buns.", "Leftovers make great tacos or nachos.", ""],
    ["salsachicken", "Slow-cooker salsa chicken", "🫙", 6, 5, 240, 1, ["dinner"], ["low-carb", "gluten-free", "dairy-free", "high-protein"],
      [[2, "lb", "Chicken breast", "meat"], [1, "jars", "Salsa (16 oz)", "pantry"], [1, "packets", "Taco seasoning", "pantry"]],
      "Put everything in the slow cooker. Cook on low 4 hours or high 2½.\nShred with two forks.", "Use for burrito bowls, tacos, lettuce wraps or salads.", ""],
    ["beefstew", "Slow-cooker beef stew", "🥘", 6, 20, 480, 2, ["dinner", "soup"], ["dairy-free", "high-protein"],
      [[2, "lb", "Beef chuck, cubed", "meat"], [1.5, "lb", "Yukon gold potatoes", "produce"], [4, "", "Carrots", "produce"], [1, "", "Yellow onion", "produce"], [3, "cups", "Beef broth", "pantry"], [2, "tbsp", "Tomato paste", "pantry"], [3, "tbsp", "All-purpose flour", "pantry"]],
      "Toss the beef with flour, salt and pepper. Brown in batches (optional, but more flavor).\nAdd everything to the slow cooker. Cook on low 8 hours.", "", ""],
    ["butterchicken", "Instant Pot butter chicken", "🍛", 6, 10, 15, 2, ["dinner"], ["gluten-free", "high-protein", "kid-friendly"],
      [[2, "lb", "Chicken thighs, boneless", "meat"], [1, "cans", "Tomato sauce (15 oz)", "pantry"], [0.5, "cups", "Heavy cream", "dairy"], [4, "tbsp", "Butter", "dairy"], [2, "tbsp", "Garam masala", "pantry"], [4, "", "Garlic cloves", "produce"], [1, "tbsp", "Fresh ginger", "produce"]],
      "Put the cubed chicken, tomato sauce, garlic, ginger, garam masala and salt in the Instant Pot.\nPressure cook on high 8 minutes. Quick release.\nStir in the butter and cream. Serve over rice.", "", ""],
    ["chickentortillasoup", "Chicken tortilla soup", "🍲", 6, 10, 25, 1, ["dinner", "lunch", "soup"], ["gluten-free", "dairy-free", "high-protein"],
      [[1.5, "lb", "Chicken breast", "meat"], [1, "cans", "Black beans", "pantry"], [1, "cans", "Fire-roasted tomatoes", "pantry"], [1, "cups", "Frozen corn", "frozen"], [6, "cups", "Chicken broth", "pantry"], [1, "packets", "Taco seasoning", "pantry"], [1, "", "Limes", "produce"]],
      "Simmer everything except the lime for 20 minutes (or Instant Pot on high for 10).\nShred the chicken and return it to the pot. Add lime juice.\nTop with crushed tortilla chips, avocado and cheese.", "", ""],

    /* ---------------- Low-carb ---------------- */
    ["zoodlesmeatballs", "Turkey meatballs & zucchini noodles", "🍝", 4, 20, 25, 2, ["dinner"], ["low-carb", "gluten-free", "high-protein"],
      [[1.5, "lb", "Ground turkey", "meat"], [1, "", "Eggs", "dairy"], [0.5, "cups", "Parmesan", "dairy"], [1, "jars", "Marinara sauce", "pantry"], [4, "", "Zucchini", "produce"], [1, "tsp", "Italian seasoning", "pantry"]],
      "Heat the oven to 400°F. Mix the turkey, egg, Parmesan and seasoning. Roll into 1½-inch balls.\nBake 18 minutes.\nWarm the marinara and add the meatballs. Spiralize the zucchini and sauté 2 minutes.\nServe the meatballs and sauce over the zoodles.", "", ""],
    ["cauliflowermac", "Cauliflower mac & cheese", "🧀", 6, 10, 25, 1, ["side", "dinner"], ["low-carb", "gluten-free", "vegetarian"],
      [[2, "heads", "Cauliflower", "produce"], [4, "oz", "Cream cheese", "dairy"], [0.5, "cups", "Heavy cream", "dairy"], [2, "cups", "Shredded cheddar", "dairy"], [1, "tsp", "Dijon mustard", "pantry"]],
      "Heat the oven to 375°F. Steam the florets 6 minutes and drain well.\nMelt the cream cheese, cream, 1½ cups cheddar and the mustard into a sauce.\nToss with the cauliflower, top with the remaining cheese, and bake 20 minutes.", "", ""],
    ["lettucewrapsasian", "Asian chicken lettuce wraps", "🥬", 4, 15, 10, 1, ["dinner", "lunch"], ["low-carb", "dairy-free", "high-protein"],
      [[1.5, "lb", "Ground chicken", "meat"], [1, "heads", "Butter lettuce", "produce"], [1, "cans", "Water chestnuts", "pantry"], [3, "tbsp", "Hoisin sauce", "pantry"], [2, "tbsp", "Low-sodium soy sauce", "pantry"], [3, "", "Green onions", "produce"]],
      "Brown the chicken. Add the chopped water chestnuts, hoisin, soy and green onions.\nSpoon into lettuce cups.", "", ""],
    ["steakfajitasalad", "Steak salad with chimichurri", "🥩", 4, 15, 12, 2, ["dinner"], ["low-carb", "gluten-free", "dairy-free", "high-protein"],
      [[1.5, "lb", "Sirloin steak", "meat"], [1, "bunches", "Parsley", "produce"], [3, "", "Garlic cloves", "produce"], [0.5, "cups", "Olive oil", "pantry"], [3, "tbsp", "Red wine vinegar", "pantry"], [1, "bags", "Spring mix", "produce"], [1, "pints", "Cherry tomatoes", "produce"]],
      "Blend the parsley, garlic, oil, vinegar, salt and chili flakes into chimichurri.\nSeason the steak and sear 4–5 minutes per side. Rest 5 minutes and slice.\nServe over greens and tomatoes with the chimichurri.", "", ""],
    ["eggrollbowl", "Egg roll in a bowl", "🥢", 4, 10, 12, 1, ["dinner"], ["low-carb", "dairy-free", "high-protein"],
      [[1, "lb", "Ground pork", "meat"], [1, "bags", "Coleslaw mix", "produce"], [3, "tbsp", "Low-sodium soy sauce", "pantry"], [1, "tbsp", "Sesame oil", "pantry"], [3, "", "Garlic cloves", "produce"], [1, "tbsp", "Fresh ginger", "produce"]],
      "Brown the pork with the garlic and ginger.\nAdd the slaw and soy and cook 5 minutes until just tender.\nFinish with sesame oil and green onions.", "", ""],

    /* ---------------- Vegetarian ---------------- */
    ["veggiechili", "Three-bean veggie chili", "🫘", 6, 15, 30, 1, ["dinner", "soup"], ["vegetarian", "gluten-free", "dairy-free"],
      [[3, "cans", "Assorted beans", "pantry"], [2, "cans", "Diced tomatoes", "pantry"], [1, "", "Sweet potatoes", "produce"], [1, "", "Bell peppers", "produce"], [1, "", "Yellow onion", "produce"], [2, "tbsp", "Chili powder", "pantry"]],
      "Sauté the onion, pepper and diced sweet potato for 8 minutes.\nAdd the beans, tomatoes, spices and 1 cup water. Simmer 25 minutes.", "", ""],
    ["capresepasta", "Caprese pasta salad", "🍅", 6, 15, 10, 1, ["lunch", "side"], ["vegetarian"],
      [[1, "lb", "Rotini", "pantry"], [1, "pints", "Cherry tomatoes", "produce"], [8, "oz", "Fresh mozzarella pearls", "dairy"], [1, "bunches", "Fresh basil", "produce"], [0.33, "cups", "Balsamic vinaigrette", "pantry"]],
      "Cook the pasta, rinse it cold and drain.\nToss with the halved tomatoes, mozzarella, basil and vinaigrette.", "", ""],
    ["blackbeanburgers", "Black bean burgers", "🍔", 4, 15, 12, 2, ["dinner"], ["vegetarian"],
      [[2, "cans", "Black beans", "pantry"], [0.5, "cups", "Dry breadcrumbs", "pantry"], [1, "", "Eggs", "dairy"], [1, "tsp", "Ground cumin", "pantry"], [4, "", "Brioche buns", "bakery"]],
      "Rinse the beans and pat dry. Mash with a fork, leaving some chunky.\nMix in the breadcrumbs, egg, cumin, salt and pepper. Form 4 patties.\nPan-fry in oil 5–6 minutes per side.", "", ""],

    /* ---------------- Kid favorites & comfort ---------------- */
    ["mac", "Stovetop mac & cheese", "🧀", 6, 5, 15, 1, ["dinner", "side"], ["vegetarian", "kid-friendly"],
      [[1, "lb", "Elbow macaroni", "pantry"], [2, "tbsp", "Butter", "dairy"], [2, "tbsp", "All-purpose flour", "pantry"], [2, "cups", "Milk", "dairy"], [3, "cups", "Shredded cheddar", "dairy"]],
      "Cook the pasta.\nMelt the butter, whisk in the flour, then the milk. Simmer until thick.\nStir in the cheese until smooth. Fold in the pasta.", "", ""],
    ["chickentenders", "Baked parmesan chicken tenders", "🍗", 4, 15, 18, 1, ["dinner"], ["kid-friendly", "high-protein"],
      [[2, "lb", "Chicken tenders", "meat"], [1, "cups", "Panko breadcrumbs", "pantry"], [0.5, "cups", "Parmesan", "dairy"], [2, "", "Eggs", "dairy"]],
      "Heat the oven to 425°F. Mix the panko and Parmesan.\nDip each tender in beaten egg, then in the crumbs.\nBake on a rack 16–18 minutes, flipping once.", "", ""],
    ["sloppyjoes", "Sloppy joes", "🥪", 6, 5, 20, 1, ["dinner"], ["kid-friendly", "dairy-free"],
      [[1.5, "lb", "Ground beef", "meat"], [1, "", "Yellow onion", "produce"], [1, "cans", "Tomato sauce", "pantry"], [0.33, "cups", "Ketchup", "pantry"], [1, "tbsp", "Brown sugar", "pantry"], [1, "tbsp", "Worcestershire", "pantry"], [6, "", "Hamburger buns", "bakery"]],
      "Brown the beef and onion. Drain.\nStir in the sauce, ketchup, sugar and Worcestershire. Simmer 10 minutes.\nSpoon onto toasted buns.", "", ""],
    ["bakedziti", "Baked ziti", "🍝", 8, 15, 30, 1, ["dinner"], ["vegetarian", "kid-friendly"],
      [[1, "lb", "Ziti", "pantry"], [1, "jars", "Marinara sauce (24 oz)", "pantry"], [15, "oz", "Ricotta", "dairy"], [2, "cups", "Mozzarella, shredded", "dairy"], [0.5, "cups", "Parmesan", "dairy"]],
      "Heat the oven to 375°F. Cook the ziti 2 minutes short of done.\nMix with the marinara, ricotta and half the mozzarella.\nSpread in a 9x13 dish, top with the remaining cheeses, and bake 25–30 minutes.", "Add browned sausage or beef if you like.", ""],
    ["meatloaf", "Classic meatloaf", "🍖", 6, 15, 60, 2, ["dinner"], ["kid-friendly", "high-protein"],
      [[2, "lb", "Ground beef", "meat"], [1, "cups", "Dry breadcrumbs", "pantry"], [2, "", "Eggs", "dairy"], [0.5, "cups", "Milk", "dairy"], [1, "", "Yellow onion", "produce"], [0.5, "cups", "Ketchup", "pantry"], [2, "tbsp", "Brown sugar", "pantry"]],
      "Heat the oven to 350°F. Mix the beef, breadcrumbs, eggs, milk, grated onion, salt and pepper.\nShape into a loaf on a lined pan.\nMix the ketchup and sugar and spread on top. Bake 55–60 minutes to 160°F.", "", ""],

    /* ---------------- Sides ---------------- */
    ["roastedveg", "Garlic roasted vegetables", "🥕", 4, 10, 25, 1, ["side"], ["vegetarian", "gluten-free", "dairy-free", "low-carb"],
      [[2, "crowns", "Broccoli", "produce"], [1, "lb", "Carrots", "produce"], [3, "tbsp", "Olive oil", "pantry"], [1, "tsp", "Garlic powder", "pantry"]],
      "Heat the oven to 425°F. Toss the veggies with oil, garlic, salt and pepper.\nRoast 25 minutes until browned at the edges.", "", ""],
    ["mashedpotatoes", "Creamy mashed potatoes", "🥔", 6, 10, 20, 1, ["side"], ["vegetarian", "gluten-free", "kid-friendly"],
      [[3, "lb", "Yukon gold potatoes", "produce"], [4, "tbsp", "Butter", "dairy"], [0.75, "cups", "Milk", "dairy"]],
      "Boil the peeled, cubed potatoes in salted water 15–20 minutes until tender. Drain.\nMash with the butter and warm milk. Season.", "", ""],
    ["greenbeans", "Garlic green beans", "🫛", 4, 5, 8, 1, ["side"], ["vegetarian", "gluten-free", "dairy-free", "low-carb"],
      [[1, "lb", "Green beans", "produce"], [3, "", "Garlic cloves", "produce"], [1, "tbsp", "Olive oil", "pantry"]],
      "Blanch the beans 3 minutes. Drain.\nSauté the garlic in oil 30 seconds, add the beans and toss 2 minutes. Season.", "", ""],
    ["cornbread", "Honey cornbread", "🌽", 9, 10, 22, 1, ["side"], ["vegetarian", "kid-friendly"],
      [[1, "cups", "Cornmeal", "pantry"], [1, "cups", "All-purpose flour", "pantry"], [0.33, "cups", "Honey", "pantry"], [1, "cups", "Milk", "dairy"], [2, "", "Eggs", "dairy"], [6, "tbsp", "Butter", "dairy"], [1, "tbsp", "Baking powder", "pantry"]],
      "Heat the oven to 400°F. Mix the dry ingredients. Whisk in the milk, eggs, honey and melted butter.\nPour into a greased 8x8 pan. Bake 20–22 minutes.", "", ""],

    /* ---------------- Snacks & treats ---------------- */
    ["energybites", "No-bake peanut butter energy bites", "🍪", 12, 15, 0, 1, ["snack"], ["vegetarian", "kid-friendly", "gluten-free"],
      [[1, "cups", "Old-fashioned oats", "pantry"], [0.5, "cups", "Peanut butter", "pantry"], [0.33, "cups", "Honey", "pantry"], [0.5, "cups", "Mini chocolate chips", "pantry"], [2, "tbsp", "Ground flaxseed", "pantry"]],
      "Stir everything together. Chill 20 minutes.\nRoll into 1-inch balls. Refrigerate up to a week.", "", ""],
    ["bananamuffins", "Banana oat muffins", "🧁", 12, 10, 20, 1, ["snack", "breakfast"], ["vegetarian", "kid-friendly"],
      [[3, "", "Bananas", "produce"], [2, "", "Eggs", "dairy"], [0.33, "cups", "Honey", "pantry"], [0.25, "cups", "Butter", "dairy"], [1.5, "cups", "All-purpose flour", "pantry"], [1, "cups", "Old-fashioned oats", "pantry"], [1, "tsp", "Baking soda", "pantry"]],
      "Heat the oven to 350°F. Mash the bananas and whisk in the eggs, honey and melted butter.\nStir in the flour, oats, baking soda and a pinch of salt.\nFill a lined muffin tin. Bake 18–20 minutes.", "", ""],
    ["yogurtbark", "Frozen yogurt berry bark", "🍓", 6, 10, 0, 1, ["snack"], ["vegetarian", "gluten-free", "kid-friendly"],
      [[2, "cups", "Plain Greek yogurt", "dairy"], [2, "tbsp", "Honey", "pantry"], [1, "cups", "Berries", "produce"]],
      "Stir the honey into the yogurt. Spread ½ inch thick on a parchment-lined sheet pan.\nTop with berries and freeze 3 hours. Break into pieces.", "", ""],

    /* ---------------- Levi's school lunches ---------------- */
    ["sl_turkeywrap", "Turkey & cheese roll-ups", "🌯", 1, 5, 0, 1, ["school-lunch", "lunch"], ["kid-friendly", "high-protein"],
      [[1, "", "Flour tortilla", "bakery"], [3, "oz", "Deli turkey breast", "meat"], [1, "slices", "Cheddar cheese", "dairy"], [0.5, "cups", "Baby carrots", "produce"], [0.5, "cups", "Strawberries", "produce"]],
      "Lay the tortilla flat, layer turkey and cheddar, and roll up tightly.\nSlice into bite-sized pinwheels and pack with carrots and strawberries.", "Pack with an ice pack.", "School lunch"],
    ["sl_pbbanana", "Peanut butter & banana sandwich", "🥪", 1, 5, 0, 1, ["school-lunch", "lunch"], ["kid-friendly", "vegetarian"],
      [[2, "slices", "Whole wheat bread", "bakery"], [2, "tbsp", "Peanut butter", "pantry"], [1, "", "Banana", "produce"], [1, "", "Apple", "produce"]],
      "Spread peanut butter on bread, layer sliced banana, and close.\nPack with a sliced apple.", "Swap peanut butter for sunbutter if needed.", "School lunch"],
    ["sl_bento", "Crackers, cheese & turkey bento", "🍱", 1, 5, 0, 1, ["school-lunch", "lunch", "snack"], ["kid-friendly", "high-protein"],
      [[3, "oz", "Deli turkey, cubed or rolled", "meat"], [2, "oz", "Cheddar cheese cubes", "dairy"], [1, "packs", "Crackers", "snacks"], [0.5, "cups", "Grapes", "produce"], [0.5, "cups", "Cucumber slices", "produce"]],
      "Pack turkey, cheese cubes, crackers, grapes, and cucumber slices into bento compartments.", "Easy no-cook lunch Levi can help pack.", "School lunch"],
    ["sl_minibagel", "Mini bagels & cream cheese", "🥯", 1, 5, 0, 1, ["school-lunch", "breakfast"], ["kid-friendly", "vegetarian"],
      [[2, "", "Mini bagels", "bakery"], [2, "tbsp", "Cream cheese", "dairy"], [0.5, "cups", "Strawberries", "produce"], [1, "", "Yogurt tube", "dairy"]],
      "Spread cream cheese on sliced mini bagels.\nPack with strawberries and a chilled yogurt tube.", "", "School lunch"],
    ["sl_hamsliders", "Ham & cheddar sliders", "🍔", 1, 5, 0, 1, ["school-lunch", "lunch"], ["kid-friendly", "high-protein"],
      [[2, "", "Hawaiian sweet rolls", "bakery"], [3, "oz", "Deli ham", "meat"], [1, "slices", "Cheddar cheese", "dairy"], [0.5, "cups", "Baby carrots", "produce"], [0.5, "cups", "Blueberries", "produce"]],
      "Layer ham and cheddar inside the rolls.\nPack with baby carrots and blueberries.", "", "School lunch"],
    ["sl_sunbutter", "SunButter & jelly sandwich", "🥪", 1, 5, 0, 1, ["school-lunch", "lunch"], ["kid-friendly", "dairy-free", "vegetarian"],
      [[2, "slices", "Whole wheat bread", "bakery"], [2, "tbsp", "Sunflower seed butter", "pantry"], [1, "tbsp", "Strawberry jam", "pantry"], [1, "packs", "Pretzels", "snacks"], [1, "", "Mandarin orange", "produce"]],
      "Spread sunflower butter and jam on bread and cut into triangles.\nPack with pretzels and a mandarin orange.", "Nut-free school-safe option.", "School lunch"],
    ["sl_pizzakit", "DIY pizza lunchables", "🍕", 1, 5, 0, 1, ["school-lunch", "lunch"], ["kid-friendly"],
      [[2, "", "Mini naan or pita rounds", "bakery"], [3, "tbsp", "Marinara sauce", "pantry"], [0.33, "cups", "Shredded mozzarella", "dairy"], [1, "oz", "Pepperoni slices", "meat"], [0.5, "cups", "Apple slices", "produce"]],
      "Pack mini naan, a small container of marinara, mozzarella, and pepperoni so Levi can build his own pizzas at lunch.", "", "School lunch"],
    ["sl_chickensalad", "Chicken salad & crackers", "🥗", 1, 10, 0, 1, ["school-lunch", "lunch"], ["kid-friendly", "high-protein"],
      [[0.75, "cups", "Cooked shredded chicken", "meat"], [2, "tbsp", "Mayonnaise", "pantry"], [1, "packs", "Crackers", "snacks"], [0.5, "cups", "Grapes", "produce"]],
      "Mix shredded chicken with mayo and a pinch of salt.\nPack with crackers and grapes.", "", "School lunch"],
  ];

  /* Diet & ease helpers used by the recipe book filters */
  H.RB = {
    DIETS: [["low-carb", "Low-carb", "🥬"], ["keto", "Keto", "🥑"], ["gluten-free", "Gluten-free", "🌾"], ["dairy-free", "Dairy-free", "🥛"], ["vegetarian", "Vegetarian", "🌱"], ["high-protein", "High-protein", "💪"], ["kid-friendly", "Kid-friendly", "🧒"]],
    EASE: [[1, "Easy"], [2, "Medium"], [3, "Weekend project"]],
    TIME: [[20, "20 min or less"], [30, "30 min or less"], [60, "Under an hour"], [9999, "Over an hour"]],
  };

  const applyBook = () => {
    if ((Store.meta.packs || {})[PACK]) return;
    B.forEach(([k, name, emoji, serves, prep, cook, ease, meals, diets, ing, steps, notes, source]) => {
      const id = "recipe_b_" + k, cur = Store.get(id);
      if (cur && !cur.demo) {                       // keep family edits; only add any new meal tags
        const tags = [...new Set([...(cur.tags || []), ...meals])];
        if (cur.book && tags.length !== (cur.tags || []).length) Store.patch(id, { tags });
        return;
      }
      Store.put("recipe", { id, name, emoji, serves, prep, cook, ease, tags: meals, diets, steps, notes, source, book: true, demo: false,
        ingredients: ing.map(([q, unit, item, aisle]) => ({ q, unit, item, aisle })) });
    });
    Store.meta.packs = Object.assign({}, Store.meta.packs, { [PACK]: Date.now() }); Store.save();
  };
  const base = H.applyMenuPacks;
  H.applyMenuPacks = () => { base && base(); applyBook(); };
})();
