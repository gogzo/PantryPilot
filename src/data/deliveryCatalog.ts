import {
  CookedMealSnapshot,
  DeliveryProvider,
  DietPreference,
  Meal,
  OrderMealDetails,
  PersonOrderSelection,
  PlannerPreferences,
} from '../types/pantry';

export interface DeliveryDishTemplate {
  key: string;
  slot: Meal['slot'];
  provider: DeliveryProvider;
  restaurantName: string;
  dishName: string;
  dishDescription: string;
  deliveryMinutes: number;
  basePrice: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  diets: DietPreference[];
}

export const RESTAURANT_DELIVERY_FEES: Record<string, number> = {
  'Morning Ritual Café': 1.4,
  'Bistro Corner': 1.5,
  'Green Bowl Kitchen': 1.5,
  'Veggie Lab': 1.4,
  'Aegean Mezze': 1.6,
  'Fresh Press Bakery': 1.3,
  'Hummus & Herb': 1.4,
  'Tokyo Poke Bar': 1.8,
  'Pasta & Co.': 1.5,
  'La Taqueria': 1.5,
  'Protein Grill House': 1.7,
  'Mediterranean Oven': 1.6,
};

export function getRestaurantDeliveryFee(restaurantName: string): number {
  return RESTAURANT_DELIVERY_FEES[restaurantName] ?? 1.5;
}

export const DELIVERY_CATALOG: DeliveryDishTemplate[] = [
  // ================= MORNING RITUAL CAFÉ (Wolt — 4 dishes) =================
  {
    key: 'wolt-bf-avocado-poached',
    slot: 'Breakfast',
    provider: 'Wolt',
    restaurantName: 'Morning Ritual Café',
    dishName: 'Sourdough Avocado & Poached Eggs',
    dishDescription: 'Toasted artisan sourdough, smashed avocado, two poached eggs & dukkah.',
    deliveryMinutes: 18,
    basePrice: 6.4,
    calories: 430,
    protein: 20,
    carbs: 36,
    fat: 23,
    diets: ['Balanced', 'Vegetarian', 'High-Protein'],
  },
  {
    key: 'wolt-mrc-ricotta-berry-toast',
    slot: 'Breakfast',
    provider: 'Wolt',
    restaurantName: 'Morning Ritual Café',
    dishName: 'Whipped Ricotta, Fig & Honey Brioche',
    dishDescription: 'Warm brioche slice topped with whipped ricotta, sliced figs & toasted pistachios.',
    deliveryMinutes: 18,
    basePrice: 5.7,
    calories: 410,
    protein: 15,
    carbs: 52,
    fat: 16,
    diets: ['Balanced', 'Vegetarian'],
  },
  {
    key: 'wolt-mrc-smoked-salmon-bagel',
    slot: 'Breakfast',
    provider: 'Wolt',
    restaurantName: 'Morning Ritual Café',
    dishName: 'Smoked Salmon & Dill Cream Bagel',
    dishDescription: 'Sesame bagel with cold-smoked salmon, capers, red onion & lemon dill schmear.',
    deliveryMinutes: 18,
    basePrice: 7.3,
    calories: 470,
    protein: 26,
    carbs: 48,
    fat: 19,
    diets: ['Balanced', 'High-Protein'],
  },
  {
    key: 'wolt-mrc-chia-matcha-bowl',
    slot: 'Breakfast',
    provider: 'Wolt',
    restaurantName: 'Morning Ritual Café',
    dishName: 'Coconut Chia & Mango Pudding Bowl',
    dishDescription: 'Overnight coconut chia topped with diced Alphonso mango, kiwi & hemp hearts.',
    deliveryMinutes: 18,
    basePrice: 5.5,
    calories: 360,
    protein: 11,
    carbs: 46,
    fat: 15,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },

  // ================= BISTRO CORNER (Korpa — 4 dishes) =================
  {
    key: 'korpa-bf-greek-parfait',
    slot: 'Breakfast',
    provider: 'Korpa',
    restaurantName: 'Bistro Corner',
    dishName: 'Strained Greek Yogurt & Berry Granola',
    dishDescription: 'Thick strained yogurt layered with roasted walnuts, berries & wildflower honey.',
    deliveryMinutes: 16,
    basePrice: 5.2,
    calories: 370,
    protein: 21,
    carbs: 44,
    fat: 12,
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-lu-chicken-caesar-wrap',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Bistro Corner',
    dishName: 'Grilled Chicken & Romaine Caesar Wrap',
    dishDescription: 'Sliced herb chicken breast, crisp romaine, aged parmesan & light yogurt dressing.',
    deliveryMinutes: 19,
    basePrice: 6.8,
    calories: 495,
    protein: 36,
    carbs: 40,
    fat: 20,
    diets: ['Balanced', 'High-Protein'],
  },
  {
    key: 'korpa-bc-turkey-avocado-club',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Bistro Corner',
    dishName: 'Roast Turkey & Avocado Sourdough Club',
    dishDescription: 'Herb-roasted turkey, sliced avocado, vine tomato & Dijon mayo on toasted sourdough.',
    deliveryMinutes: 19,
    basePrice: 7.2,
    calories: 530,
    protein: 34,
    carbs: 44,
    fat: 23,
    diets: ['Balanced', 'High-Protein'],
  },
  {
    key: 'korpa-bc-goat-cheese-beet-salad',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Bistro Corner',
    dishName: 'Roasted Beet, Goat Cheese & Walnut Salad',
    dishDescription: 'Baby arugula, caramelized beets, creamy chèvre & balsamic vinaigrette.',
    deliveryMinutes: 19,
    basePrice: 6.5,
    calories: 440,
    protein: 16,
    carbs: 32,
    fat: 28,
    diets: ['Balanced', 'Vegetarian', 'Gluten-Free'],
  },

  // ================= GREEN BOWL KITCHEN (Wolt — 5 dishes) =================
  {
    key: 'wolt-bf-acai-chia',
    slot: 'Breakfast',
    provider: 'Wolt',
    restaurantName: 'Green Bowl Kitchen',
    dishName: 'Acai, Banana & Chia Smoothie Bowl',
    dishDescription: 'Organic acai blend topped with banana slices, chia seeds & toasted coconut.',
    deliveryMinutes: 20,
    basePrice: 5.9,
    calories: 390,
    protein: 11,
    carbs: 62,
    fat: 11,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },
  {
    key: 'wolt-lu-med-chicken-bowl',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'Green Bowl Kitchen',
    dishName: 'Herb Grilled Chicken & Quinoa Bowl',
    dishDescription: 'Charred chicken breast, tri-color quinoa, roasted peppers, cucumber & lemon tahini.',
    deliveryMinutes: 22,
    basePrice: 7.4,
    calories: 540,
    protein: 42,
    carbs: 48,
    fat: 19,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-dn-crispy-tofu-bowl',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Green Bowl Kitchen',
    dishName: 'Crispy Ginger Tofu & Broccoli Bowl',
    dishDescription: 'Golden baked tofu with ginger broccoli, carrots, jasmine rice & tamari.',
    deliveryMinutes: 22,
    basePrice: 6.9,
    calories: 585,
    protein: 28,
    carbs: 66,
    fat: 22,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-gbk-chicken-burrito-bowl',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'Green Bowl Kitchen',
    dishName: 'Chipotle Chicken & Sweet Potato Bowl',
    dishDescription: 'Smoky grilled chicken, roasted sweet potato cubes, kale & cilantro lime dressing.',
    deliveryMinutes: 22,
    basePrice: 7.1,
    calories: 560,
    protein: 39,
    carbs: 54,
    fat: 20,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-gbk-falafel-tahini-bowl',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Green Bowl Kitchen',
    dishName: 'Baked Falafel & Lemon Tahini Harvest Bowl',
    dishDescription: 'Warm herb falafel, brown rice, pickled cabbage, cucumber & creamy tahini.',
    deliveryMinutes: 22,
    basePrice: 6.4,
    calories: 520,
    protein: 19,
    carbs: 64,
    fat: 21,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },

  // ================= VEGGIE LAB (Korpa — 4 dishes) =================
  {
    key: 'korpa-bf-tofu-burrito',
    slot: 'Breakfast',
    provider: 'Korpa',
    restaurantName: 'Veggie Lab',
    dishName: 'Spiced Tofu & Black Bean Breakfast Wrap',
    dishDescription: 'Warm whole-grain wrap with turmeric tofu scramble, black beans & salsa.',
    deliveryMinutes: 22,
    basePrice: 5.8,
    calories: 450,
    protein: 23,
    carbs: 52,
    fat: 16,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein'],
  },
  {
    key: 'wolt-lu-lentil-roasted-veg',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Veggie Lab',
    dishName: 'Warm Beluga Lentil & Roasted Squash Salad',
    dishDescription: 'Protein-rich lentils with roasted sweet potato, baby spinach & lemon vinaigrette.',
    deliveryMinutes: 23,
    basePrice: 6.6,
    calories: 490,
    protein: 22,
    carbs: 64,
    fat: 16,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-dn-coconut-lentil-curry',
    slot: 'Dinner',
    provider: 'Korpa',
    restaurantName: 'Veggie Lab',
    dishName: 'Red Lentil & Sweet Potato Coconut Curry',
    dishDescription: 'Creamy spiced lentil curry with sweet potatoes, spinach & steamed basmati rice.',
    deliveryMinutes: 26,
    basePrice: 7.0,
    calories: 610,
    protein: 23,
    carbs: 80,
    fat: 21,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-vl-tempeh-peanut-wrap',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Veggie Lab',
    dishName: 'Charred Tempeh & Crunchy Slaw Wrap',
    dishDescription: 'Marinated tempeh strips, red cabbage slaw, sesame carrots & peanut ginger sauce.',
    deliveryMinutes: 23,
    basePrice: 6.4,
    calories: 505,
    protein: 26,
    carbs: 54,
    fat: 20,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein'],
  },

  // ================= AEGEAN MEZZE (Wolt — 4 dishes) =================
  {
    key: 'wolt-bf-shakshuka-skillet',
    slot: 'Breakfast',
    provider: 'Wolt',
    restaurantName: 'Aegean Mezze',
    dishName: 'Warm Shakshuka & Herbed Feta Box',
    dishDescription: 'Slow-simmered spiced tomato ragout with baked eggs and crumbled feta.',
    deliveryMinutes: 24,
    basePrice: 6.7,
    calories: 410,
    protein: 22,
    carbs: 22,
    fat: 26,
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-lu-halloumi-salad',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'Aegean Mezze',
    dishName: 'Grilled Halloumi & Chickpea Greek Salad',
    dishDescription: 'Seared halloumi over vine tomatoes, cucumber, chickpeas, olives & oregano oil.',
    deliveryMinutes: 24,
    basePrice: 7.2,
    calories: 510,
    protein: 25,
    carbs: 34,
    fat: 30,
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-dn-chicken-souvlaki',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Aegean Mezze',
    dishName: 'Lemon Oregano Chicken Skewers & Potatoes',
    dishDescription: 'Chargrilled chicken skewers with roasted herb potatoes and cool tzatziki.',
    deliveryMinutes: 25,
    basePrice: 7.8,
    calories: 630,
    protein: 44,
    carbs: 52,
    fat: 25,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-am-stuffed-peppers-rice',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Aegean Mezze',
    dishName: 'Herbed Rice & Pine Nut Stuffed Peppers',
    dishDescription: 'Slow-roasted bell peppers filled with lemon-dill rice, currants & toasted pine nuts.',
    deliveryMinutes: 25,
    basePrice: 6.6,
    calories: 540,
    protein: 14,
    carbs: 76,
    fat: 20,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },

  // ================= FRESH PRESS BAKERY (Korpa — 4 dishes) =================
  {
    key: 'korpa-bf-oat-protein-bowl',
    slot: 'Breakfast',
    provider: 'Korpa',
    restaurantName: 'Fresh Press Bakery',
    dishName: 'Warm Cinnamon Apple & Almond Oats',
    dishDescription: 'Creamy oat milk porridge with caramelized apples and roasted almond butter.',
    deliveryMinutes: 17,
    basePrice: 5.1,
    calories: 380,
    protein: 13,
    carbs: 56,
    fat: 12,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },
  {
    key: 'korpa-fpb-egg-cheddar-brioche',
    slot: 'Breakfast',
    provider: 'Korpa',
    restaurantName: 'Fresh Press Bakery',
    dishName: 'Soft-Scrambled Egg & Cheddar Brioche Melt',
    dishDescription: 'Fluffy pasture-raised eggs, sharp aged cheddar & chive aioli on brioche.',
    deliveryMinutes: 17,
    basePrice: 5.6,
    calories: 440,
    protein: 21,
    carbs: 38,
    fat: 22,
    diets: ['Balanced', 'Vegetarian', 'High-Protein'],
  },
  {
    key: 'korpa-fpb-caprese-ciabatta',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Fresh Press Bakery',
    dishName: 'Fresh Mozzarella, Basil & Pesto Ciabatta',
    dishDescription: 'Pressed stone-baked ciabatta with buffalo mozzarella, vine tomato & house pesto.',
    deliveryMinutes: 18,
    basePrice: 6.4,
    calories: 510,
    protein: 22,
    carbs: 52,
    fat: 24,
    diets: ['Balanced', 'Vegetarian'],
  },
  {
    key: 'korpa-fpb-roasted-chicken-focaccia',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Fresh Press Bakery',
    dishName: 'Herb Chicken & Caramelized Onion Focaccia',
    dishDescription: 'Rosemary focaccia layered with sliced roast chicken, baby greens & garlic mayo.',
    deliveryMinutes: 18,
    basePrice: 6.9,
    calories: 545,
    protein: 33,
    carbs: 50,
    fat: 23,
    diets: ['Balanced', 'High-Protein'],
  },

  // ================= HUMMUS & HERB (Korpa — 4 dishes) =================
  {
    key: 'korpa-lu-falafel-mezze',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Hummus & Herb',
    dishName: 'Crispy Baked Falafel & Hummus Plate',
    dishDescription: 'Warm herb falafel over velvety hummus, tabbouleh, cucumber & pickles.',
    deliveryMinutes: 20,
    basePrice: 6.5,
    calories: 520,
    protein: 19,
    carbs: 62,
    fat: 21,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },
  {
    key: 'korpa-hh-shawarma-chicken-plate',
    slot: 'Dinner',
    provider: 'Korpa',
    restaurantName: 'Hummus & Herb',
    dishName: 'Spiced Chicken Shawarma & Garlic Hummus',
    dishDescription: 'Warm spiced chicken thighs over creamy hummus, pickled turnips & saffron rice.',
    deliveryMinutes: 22,
    basePrice: 7.5,
    calories: 590,
    protein: 39,
    carbs: 54,
    fat: 24,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-hh-sabich-pita-box',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Hummus & Herb',
    dishName: 'Roasted Eggplant, Egg & Tahini Pita Box',
    dishDescription: 'Crispy roasted aubergine, soft-boiled egg, Israeli salad, amba & warm pita.',
    deliveryMinutes: 20,
    basePrice: 6.2,
    calories: 495,
    protein: 18,
    carbs: 58,
    fat: 21,
    diets: ['Balanced', 'Vegetarian'],
  },
  {
    key: 'korpa-hh-mujadara-lentil-bowl',
    slot: 'Dinner',
    provider: 'Korpa',
    restaurantName: 'Hummus & Herb',
    dishName: 'Crispy Onion Mujadara Lentil & Rice Bowl',
    dishDescription: 'Cumin-spiced brown lentils and basmati rice crowned with caramelized shallots.',
    deliveryMinutes: 22,
    basePrice: 5.9,
    calories: 550,
    protein: 20,
    carbs: 78,
    fat: 17,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },

  // ================= TOKYO POKE BAR (Wolt — 5 dishes) =================
  {
    key: 'wolt-lu-salmon-poke',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'Tokyo Poke Bar',
    dishName: 'Fresh Salmon, Edamame & Avocado Poke',
    dishDescription: 'Sushi rice bowl with Atlantic salmon, shelled edamame, carrot ribbons & sesame.',
    deliveryMinutes: 26,
    basePrice: 8.6,
    calories: 560,
    protein: 34,
    carbs: 56,
    fat: 22,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-lu-tofu-peanut-noodles',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'Tokyo Poke Bar',
    dishName: 'Sesame Tofu & Rice Noodle Bowl',
    dishDescription: 'Crispy glazed tofu with chilled rice noodles, carrots, scallions & peanut sauce.',
    deliveryMinutes: 25,
    basePrice: 7.1,
    calories: 530,
    protein: 23,
    carbs: 64,
    fat: 20,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },
  {
    key: 'wolt-dn-teriyaki-salmon',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Tokyo Poke Bar',
    dishName: 'Glazed Salmon, Jasmine Rice & Broccoli',
    dishDescription: 'Pan-seared salmon fillet with steamed jasmine rice, charred broccoli & sesame.',
    deliveryMinutes: 28,
    basePrice: 8.9,
    calories: 620,
    protein: 40,
    carbs: 54,
    fat: 26,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-dn-shrimp-pad-thai',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Tokyo Poke Bar',
    dishName: 'Garlic Ginger Shrimp Rice Noodles',
    dishDescription: 'Wok-tossed rice noodles with jumbo shrimp, carrots, green onions & lime.',
    deliveryMinutes: 27,
    basePrice: 8.2,
    calories: 560,
    protein: 34,
    carbs: 68,
    fat: 16,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-tpb-spicy-tuna-poke',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'Tokyo Poke Bar',
    dishName: 'Spicy Ahi Tuna & Cucumber Poke Bowl',
    dishDescription: 'Diced yellowfin tuna tossed in sriracha ponzu over rice with pickled ginger.',
    deliveryMinutes: 26,
    basePrice: 8.4,
    calories: 520,
    protein: 36,
    carbs: 54,
    fat: 17,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },

  // ================= PASTA & CO. (Korpa — 4 dishes) =================
  {
    key: 'korpa-lu-pesto-penne',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Pasta & Co.',
    dishName: 'Basil Pesto Penne & Cherry Tomatoes',
    dishDescription: 'Al dente penne tossed in house basil pesto, blistered tomatoes & baby spinach.',
    deliveryMinutes: 21,
    basePrice: 6.9,
    calories: 550,
    protein: 18,
    carbs: 68,
    fat: 23,
    diets: ['Balanced', 'Vegetarian'],
  },
  {
    key: 'wolt-dn-mushroom-truffle-pasta',
    slot: 'Dinner',
    provider: 'Korpa',
    restaurantName: 'Pasta & Co.',
    dishName: 'Roasted Cremini Mushroom & Spinach Tagliatelle',
    dishDescription: 'Garlic-sautéed cremini mushrooms, wilted baby spinach & cracked black pepper.',
    deliveryMinutes: 27,
    basePrice: 7.4,
    calories: 580,
    protein: 19,
    carbs: 78,
    fat: 21,
    diets: ['Balanced', 'Vegetarian', 'Vegan'],
  },
  {
    key: 'korpa-pc-arrabbiata-rigatoni',
    slot: 'Dinner',
    provider: 'Korpa',
    restaurantName: 'Pasta & Co.',
    dishName: 'Spicy Tomato Arrabbiata & Chickpea Rigatoni',
    dishDescription: 'Bronze-die rigatoni in chili-garlic San Marzano sauce with roasted chickpeas.',
    deliveryMinutes: 24,
    basePrice: 6.5,
    calories: 560,
    protein: 20,
    carbs: 84,
    fat: 15,
    diets: ['Balanced', 'Vegetarian', 'Vegan'],
  },
  {
    key: 'korpa-pc-chicken-alfredo-fusilli',
    slot: 'Dinner',
    provider: 'Korpa',
    restaurantName: 'Pasta & Co.',
    dishName: 'Lemon Herb Chicken & Broccoli Fusilli',
    dishDescription: 'Chargrilled chicken breast, steamed broccoli florets & light parmesan garlic cream.',
    deliveryMinutes: 25,
    basePrice: 7.9,
    calories: 615,
    protein: 38,
    carbs: 66,
    fat: 21,
    diets: ['Balanced', 'High-Protein'],
  },

  // ================= LA TAQUERIA (Wolt — 4 dishes) =================
  {
    key: 'wolt-lu-turkey-burrito-bowl',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'La Taqueria',
    dishName: 'Spiced Turkey, Black Bean & Corn Bowl',
    dishDescription: 'Lean ground turkey with cilantro rice, black beans, sweet corn & tomato salsa.',
    deliveryMinutes: 22,
    basePrice: 7.5,
    calories: 545,
    protein: 37,
    carbs: 58,
    fat: 17,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-dn-black-bean-fajita',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'La Taqueria',
    dishName: 'Charred Bell Pepper & Black Bean Fajita Bowl',
    dishDescription: 'Sizzling bell peppers, onions, black beans, avocado & cilantro rice.',
    deliveryMinutes: 23,
    basePrice: 6.8,
    calories: 575,
    protein: 21,
    carbs: 74,
    fat: 21,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },
  {
    key: 'wolt-lt-chicken-tinga-burrito',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'La Taqueria',
    dishName: 'Chipotle Chicken Tinga Burrito',
    dishDescription: 'Slow-braised smoky chicken, pinto beans, cheddar, pico de gallo & warm tortilla.',
    deliveryMinutes: 22,
    basePrice: 7.3,
    calories: 590,
    protein: 35,
    carbs: 64,
    fat: 21,
    diets: ['Balanced', 'High-Protein'],
  },
  {
    key: 'wolt-lt-steak-taco-trio',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'La Taqueria',
    dishName: 'Carne Asada Corn Tacos & Lime Slaw',
    dishDescription: 'Three soft corn tortillas with grilled flank steak, pickled red onion & salsa verde.',
    deliveryMinutes: 24,
    basePrice: 8.1,
    calories: 565,
    protein: 36,
    carbs: 48,
    fat: 24,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },

  // ================= PROTEIN GRILL HOUSE (Korpa — 4 dishes) =================
  {
    key: 'korpa-dn-beef-rice-skillet',
    slot: 'Dinner',
    provider: 'Korpa',
    restaurantName: 'Protein Grill House',
    dishName: 'Seared Beef & Roasted Pepper Rice Plate',
    dishDescription: 'Lean seasoned beef strips with blistered peppers, onions & herbed rice.',
    deliveryMinutes: 29,
    basePrice: 8.4,
    calories: 650,
    protein: 41,
    carbs: 56,
    fat: 28,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-pgh-herb-chicken-sweet-potato',
    slot: 'Dinner',
    provider: 'Korpa',
    restaurantName: 'Protein Grill House',
    dishName: 'Flame-Grilled Chicken & Sweet Potato Mash',
    dishDescription: 'Double herb chicken breast with whipped sweet potato & steamed green beans.',
    deliveryMinutes: 27,
    basePrice: 7.9,
    calories: 580,
    protein: 48,
    carbs: 48,
    fat: 19,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-pgh-turkey-burger-greens',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Protein Grill House',
    dishName: 'Chargrilled Turkey Patty & Avocado Plate',
    dishDescription: 'Bunless herb turkey patty with sliced avocado, roasted tomatoes & quinoa.',
    deliveryMinutes: 25,
    basePrice: 7.4,
    calories: 525,
    protein: 39,
    carbs: 34,
    fat: 25,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'korpa-pgh-halloumi-quinoa-grill',
    slot: 'Lunch',
    provider: 'Korpa',
    restaurantName: 'Protein Grill House',
    dishName: 'Grilled Halloumi, Zucchini & Quinoa Box',
    dishDescription: 'Charred halloumi slabs with zucchini, roasted peppers & lemon-herb quinoa.',
    deliveryMinutes: 25,
    basePrice: 7.1,
    calories: 540,
    protein: 27,
    carbs: 44,
    fat: 28,
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
  },

  // ================= MEDITERRANEAN OVEN (Wolt — 4 dishes) =================
  {
    key: 'wolt-dn-chickpea-feta-bake',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Mediterranean Oven',
    dishName: 'Tomato Braised Chickpeas & Feta Bake',
    dishDescription: 'Slow-baked chickpeas in garlicky vine tomato sauce topped with warm feta.',
    deliveryMinutes: 24,
    basePrice: 6.7,
    calories: 560,
    protein: 23,
    carbs: 58,
    fat: 25,
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-mo-roasted-chicken-potatoes',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Mediterranean Oven',
    dishName: 'Wood-Fired Lemon Chicken & Herb Potatoes',
    dishDescription: 'Half-roasted chicken leg and thigh with oregano potatoes & roasted garlic jus.',
    deliveryMinutes: 26,
    basePrice: 7.7,
    calories: 635,
    protein: 40,
    carbs: 52,
    fat: 28,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
  {
    key: 'wolt-mo-eggplant-lentil-moussaka',
    slot: 'Dinner',
    provider: 'Wolt',
    restaurantName: 'Mediterranean Oven',
    dishName: 'Baked Lentil & Eggplant Vegetable Bake',
    dishDescription: 'Layers of roasted eggplant, spiced brown lentils & velvety tomato herb sauce.',
    deliveryMinutes: 25,
    basePrice: 6.9,
    calories: 530,
    protein: 21,
    carbs: 66,
    fat: 19,
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
  },
  {
    key: 'wolt-mo-sea-bass-greens',
    slot: 'Lunch',
    provider: 'Wolt',
    restaurantName: 'Mediterranean Oven',
    dishName: 'Oven-Baked Sea Bass & Lemon Spinach',
    dishDescription: 'Flaky Mediterranean sea bass fillet over wilted garlic spinach & baby potatoes.',
    deliveryMinutes: 25,
    basePrice: 8.8,
    calories: 510,
    protein: 38,
    carbs: 38,
    fat: 22,
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
  },
];

export function scaleDeliveryPrice(basePrice: number, householdSize: number): number {
  const safeHousehold = Math.min(8, Math.max(1, Math.round(householdSize || 3)));
  const factor = 0.55 + 0.15 * safeHousehold;
  return Number((basePrice * factor).toFixed(2));
}

export function getDishesForRestaurant(restaurantName: string): DeliveryDishTemplate[] {
  return DELIVERY_CATALOG.filter((d) => d.restaurantName === restaurantName);
}

export interface RestaurantGroupOption {
  restaurantName: string;
  provider: DeliveryProvider;
  deliveryMinutes: number;
  deliveryFee: number;
  dishes: DeliveryDishTemplate[];
}

export function getRestaurantOptionsForSlotAndDiet(params: {
  slot: Meal['slot'];
  diet: DietPreference;
  preferredRestaurantName?: string;
}): RestaurantGroupOption[] {
  const { slot, diet, preferredRestaurantName } = params;
  const byRestaurant = new Map<string, DeliveryDishTemplate[]>();

  for (const dish of DELIVERY_CATALOG) {
    const existing = byRestaurant.get(dish.restaurantName);
    if (existing) {
      existing.push(dish);
    } else {
      byRestaurant.set(dish.restaurantName, [dish]);
    }
  }

  const options: Array<RestaurantGroupOption & { score: number }> = [];

  for (const [restaurantName, dishes] of byRestaurant.entries()) {
    const hasSlotDietMatch = dishes.some((d) => d.slot === slot && d.diets.includes(diet));
    const hasDietMatch = dishes.some((d) => d.diets.includes(diet));
    const hasSlotMatch = dishes.some((d) => d.slot === slot);

    let score = 0;
    if (restaurantName === preferredRestaurantName) score += 100;
    if (hasSlotDietMatch) score += 30;
    else if (hasDietMatch) score += 15;
    if (hasSlotMatch) score += 10;

    // Sort restaurant's dishes so matching slot/diet dishes appear first
    const sortedDishes = [...dishes].sort((a, b) => {
      const aScore = (a.slot === slot ? 2 : 0) + (a.diets.includes(diet) ? 2 : 0);
      const bScore = (b.slot === slot ? 2 : 0) + (b.diets.includes(diet) ? 2 : 0);
      return bScore - aScore;
    });

    options.push({
      restaurantName,
      provider: dishes[0].provider,
      deliveryMinutes: dishes[0].deliveryMinutes,
      deliveryFee: getRestaurantDeliveryFee(restaurantName),
      dishes: sortedDishes,
      score,
    });
  }

  options.sort((a, b) => b.score - a.score);
  return options.map(({ score: _score, ...rest }) => rest);
}

export function getDishMatchesForSlotAndDiet(
  slot: Meal['slot'],
  diet: DietPreference,
): DeliveryDishTemplate[] {
  const exact = DELIVERY_CATALOG.filter((d) => d.slot === slot && d.diets.includes(diet));
  if (exact.length >= 3) return exact;
  const dietOnly = DELIVERY_CATALOG.filter((d) => d.diets.includes(diet));
  const slotOnly = DELIVERY_CATALOG.filter((d) => d.slot === slot);
  const merged = [...exact];
  for (const item of [...dietOnly, ...slotOnly]) {
    if (!merged.some((m) => m.key === item.key)) {
      merged.push(item);
    }
  }
  return merged;
}

export function pickDeliveryDish(params: {
  slot: Meal['slot'];
  diet: DietPreference;
  targetCalories?: number | null;
  maxBudget?: number;
  householdSize: number;
  excludeDishNames?: string[];
  preferredProvider?: DeliveryProvider;
  seedOffset?: number;
}): DeliveryDishTemplate & { totalPrice: number } {
  const {
    slot,
    diet,
    targetCalories = null,
    maxBudget,
    householdSize,
    excludeDishNames = [],
    preferredProvider,
    seedOffset = 0,
  } = params;

  const excludedSet = new Set(excludeDishNames.map((n) => n.toLowerCase().trim()));
  const pool = getDishMatchesForSlotAndDiet(slot, diet);
  const nonExcluded = pool.filter((d) => !excludedSet.has(d.dishName.toLowerCase()));
  const candidates = nonExcluded.length > 0 ? nonExcluded : pool;

  let best = candidates[0];
  let bestScore = -Infinity;

  candidates.forEach((dish, idx) => {
    let score = 0;
    const price = scaleDeliveryPrice(dish.basePrice, householdSize);

    if (preferredProvider && dish.provider === preferredProvider) {
      score += 12;
    }
    if (typeof maxBudget === 'number' && maxBudget > 0) {
      if (price <= maxBudget) {
        score += 10;
      } else {
        score -= (price - maxBudget) * 4;
      }
    }
    if (targetCalories && targetCalories > 0) {
      score -= Math.abs(dish.calories - targetCalories) * 0.03;
    }
    score += ((idx + seedOffset) % 4) * 0.75;

    if (score > bestScore) {
      bestScore = score;
      best = dish;
    }
  });

  return {
    ...best,
    totalPrice: scaleDeliveryPrice(best.basePrice, householdSize),
  };
}

export function getDeliveryAlternatives(params: {
  slot: Meal['slot'];
  diet: DietPreference;
  targetCalories?: number | null;
  householdSize: number;
  currentDishName?: string;
  limit?: number;
}): Array<DeliveryDishTemplate & { totalPrice: number }> {
  const {
    slot,
    diet,
    targetCalories = null,
    householdSize,
    currentDishName = '',
    limit = 4,
  } = params;
  const currentLower = currentDishName.toLowerCase().trim();
  const pool = getDishMatchesForSlotAndDiet(slot, diet).filter(
    (d) => d.dishName.toLowerCase() !== currentLower,
  );

  const scored = pool.map((dish) => {
    const totalPrice = scaleDeliveryPrice(dish.basePrice, householdSize);
    const calDiff =
      targetCalories && targetCalories > 0 ? Math.abs(dish.calories - targetCalories) : 0;
    return {
      dish: { ...dish, totalPrice },
      score: -calDiff * 0.02 - totalPrice * 0.4,
    };
  });

  scored.sort((a, b) => b.score - a.score);

  // Ensure a mix of Wolt and Korpa when available
  const selected: Array<DeliveryDishTemplate & { totalPrice: number }> = [];
  const woltFirst = scored.find((s) => s.dish.provider === 'Wolt')?.dish;
  const korpaFirst = scored.find((s) => s.dish.provider === 'Korpa')?.dish;
  if (woltFirst) selected.push(woltFirst);
  if (korpaFirst && korpaFirst.key !== woltFirst?.key) selected.push(korpaFirst);

  for (const entry of scored) {
    if (selected.length >= limit) break;
    if (!selected.some((s) => s.key === entry.dish.key)) {
      selected.push(entry.dish);
    }
  }

  return selected.slice(0, limit);
}

export function extractCookedSnapshot(meal: Meal): CookedMealSnapshot {
  if (meal.cookedFallback) {
    return meal.cookedFallback;
  }
  return {
    name: meal.name,
    prepMinutes: meal.prepMinutes,
    calories: meal.calories,
    proteinGrams: meal.proteinGrams ?? meal.protein,
    protein: meal.protein ?? meal.proteinGrams,
    carbs: meal.carbs,
    fat: meal.fat,
    estimatedCost: meal.estimatedCost,
    baseServings: meal.baseServings,
    ingredients: meal.ingredients,
    instructions: meal.instructions,
  };
}

export function applyDeliveryDishToMeal(
  meal: Meal,
  dish: DeliveryDishTemplate,
  householdSize: number,
): Meal {
  const cookedSnapshot =
    (meal.mode ?? 'cook') === 'cook' ? extractCookedSnapshot(meal) : meal.cookedFallback;
  const totalPrice = scaleDeliveryPrice(dish.basePrice, householdSize);

  const orderDetails: OrderMealDetails = {
    provider: dish.provider,
    restaurantName: dish.restaurantName,
    deliveryMinutes: dish.deliveryMinutes,
    basePrice: dish.basePrice,
    totalPrice,
    dishDescription: dish.dishDescription,
    deliveryFee: getRestaurantDeliveryFee(dish.restaurantName),
    isGroupOrder: false,
  };

  return {
    ...meal,
    mode: 'order',
    name: dish.dishName,
    prepMinutes: dish.deliveryMinutes,
    calories: dish.calories,
    proteinGrams: dish.protein,
    protein: dish.protein,
    carbs: dish.carbs,
    fat: dish.fat,
    estimatedCost: totalPrice,
    orderDetails,
    cookedFallback: cookedSnapshot,
  };
}

export function computeGroupOrderTotals(
  personDishes: DeliveryDishTemplate[],
  deliveryFee: number,
): {
  dishSubtotal: number;
  deliveryFee: number;
  totalPrice: number;
  averageCalories: number;
  averageProtein: number;
  averageCarbs: number;
  averageFat: number;
  personSelections: PersonOrderSelection[];
} {
  const count = Math.max(1, personDishes.length);
  const dishSubtotal = Number(
    personDishes.reduce((sum, d) => sum + d.basePrice, 0).toFixed(2),
  );
  const safeFee = Number(Math.max(0, deliveryFee).toFixed(2));
  const totalPrice = Number((dishSubtotal + safeFee).toFixed(2));

  const totalCal = personDishes.reduce((sum, d) => sum + d.calories, 0);
  const totalPro = personDishes.reduce((sum, d) => sum + d.protein, 0);
  const totalCarbs = personDishes.reduce((sum, d) => sum + d.carbs, 0);
  const totalFat = personDishes.reduce((sum, d) => sum + d.fat, 0);

  return {
    dishSubtotal,
    deliveryFee: safeFee,
    totalPrice,
    averageCalories: Math.round(totalCal / count),
    averageProtein: Math.round(totalPro / count),
    averageCarbs: Math.round(totalCarbs / count),
    averageFat: Math.round(totalFat / count),
    personSelections: personDishes.map((d, idx) => ({
      personIndex: idx + 1,
      dishKey: d.key,
      dishName: d.dishName,
      price: d.basePrice,
      calories: d.calories,
      protein: d.protein,
      carbs: d.carbs,
      fat: d.fat,
    })),
  };
}

export function applyGroupOrderToMeal(
  meal: Meal,
  params: {
    provider: DeliveryProvider;
    restaurantName: string;
    deliveryMinutes: number;
    deliveryFee: number;
    personDishes: DeliveryDishTemplate[];
  },
): Meal {
  const { provider, restaurantName, deliveryMinutes, deliveryFee, personDishes } = params;
  const cookedSnapshot =
    (meal.mode ?? 'cook') === 'cook' ? extractCookedSnapshot(meal) : meal.cookedFallback;

  const totals = computeGroupOrderTotals(personDishes, deliveryFee);
  const uniqueNames = Array.from(new Set(personDishes.map((d) => d.dishName)));
  const summaryTitle =
    uniqueNames.length === 1
      ? uniqueNames[0]
      : `${uniqueNames[0]} & ${uniqueNames.length - 1} more`;

  const orderDetails: OrderMealDetails = {
    provider,
    restaurantName,
    deliveryMinutes,
    basePrice: totals.dishSubtotal,
    totalPrice: totals.totalPrice,
    deliveryFee: totals.deliveryFee,
    isGroupOrder: true,
    personSelections: totals.personSelections,
    dishDescription: totals.personSelections
      .map((p) => `Person ${p.personIndex}: ${p.dishName}`)
      .join(' · '),
  };

  return {
    ...meal,
    mode: 'order',
    name: summaryTitle,
    prepMinutes: deliveryMinutes,
    calories: totals.averageCalories,
    proteinGrams: totals.averageProtein,
    protein: totals.averageProtein,
    carbs: totals.averageCarbs,
    fat: totals.averageFat,
    estimatedCost: totals.totalPrice,
    orderDetails,
    cookedFallback: cookedSnapshot,
  };
}

export function convertMealToOrder(
  meal: Meal,
  preferences: PlannerPreferences,
  seedOffset = 0,
  preferredProvider?: DeliveryProvider,
): Meal {
  if ((meal.mode ?? 'cook') === 'order' && meal.orderDetails) {
    return meal;
  }

  const targetPerMealCalories =
    preferences.dailyCalorieTarget && preferences.dailyCalorieTarget > 0
      ? Math.round(preferences.dailyCalorieTarget / preferences.mealsPerDay)
      : null;

  const picked = pickDeliveryDish({
    slot: meal.slot,
    diet: preferences.diet,
    targetCalories: targetPerMealCalories,
    maxBudget: preferences.weeklyBudget / Math.max(1, preferences.mealsPerDay * 4),
    householdSize: preferences.householdSize,
    preferredProvider,
    seedOffset,
  });

  return applyDeliveryDishToMeal(meal, picked, preferences.householdSize);
}

export function getDayMealPresetState(dayMeals: Meal[]): 'cook-all' | 'mix' | 'no-cook' {
  if (dayMeals.length === 0) return 'cook-all';
  const orderedCount = dayMeals.filter((m) => (m.mode ?? 'cook') === 'order').length;
  if (orderedCount === 0) return 'cook-all';
  if (orderedCount === dayMeals.length) return 'no-cook';
  return 'mix';
}

export function isNoCookDay(dayMeals: Meal[]): boolean {
  return dayMeals.length > 0 && dayMeals.every((m) => (m.mode ?? 'cook') === 'order');
}
