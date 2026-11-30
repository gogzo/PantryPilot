import {
  applyDeliveryDishToMeal,
  convertMealToOrder,
  pickDeliveryDish,
} from '../data/deliveryCatalog';
import { GROCERY_PRODUCTS, SUPERMARKETS } from '../data/supermarkets';
import {
  DeliveryProvider,
  DietPreference,
  Meal,
  MealIngredient,
  MealPlan,
  MealSourceMode,
  PantryItem,
  PlannerPreferences,
  WeeklyRhythm,
} from '../types/pantry';
import {
  findBestProductMatch,
  findMatchingPantryItem,
  getStoresWithinRadius,
  normalizeName,
  scaleIngredientAmount,
} from './optimizer';

interface LocalRecipeTemplate {
  key: string;
  slot: Meal['slot'];
  name: string;
  diets: DietPreference[];
  prepMinutes: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  ingredients: MealIngredient[];
  instructions: string[];
}

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
] as const;

export const LOCAL_RECIPES: LocalRecipeTemplate[] = [
  // ================= BREAKFAST =================
  {
    key: 'bf-spinach-scramble',
    slot: 'Breakfast',
    name: 'Spinach & Mushroom Egg Scramble',
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 12,
    calories: 380,
    protein: 24,
    carbs: 8,
    fat: 27,
    ingredients: [
      { name: 'Eggs', amount: '6 large', aisle: 'Dairy' },
      { name: 'Spinach', amount: '120g', aisle: 'Produce' },
      { name: 'Cremini Mushrooms', amount: '150g', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Warm olive oil in a non-stick skillet and sauté sliced mushrooms for 4 minutes.',
      'Toss in fresh spinach until wilted, then pour in whisked eggs.',
      'Gently fold over medium-low heat until soft curds form and serve hot.',
    ],
  },
  {
    key: 'bf-greek-yogurt-bowl',
    slot: 'Breakfast',
    name: 'Greek Yogurt Berry & Oat Bowl',
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 5,
    calories: 360,
    protein: 22,
    carbs: 46,
    fat: 9,
    ingredients: [
      { name: 'Plain Greek Yogurt', amount: '450g', aisle: 'Dairy' },
      { name: 'Frozen Mixed Berries', amount: '200g', aisle: 'Produce' },
      { name: 'Rolled Oats', amount: '90g', aisle: 'Pantry' },
      { name: 'Wildflower Honey / Maple', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Spoon Greek yogurt into bowls and top with thawed or warm berries.',
      'Sprinkle rolled oats over the top for crunch.',
      'Drizzle with honey or maple syrup before serving.',
    ],
  },
  {
    key: 'bf-pb-banana-oats',
    slot: 'Breakfast',
    name: 'Peanut Butter Banana Overnight Oats',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
    prepMinutes: 8,
    calories: 440,
    protein: 15,
    carbs: 62,
    fat: 15,
    ingredients: [
      { name: 'Rolled Oats', amount: '180g', aisle: 'Pantry' },
      { name: 'Unsweetened Oat Milk', amount: '450ml', aisle: 'Dairy' },
      { name: 'Bananas', amount: '2 medium', aisle: 'Produce' },
      { name: 'Natural Peanut Butter', amount: '3 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Stir rolled oats and oat milk together in jars or bowls.',
      'Swirl in peanut butter and chill overnight or simmer 5 minutes for hot oatmeal.',
      'Top with sliced bananas right before serving.',
    ],
  },
  {
    key: 'bf-tofu-spinach-scramble',
    slot: 'Breakfast',
    name: 'Tofu & Spinach Breakfast Scramble',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 14,
    calories: 370,
    protein: 24,
    carbs: 14,
    fat: 24,
    ingredients: [
      { name: 'Extra-Firm Tofu', amount: '350g', aisle: 'Proteins' },
      { name: 'Spinach', amount: '150g', aisle: 'Produce' },
      { name: 'Bell Peppers', amount: '1 medium', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Sauté diced bell pepper in olive oil for 3 minutes.',
      'Crumble extra-firm tofu into the skillet with a pinch of turmeric, salt, and pepper.',
      'Fold in spinach for 2 minutes until bright green and serve warm.',
    ],
  },
  {
    key: 'bf-apple-oat-bowl',
    slot: 'Breakfast',
    name: 'Warm Apple Cinnamon Oat Bowl',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
    prepMinutes: 10,
    calories: 350,
    protein: 11,
    carbs: 56,
    fat: 10,
    ingredients: [
      { name: 'Rolled Oats', amount: '180g', aisle: 'Pantry' },
      { name: 'Gala Apples', amount: '2 medium', aisle: 'Produce' },
      { name: 'Unsweetened Oat Milk', amount: '400ml', aisle: 'Dairy' },
      { name: 'Natural Peanut Butter', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Simmer rolled oats with diced apples and oat milk for 6–8 minutes.',
      'Stir until creamy and apples soften.',
      'Finish with a spoonful of peanut butter on each bowl.',
    ],
  },
  {
    key: 'bf-sweet-potato-hash',
    slot: 'Breakfast',
    name: 'Sweet Potato, Spinach & Black Bean Hash',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 20,
    calories: 420,
    protein: 16,
    carbs: 64,
    fat: 11,
    ingredients: [
      { name: 'Sweet Potatoes', amount: '450g', aisle: 'Produce' },
      { name: 'Black Beans', amount: '1 can', aisle: 'Proteins' },
      { name: 'Spinach', amount: '100g', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Dice sweet potatoes small and pan-roast in olive oil for 12 minutes until tender.',
      'Stir in rinsed black beans and warm through for 3 minutes.',
      'Toss in spinach until wilted and serve.',
    ],
  },
  {
    key: 'bf-avocado-egg-toast',
    slot: 'Breakfast',
    name: 'Avocado & Egg Whole Grain Toast',
    diets: ['Balanced', 'Vegetarian', 'High-Protein'],
    prepMinutes: 10,
    calories: 430,
    protein: 19,
    carbs: 34,
    fat: 24,
    ingredients: [
      { name: 'Whole Grain Bread Loaf', amount: '6 slices', aisle: 'Pantry' },
      { name: 'Eggs', amount: '6 large', aisle: 'Dairy' },
      { name: 'Avocados', amount: '1 large', aisle: 'Produce' },
      { name: 'Lemons', amount: '1', aisle: 'Produce' },
    ],
    instructions: [
      'Toast whole grain bread slices until crisp.',
      'Mash avocado with a squeeze of lemon juice and pinch of salt.',
      'Fry or poach eggs and layer over the avocado toast.',
    ],
  },
  {
    key: 'bf-tomato-feta-eggs',
    slot: 'Breakfast',
    name: 'Tomato & Feta Baked Eggs',
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 16,
    calories: 390,
    protein: 22,
    carbs: 11,
    fat: 28,
    ingredients: [
      { name: 'Eggs', amount: '6 large', aisle: 'Dairy' },
      { name: 'Vine Tomatoes', amount: '250g', aisle: 'Produce' },
      { name: 'Feta Cheese', amount: '80g', aisle: 'Dairy' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Sauté chopped tomatoes in olive oil for 5 minutes until saucy.',
      'Crack eggs into the skillet, crumble feta around them, and cover 4–5 minutes.',
      'Serve warm straight from the skillet.',
    ],
  },

  // ================= LUNCH =================
  {
    key: 'lu-spinach-frittata',
    slot: 'Lunch',
    name: 'Spinach & Feta Frittata',
    diets: ['Balanced', 'Vegetarian', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 20,
    calories: 460,
    protein: 26,
    carbs: 14,
    fat: 32,
    ingredients: [
      { name: 'Eggs', amount: '6 large', aisle: 'Dairy' },
      { name: 'Spinach', amount: '150g', aisle: 'Produce' },
      { name: 'Yellow Onions', amount: '1 medium', aisle: 'Produce' },
      { name: 'Feta Cheese', amount: '100g', aisle: 'Dairy' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Preheat oven to 190°C and sauté diced onion in olive oil until soft.',
      'Wilt spinach into the pan, pour whisked eggs on top, and crumble feta.',
      'Bake 10–12 minutes until set and lightly golden.',
    ],
  },
  {
    key: 'lu-chickpea-pasta',
    slot: 'Lunch',
    name: 'Chickpea & Spinach Tomato Pasta',
    diets: ['Balanced', 'Vegetarian', 'Vegan'],
    prepMinutes: 18,
    calories: 560,
    protein: 21,
    carbs: 84,
    fat: 14,
    ingredients: [
      { name: 'Pasta', amount: '300g', aisle: 'Pantry' },
      { name: 'Diced Tomatoes', amount: '1 can', aisle: 'Pantry' },
      { name: 'Chickpeas', amount: '1 can', aisle: 'Proteins' },
      { name: 'Spinach', amount: '100g', aisle: 'Produce' },
      { name: 'Garlic', amount: '2 cloves', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Boil pasta in salted water until al dente.',
      'Simmer minced garlic, diced tomatoes, and chickpeas in olive oil for 8 minutes.',
      'Toss pasta and fresh spinach into the sauce until wilted.',
    ],
  },
  {
    key: 'lu-egg-fried-rice',
    slot: 'Lunch',
    name: 'Egg Fried Rice with Carrots & Peas',
    diets: ['Balanced', 'Vegetarian'],
    prepMinutes: 15,
    calories: 520,
    protein: 19,
    carbs: 72,
    fat: 16,
    ingredients: [
      { name: 'Rice', amount: '300g cooked', aisle: 'Pantry' },
      { name: 'Eggs', amount: '4 large', aisle: 'Dairy' },
      { name: 'Carrots', amount: '2 medium', aisle: 'Produce' },
      { name: 'Frozen Peas', amount: '150g', aisle: 'Pantry' },
      { name: 'Soy Sauce', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Scramble eggs in a hot oiled skillet and set aside.',
      'Stir-fry diced carrots and peas for 3–4 minutes until tender-crisp.',
      'Toss in rice, soy sauce, and eggs on high heat for 3 minutes.',
    ],
  },
  {
    key: 'lu-med-pita',
    slot: 'Lunch',
    name: 'Mediterranean Cucumber & Feta Pita',
    diets: ['Balanced', 'Vegetarian'],
    prepMinutes: 12,
    calories: 480,
    protein: 18,
    carbs: 56,
    fat: 19,
    ingredients: [
      { name: 'Pita Bread', amount: '3', aisle: 'Pantry' },
      { name: 'Chickpeas', amount: '1 can', aisle: 'Proteins' },
      { name: 'English Cucumber', amount: '1', aisle: 'Produce' },
      { name: 'Vine Tomatoes', amount: '200g', aisle: 'Produce' },
      { name: 'Feta Cheese', amount: '100g', aisle: 'Dairy' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Warm pita pockets lightly in a dry skillet.',
      'Toss diced cucumber, tomatoes, chickpeas, feta, and olive oil together.',
      'Stuff into warm pitas and serve.',
    ],
  },
  {
    key: 'lu-tuna-melt',
    slot: 'Lunch',
    name: 'Tuna & Cheddar Melt Tortillas',
    diets: ['Balanced', 'High-Protein'],
    prepMinutes: 12,
    calories: 510,
    protein: 32,
    carbs: 40,
    fat: 23,
    ingredients: [
      { name: 'Chunk Light Tuna', amount: '2 cans', aisle: 'Proteins' },
      { name: 'Tortillas', amount: '4', aisle: 'Pantry' },
      { name: 'Sharp Cheddar Cheese', amount: '100g', aisle: 'Dairy' },
      { name: 'Yellow Onions', amount: '1 small', aisle: 'Produce' },
      { name: 'Lemons', amount: '1', aisle: 'Produce' },
    ],
    instructions: [
      'Mix drained tuna with diced onion, lemon juice, and black pepper.',
      'Spoon onto tortillas with shredded cheddar and fold in half.',
      'Toast in a skillet 2 minutes per side until melted and crisp.',
    ],
  },
  {
    key: 'lu-soy-noodles',
    slot: 'Lunch',
    name: 'Carrot & Spinach Soy Garlic Noodles',
    diets: ['Balanced', 'Vegetarian', 'Vegan'],
    prepMinutes: 16,
    calories: 530,
    protein: 17,
    carbs: 78,
    fat: 15,
    ingredients: [
      { name: 'Pasta', amount: '300g', aisle: 'Pantry' },
      { name: 'Carrots', amount: '2 medium', aisle: 'Produce' },
      { name: 'Spinach', amount: '100g', aisle: 'Produce' },
      { name: 'Garlic', amount: '3 cloves', aisle: 'Produce' },
      { name: 'Soy Sauce', amount: '2 tbsp', aisle: 'Pantry' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Cook pasta according to package directions.',
      'Sauté ribboned carrots and garlic in olive oil for 4 minutes.',
      'Toss noodles, soy sauce, and spinach together until glossy.',
    ],
  },
  {
    key: 'lu-shakshuka-pita',
    slot: 'Lunch',
    name: 'Shakshuka Baked Eggs & Pita',
    diets: ['Balanced', 'Vegetarian', 'High-Protein'],
    prepMinutes: 20,
    calories: 490,
    protein: 22,
    carbs: 48,
    fat: 22,
    ingredients: [
      { name: 'Eggs', amount: '6 large', aisle: 'Dairy' },
      { name: 'Diced Tomatoes', amount: '1 can', aisle: 'Pantry' },
      { name: 'Yellow Onions', amount: '1', aisle: 'Produce' },
      { name: 'Bell Peppers', amount: '1', aisle: 'Produce' },
      { name: 'Pita Bread', amount: '3', aisle: 'Pantry' },
    ],
    instructions: [
      'Sauté onions and bell pepper in olive oil until tender.',
      'Pour in diced tomatoes and simmer 8 minutes until thickened.',
      'Crack in eggs, cover 5 minutes until whites set, and serve with warm pita.',
    ],
  },
  {
    key: 'lu-quinoa-bean-bowl',
    slot: 'Lunch',
    name: 'Quinoa, Black Bean & Avocado Bowl',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 18,
    calories: 590,
    protein: 21,
    carbs: 74,
    fat: 22,
    ingredients: [
      { name: 'Tri-Color Quinoa', amount: '250g', aisle: 'Pantry' },
      { name: 'Black Beans', amount: '1 can', aisle: 'Proteins' },
      { name: 'Avocados', amount: '1', aisle: 'Produce' },
      { name: 'Sweet Corn Kernels', amount: '1 can', aisle: 'Pantry' },
      { name: 'Lemons', amount: '1', aisle: 'Produce' },
    ],
    instructions: [
      'Simmer rinsed quinoa in water for 14 minutes until fluffy.',
      'Warm black beans and sweet corn in a small pan.',
      'Assemble bowls with diced avocado and a squeeze of fresh lemon.',
    ],
  },
  {
    key: 'lu-lentil-spinach-soup',
    slot: 'Lunch',
    name: 'Red Lentil, Spinach & Lemon Soup',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 22,
    calories: 470,
    protein: 23,
    carbs: 64,
    fat: 12,
    ingredients: [
      { name: 'Red & Brown Lentils', amount: '250g', aisle: 'Proteins' },
      { name: 'Spinach', amount: '120g', aisle: 'Produce' },
      { name: 'Carrots', amount: '2 medium', aisle: 'Produce' },
      { name: 'Yellow Onions', amount: '1', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Sauté diced onion and carrots in olive oil for 5 minutes.',
      'Add lentils and 900ml water or broth; simmer 15 minutes until tender.',
      'Stir in spinach and a squeeze of lemon right before serving.',
    ],
  },
  {
    key: 'lu-chicken-romaine-salad',
    slot: 'Lunch',
    name: 'Lemon Herb Chicken & Romaine Salad',
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 16,
    calories: 460,
    protein: 38,
    carbs: 14,
    fat: 27,
    ingredients: [
      { name: 'Chicken Breast Fillets', amount: '400g', aisle: 'Proteins' },
      { name: 'Romaine Hearts', amount: '2 heads', aisle: 'Produce' },
      { name: 'English Cucumber', amount: '1', aisle: 'Produce' },
      { name: 'Lemons', amount: '1', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Sear seasoned chicken breast in olive oil 5–6 minutes per side and slice.',
      'Chop romaine hearts and cucumber into crisp bite-sized pieces.',
      'Toss with olive oil, lemon juice, and warm sliced chicken.',
    ],
  },
  {
    key: 'lu-edamame-rice-bowl',
    slot: 'Lunch',
    name: 'Edamame, Carrot & Avocado Rice Bowl',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 15,
    calories: 550,
    protein: 21,
    carbs: 68,
    fat: 21,
    ingredients: [
      { name: 'Rice', amount: '250g', aisle: 'Pantry' },
      { name: 'Shelled Edamame', amount: '250g', aisle: 'Proteins' },
      { name: 'Carrots', amount: '2 medium', aisle: 'Produce' },
      { name: 'Avocados', amount: '1', aisle: 'Produce' },
      { name: 'Lemons', amount: '1', aisle: 'Produce' },
    ],
    instructions: [
      'Cook rice and steam edamame for the final 4 minutes.',
      'Grate carrots and slice avocado.',
      'Build rice bowls with olive oil, lemon juice, and black pepper.',
    ],
  },
  {
    key: 'lu-zucchini-pesto-rice',
    slot: 'Lunch',
    name: 'Pesto Zucchini & Chickpea Rice Bowl',
    diets: ['Balanced', 'Vegetarian', 'Gluten-Free'],
    prepMinutes: 16,
    calories: 520,
    protein: 18,
    carbs: 64,
    fat: 21,
    ingredients: [
      { name: 'Rice', amount: '250g', aisle: 'Pantry' },
      { name: 'Zucchini', amount: '2', aisle: 'Produce' },
      { name: 'Chickpeas', amount: '1 can', aisle: 'Proteins' },
      { name: 'Basil Pesto', amount: '3 tbsp', aisle: 'Pantry' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Cook rice according to package directions.',
      'Sauté sliced zucchini and chickpeas in olive oil for 6 minutes.',
      'Stir basil pesto through warm rice and veggies.',
    ],
  },

  // ================= DINNER =================
  {
    key: 'dn-garlic-chicken-rice',
    slot: 'Dinner',
    name: 'Garlic Herb Chicken & Rice Bowl',
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 25,
    calories: 650,
    protein: 40,
    carbs: 66,
    fat: 23,
    ingredients: [
      { name: 'Chicken Thighs', amount: '400g', aisle: 'Proteins' },
      { name: 'Rice', amount: '300g', aisle: 'Pantry' },
      { name: 'Broccoli', amount: '250g', aisle: 'Produce' },
      { name: 'Garlic', amount: '3 cloves', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Simmer rice with water for 15 minutes until fluffy.',
      'Sear diced chicken thighs in olive oil with minced garlic for 7 minutes.',
      'Toss in broccoli florets for the final 4 minutes and serve over rice.',
    ],
  },
  {
    key: 'dn-black-bean-skillet',
    slot: 'Dinner',
    name: 'Black Bean & Bell Pepper Skillet',
    diets: ['Balanced', 'Vegetarian', 'Gluten-Free'],
    prepMinutes: 22,
    calories: 590,
    protein: 24,
    carbs: 76,
    fat: 19,
    ingredients: [
      { name: 'Black Beans', amount: '1 can', aisle: 'Proteins' },
      { name: 'Bell Peppers', amount: '1 large', aisle: 'Produce' },
      { name: 'Yellow Onions', amount: '1 large', aisle: 'Produce' },
      { name: 'Rice', amount: '250g', aisle: 'Pantry' },
      { name: 'Sharp Cheddar Cheese', amount: '100g', aisle: 'Dairy' },
    ],
    instructions: [
      'Cook rice according to package directions.',
      'Sauté sliced onion and bell pepper for 5 minutes, then simmer with black beans.',
      'Top with shredded cheddar and serve over warm rice.',
    ],
  },
  {
    key: 'dn-broccoli-tomato-penne',
    slot: 'Dinner',
    name: 'Garlic Broccoli & Tomato Penne',
    diets: ['Balanced', 'Vegetarian', 'Vegan'],
    prepMinutes: 20,
    calories: 570,
    protein: 19,
    carbs: 84,
    fat: 16,
    ingredients: [
      { name: 'Pasta', amount: '350g', aisle: 'Pantry' },
      { name: 'Broccoli', amount: '250g', aisle: 'Produce' },
      { name: 'Vine Tomatoes', amount: '250g', aisle: 'Produce' },
      { name: 'Garlic', amount: '3 cloves', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Boil pasta in salted water, adding broccoli florets for the final 3 minutes.',
      'Blister halved tomatoes with minced garlic in olive oil for 5 minutes.',
      'Toss pasta and broccoli with the garlic tomato pan sauce.',
    ],
  },
  {
    key: 'dn-lentil-coconut-curry',
    slot: 'Dinner',
    name: 'Red Lentil Coconut Curry',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 25,
    calories: 640,
    protein: 24,
    carbs: 80,
    fat: 23,
    ingredients: [
      { name: 'Red & Brown Lentils', amount: '250g', aisle: 'Proteins' },
      { name: 'Coconut Milk', amount: '1 can', aisle: 'Pantry' },
      { name: 'Curry Paste / Powder', amount: '2 tbsp', aisle: 'Pantry' },
      { name: 'Yellow Onions', amount: '1 medium', aisle: 'Produce' },
      { name: 'Rice', amount: '250g', aisle: 'Pantry' },
    ],
    instructions: [
      'Sauté diced onion with curry paste in olive oil for 3 minutes.',
      'Add lentils, coconut milk, and 300ml water; simmer 15–18 minutes.',
      'Serve hot alongside steamed rice.',
    ],
  },
  {
    key: 'dn-bean-quesadillas',
    slot: 'Dinner',
    name: 'Black Bean & Pepper Quesadillas',
    diets: ['Balanced', 'Vegetarian'],
    prepMinutes: 18,
    calories: 610,
    protein: 24,
    carbs: 68,
    fat: 25,
    ingredients: [
      { name: 'Black Beans', amount: '1 can', aisle: 'Proteins' },
      { name: 'Tortillas', amount: '4', aisle: 'Pantry' },
      { name: 'Bell Peppers', amount: '1', aisle: 'Produce' },
      { name: 'Sharp Cheddar Cheese', amount: '100g', aisle: 'Dairy' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Sauté sliced bell pepper in olive oil for 4 minutes, then fold in black beans.',
      'Spread filling and cheddar across tortillas and fold over.',
      'Crisp in a skillet 2–3 minutes per side and slice into wedges.',
    ],
  },
  {
    key: 'dn-tofu-stirfry',
    slot: 'Dinner',
    name: 'Crispy Tofu & Bell Pepper Stir-Fry',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 22,
    calories: 590,
    protein: 27,
    carbs: 66,
    fat: 22,
    ingredients: [
      { name: 'Extra-Firm Tofu', amount: '400g', aisle: 'Proteins' },
      { name: 'Bell Peppers', amount: '1', aisle: 'Produce' },
      { name: 'Carrots', amount: '2', aisle: 'Produce' },
      { name: 'Fresh Ginger Root', amount: '1 tbsp', aisle: 'Produce' },
      { name: 'Rice', amount: '250g', aisle: 'Pantry' },
    ],
    instructions: [
      'Press tofu dry, cube, and pan-sear in oil until golden on all sides.',
      'Stir-fry sliced bell peppers, carrots, and grated ginger for 4 minutes.',
      'Return tofu to the skillet, season, and serve over steamed rice.',
    ],
  },
  {
    key: 'dn-lemon-roasted-chicken',
    slot: 'Dinner',
    name: 'Lemon Herb Roasted Chicken & Potatoes',
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 35,
    calories: 680,
    protein: 38,
    carbs: 60,
    fat: 30,
    ingredients: [
      { name: 'Chicken Thighs', amount: '400g', aisle: 'Proteins' },
      { name: 'Yukon Gold Potatoes', amount: '750g', aisle: 'Produce' },
      { name: 'Lemons', amount: '1', aisle: 'Produce' },
      { name: 'Garlic', amount: '4 cloves', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Toss cubed potatoes and chicken thighs with olive oil, lemon juice, and garlic.',
      'Roast on a sheet pan at 200°C for 30–35 minutes until golden.',
      'Rest 5 minutes before serving with pan juices.',
    ],
  },
  {
    key: 'dn-salmon-broccoli',
    slot: 'Dinner',
    name: 'Pan-Seared Salmon with Garlic Broccoli',
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 20,
    calories: 630,
    protein: 40,
    carbs: 42,
    fat: 32,
    ingredients: [
      { name: 'Atlantic Salmon Fillets', amount: '400g', aisle: 'Proteins' },
      { name: 'Broccoli', amount: '350g', aisle: 'Produce' },
      { name: 'Yukon Gold Potatoes', amount: '500g', aisle: 'Produce' },
      { name: 'Lemons', amount: '1', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Boil or pan-roast diced potatoes until fork-tender.',
      'Sear salmon fillets skin-side down in olive oil for 4 minutes, flip for 2 minutes.',
      'Sauté broccoli in the pan and finish everything with fresh lemon juice.',
    ],
  },
  {
    key: 'dn-turkey-taco-bowls',
    slot: 'Dinner',
    name: 'Lean Turkey & Black Bean Rice Bowls',
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 22,
    calories: 610,
    protein: 38,
    carbs: 64,
    fat: 20,
    ingredients: [
      { name: 'Lean Ground Turkey', amount: '450g', aisle: 'Proteins' },
      { name: 'Black Beans', amount: '1 can', aisle: 'Proteins' },
      { name: 'Rice', amount: '250g', aisle: 'Pantry' },
      { name: 'Roasted Tomato Salsa', amount: '200g', aisle: 'Pantry' },
      { name: 'Bell Peppers', amount: '1', aisle: 'Produce' },
    ],
    instructions: [
      'Brown ground turkey with diced bell pepper in a skillet for 7 minutes.',
      'Stir in rinsed black beans and salsa; simmer 4 minutes.',
      'Spoon over steamed rice and serve.',
    ],
  },
  {
    key: 'dn-chickpea-sweet-potato',
    slot: 'Dinner',
    name: 'Chickpea & Sweet Potato Coconut Stew',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'Gluten-Free'],
    prepMinutes: 26,
    calories: 570,
    protein: 18,
    carbs: 76,
    fat: 21,
    ingredients: [
      { name: 'Sweet Potatoes', amount: '500g', aisle: 'Produce' },
      { name: 'Chickpeas', amount: '1 can', aisle: 'Proteins' },
      { name: 'Coconut Milk', amount: '1 can', aisle: 'Pantry' },
      { name: 'Spinach', amount: '120g', aisle: 'Produce' },
      { name: 'Garlic', amount: '3 cloves', aisle: 'Produce' },
    ],
    instructions: [
      'Simmer cubed sweet potatoes, garlic, and coconut milk for 14 minutes.',
      'Add drained chickpeas and cook 5 minutes until thickened.',
      'Fold in fresh spinach until wilted and serve warm.',
    ],
  },
  {
    key: 'dn-mushroom-spinach-pasta',
    slot: 'Dinner',
    name: 'Garlic Mushroom & Spinach Pasta',
    diets: ['Balanced', 'Vegetarian', 'Vegan'],
    prepMinutes: 20,
    calories: 560,
    protein: 18,
    carbs: 82,
    fat: 17,
    ingredients: [
      { name: 'Pasta', amount: '350g', aisle: 'Pantry' },
      { name: 'Cremini Mushrooms', amount: '250g', aisle: 'Produce' },
      { name: 'Spinach', amount: '150g', aisle: 'Produce' },
      { name: 'Garlic', amount: '3 cloves', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Boil pasta in salted water until al dente, saving a splash of pasta water.',
      'Brown sliced mushrooms with minced garlic in olive oil for 6 minutes.',
      'Toss pasta, spinach, and pasta water together until silky.',
    ],
  },
  {
    key: 'dn-shrimp-rice-noodles',
    slot: 'Dinner',
    name: 'Garlic Ginger Shrimp & Rice Noodles',
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 18,
    calories: 540,
    protein: 33,
    carbs: 70,
    fat: 13,
    ingredients: [
      { name: 'Frozen Peeled Shrimp', amount: '400g', aisle: 'Proteins' },
      { name: 'Rice Noodles', amount: '300g', aisle: 'Pantry' },
      { name: 'Carrots', amount: '2 medium', aisle: 'Produce' },
      { name: 'Fresh Ginger Root', amount: '1 tbsp', aisle: 'Produce' },
      { name: 'Green Onions', amount: '3 stalks', aisle: 'Produce' },
    ],
    instructions: [
      'Soak or boil rice noodles according to package instructions.',
      'Sear thawed shrimp with grated ginger and julienned carrots for 4 minutes.',
      'Toss noodles and sliced green onions into the skillet and serve.',
    ],
  },
  {
    key: 'dn-tempeh-rice-bowl',
    slot: 'Dinner',
    name: 'Seared Tempeh, Broccoli & Rice Bowl',
    diets: ['Balanced', 'Vegetarian', 'Vegan', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 22,
    calories: 580,
    protein: 28,
    carbs: 66,
    fat: 22,
    ingredients: [
      { name: 'Organic Tempeh', amount: '240g', aisle: 'Proteins' },
      { name: 'Rice', amount: '250g', aisle: 'Pantry' },
      { name: 'Broccoli', amount: '250g', aisle: 'Produce' },
      { name: 'Carrots', amount: '2 medium', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '2 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Cook rice according to package instructions.',
      'Slice tempeh and sear in olive oil 3–4 minutes per side until browned.',
      'Steam-sauté broccoli and carrots, then serve together over rice.',
    ],
  },
  {
    key: 'dn-beef-pepper-skillet',
    slot: 'Dinner',
    name: 'Lean Beef & Bell Pepper Potato Skillet',
    diets: ['Balanced', 'High-Protein', 'Gluten-Free'],
    prepMinutes: 25,
    calories: 660,
    protein: 36,
    carbs: 54,
    fat: 32,
    ingredients: [
      { name: 'Lean Ground Beef', amount: '450g', aisle: 'Proteins' },
      { name: 'Yukon Gold Potatoes', amount: '500g', aisle: 'Produce' },
      { name: 'Bell Peppers', amount: '1 large', aisle: 'Produce' },
      { name: 'Yellow Onions', amount: '1', aisle: 'Produce' },
      { name: 'Olive Oil', amount: '1 tbsp', aisle: 'Pantry' },
    ],
    instructions: [
      'Pan-cook small potato cubes in olive oil for 10 minutes until tender.',
      'Brown ground beef with diced onion and bell pepper in the same skillet.',
      'Combine and season generously before serving.',
    ],
  },
];

function getReferenceStoreId(maxDistanceMeters: number) {
  const { storesInRange } = getStoresWithinRadius(SUPERMARKETS, maxDistanceMeters);
  return storesInRange[0]?.id ?? 'freshmart';
}

function estimateRecipeCost(
  recipe: LocalRecipeTemplate,
  pantryItems: PantryItem[],
  householdSize: number,
  maxDistanceMeters: number,
): number {
  const storeId = getReferenceStoreId(maxDistanceMeters);
  const scale = Math.max(0.34, householdSize / 3);
  let total = 0;

  for (const ing of recipe.ingredients) {
    if (findMatchingPantryItem(ing.name, pantryItems)) {
      continue;
    }
    const product = findBestProductMatch(ing.name, ing.aisle, GROCERY_PRODUCTS);
    const unitPrice = product.prices[storeId] ?? 2.99;
    total += unitPrice * 0.55 * scale;
  }

  return Number(Math.max(1.2, total).toFixed(2));
}

function materializeMeal(
  recipe: LocalRecipeTemplate,
  dayIndex: number,
  slotIndex: number,
  pantryItems: PantryItem[],
  householdSize: number,
  maxDistanceMeters: number,
  idPrefix = 'local',
): Meal {
  return {
    id: `${idPrefix}-${dayIndex}-${slotIndex}-${recipe.key}`,
    slot: recipe.slot,
    mode: 'cook',
    name: recipe.name,
    prepMinutes: recipe.prepMinutes,
    calories: recipe.calories,
    proteinGrams: recipe.protein,
    protein: recipe.protein,
    carbs: recipe.carbs,
    fat: recipe.fat,
    estimatedCost: estimateRecipeCost(recipe, pantryItems, householdSize, maxDistanceMeters),
    baseServings: householdSize,
    ingredients: recipe.ingredients.map((ing) => ({
      ...ing,
      amount: scaleIngredientAmount(ing.amount, householdSize, 3),
    })),
    instructions: [...recipe.instructions],
  };
}

function getSlotsForCount(mealsPerDay: 1 | 2 | 3): Array<Meal['slot']> {
  if (mealsPerDay === 1) return ['Dinner'];
  if (mealsPerDay === 2) return ['Lunch', 'Dinner'];
  return ['Breakfast', 'Lunch', 'Dinner'];
}

function shouldOrderSlotForRhythm(
  rhythm: WeeklyRhythm,
  dayIdx: number,
  slot: Meal['slot'],
  mealsPerDay: 1 | 2 | 3,
): boolean {
  if (rhythm === 'mostly-cook') {
    // Keep almost all meals home-cooked; Friday dinner is an optional Wolt/Korpa treat
    return dayIdx === 4 && slot === 'Dinner';
  }

  if (rhythm === 'mostly-order') {
    // Busy week: Wed (2), Fri (4), Sat (5) are full No-Cook Days; Thu & Tue/Sun mix in a few orders
    if (dayIdx === 2 || dayIdx === 4 || dayIdx === 5) return true;
    if (dayIdx === 3) return slot !== 'Breakfast';
    if (dayIdx === 1 && mealsPerDay >= 2) return slot === 'Lunch';
    if (dayIdx === 6 && mealsPerDay === 3) return slot === 'Dinner';
    return false;
  }

  // 'balanced-mix': ~30-40% Wolt/Korpa orders mid-week & weekend while using pantry early
  if (dayIdx === 1 && slot === 'Lunch' && mealsPerDay >= 2) return true; // Tue Lunch
  if (dayIdx === 2 && slot === 'Dinner') return true; // Wed Dinner
  if (dayIdx === 4 && slot === 'Dinner') return true; // Fri Dinner
  if (dayIdx === 5 && slot === 'Lunch' && mealsPerDay >= 2) return true; // Sat Lunch
  if (dayIdx === 6 && slot === 'Breakfast' && mealsPerDay === 3) return true; // Sun Breakfast
  return false;
}

export function buildLocalMealPlan(
  preferences: PlannerPreferences,
  pantryItems: PantryItem[],
): MealPlan {
  const safeHousehold = Math.min(8, Math.max(1, Math.round(preferences.householdSize || 3)));
  const safeBudget = Math.min(300, Math.max(30, Math.round(preferences.weeklyBudget || 80)));
  const mealsPerDay = ([1, 2, 3].includes(preferences.mealsPerDay)
    ? preferences.mealsPerDay
    : 2) as 1 | 2 | 3;
  const rhythm: WeeklyRhythm = preferences.weeklyRhythm || 'balanced-mix';
  const slots = getSlotsForCount(mealsPerDay);
  const targetPerMealBudget = safeBudget / (7 * slots.length);
  const targetPerMealCalories =
    preferences.dailyCalorieTarget && preferences.dailyCalorieTarget > 0
      ? preferences.dailyCalorieTarget / slots.length
      : null;

  const usedProductIds = new Set<string>();
  const recentKeysBySlot: Record<Meal['slot'], string[]> = {
    Breakfast: [],
    Lunch: [],
    Dinner: [],
  };

  let orderSequence = 0;

  const days = DAYS_OF_WEEK.map((dayName, dayIdx) => {
    const meals: Meal[] = slots.map((slot, slotIdx) => {
      const pool = LOCAL_RECIPES.filter(
        (r) => r.slot === slot && r.diets.includes(preferences.diet),
      );
      const candidates = pool.length > 0 ? pool : LOCAL_RECIPES.filter((r) => r.slot === slot);

      let bestRecipe = candidates[0];
      let bestScore = -Infinity;

      for (const candidate of candidates) {
        let score = 0;

        // Avoid repeating same recipe within the last 3 days
        const recentIdx = recentKeysBySlot[slot].lastIndexOf(candidate.key);
        if (recentIdx !== -1) {
          const distance = recentKeysBySlot[slot].length - recentIdx;
          if (distance <= 3) {
            score -= 60 / distance;
          }
        }

        // Prioritize pantry items (especially useSoon early in the week)
        for (const ing of candidate.ingredients) {
          const pantryMatch = findMatchingPantryItem(ing.name, pantryItems);
          if (pantryMatch) {
            score += pantryMatch.useSoon ? (dayIdx < 3 ? 28 : 16) : 12;
          } else {
            const product = findBestProductMatch(ing.name, ing.aisle, GROCERY_PRODUCTS);
            if (usedProductIds.has(product.id)) {
              score += 6;
            }
          }
        }

        // Budget alignment
        const cost = estimateRecipeCost(
          candidate,
          pantryItems,
          safeHousehold,
          preferences.maxDistanceMeters,
        );
        if (cost <= targetPerMealBudget) {
          score += 8;
        } else {
          score -= (cost - targetPerMealBudget) * 5;
        }

        // Calorie target alignment (gentle nudge toward user's daily target)
        if (targetPerMealCalories !== null) {
          const diff = Math.abs(candidate.calories - targetPerMealCalories);
          score -= diff * 0.02;
        }

        score += ((candidate.name.length + dayIdx * 3) % 5) * 0.25;

        if (score > bestScore) {
          bestScore = score;
          bestRecipe = candidate;
        }
      }

      const cookedMeal = materializeMeal(
        bestRecipe,
        dayIdx,
        slotIdx,
        pantryItems,
        safeHousehold,
        preferences.maxDistanceMeters,
      );

      if (shouldOrderSlotForRhythm(rhythm, dayIdx, slot, mealsPerDay)) {
        const provider: DeliveryProvider = orderSequence % 2 === 0 ? 'Wolt' : 'Korpa';
        orderSequence += 1;
        return convertMealToOrder(
          cookedMeal,
          { ...preferences, householdSize: safeHousehold, mealsPerDay },
          orderSequence,
          provider,
        );
      }

      recentKeysBySlot[slot].push(bestRecipe.key);
      for (const ing of bestRecipe.ingredients) {
        if (!findMatchingPantryItem(ing.name, pantryItems)) {
          const prod = findBestProductMatch(ing.name, ing.aisle, GROCERY_PRODUCTS);
          usedProductIds.add(prod.id);
        }
      }

      return cookedMeal;
    });

    return {
      day: dayName,
      meals,
    };
  });

  const useSoonNames = pantryItems
    .filter((p) => p.useSoon && p.quantity > 0)
    .map((p) => p.name)
    .slice(0, 3);

  const rhythmNote =
    rhythm === 'mostly-cook'
      ? 'mostly home-cooked'
      : rhythm === 'mostly-order'
        ? 'busy-week Wolt/Korpa & quick home meals'
        : 'balanced Cook & Order mix';

  const summaryNote =
    useSoonNames.length > 0
      ? `${preferences.diet} ${rhythmNote} for ${safeHousehold}, prioritizing ${useSoonNames.join(', ')} under your $${safeBudget} budget.`
      : `${preferences.diet} ${rhythmNote} for ${safeHousehold} under your $${safeBudget} budget.`;

  return {
    id: `local-plan-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    source: 'local',
    engineMode: 'demo',
    summaryNote,
    days,
  };
}

export function swapLocalMeal(params: {
  slot: Meal['slot'];
  currentMealName: string;
  remainingBudget: number;
  preferences: PlannerPreferences;
  pantryItems: PantryItem[];
  mode?: MealSourceMode;
}): Meal {
  const { slot, currentMealName, remainingBudget, preferences, pantryItems, mode = 'cook' } = params;
  const safeHousehold = Math.min(8, Math.max(1, Math.round(preferences.householdSize || 3)));

  if (mode === 'order') {
    const targetPerMealCalories =
      preferences.dailyCalorieTarget && preferences.dailyCalorieTarget > 0
        ? Math.round(preferences.dailyCalorieTarget / preferences.mealsPerDay)
        : null;
    const dish = pickDeliveryDish({
      slot,
      diet: preferences.diet,
      targetCalories: targetPerMealCalories,
      maxBudget: Math.max(6, remainingBudget),
      householdSize: safeHousehold,
      excludeDishNames: [currentMealName],
      seedOffset: Math.floor(Math.random() * 10),
    });
    const baseCook = swapLocalMeal({
      slot,
      currentMealName,
      remainingBudget,
      preferences,
      pantryItems,
      mode: 'cook',
    });
    return applyDeliveryDishToMeal(
      { ...baseCook, id: `swap-${Date.now()}` },
      dish,
      safeHousehold,
    );
  }

  let candidates = LOCAL_RECIPES.filter(
    (r) => r.slot === slot && r.diets.includes(preferences.diet),
  );
  if (candidates.length <= 1) {
    candidates = LOCAL_RECIPES.filter((r) => r.slot === slot);
  }

  const currentNorm = normalizeName(currentMealName);
  const currentIdx = candidates.findIndex((r) => normalizeName(r.name) === currentNorm);

  const withinBudget = candidates.filter((r) => {
    if (normalizeName(r.name) === currentNorm) return false;
    const cost = estimateRecipeCost(
      r,
      pantryItems,
      safeHousehold,
      preferences.maxDistanceMeters,
    );
    return cost <= Math.max(4, remainingBudget);
  });

  let nextTemplate: LocalRecipeTemplate;
  if (currentIdx >= 0) {
    const ordered = [
      ...candidates.slice(currentIdx + 1),
      ...candidates.slice(0, currentIdx),
    ];
    nextTemplate =
      ordered.find((r) => withinBudget.some((b) => b.key === r.key)) ??
      ordered[0] ??
      candidates[0];
  } else {
    nextTemplate = withinBudget[0] ?? candidates[0];
  }

  return materializeMeal(
    nextTemplate,
    0,
    0,
    pantryItems,
    safeHousehold,
    preferences.maxDistanceMeters,
    `swap-${Date.now()}`,
  );
}

export function convertMealToCook(
  meal: Meal,
  preferences: PlannerPreferences,
  pantryItems: PantryItem[],
): Meal {
  if ((meal.mode ?? 'cook') === 'cook') {
    return meal;
  }

  if (meal.cookedFallback) {
    const snap = meal.cookedFallback;
    return {
      id: meal.id,
      slot: meal.slot,
      mode: 'cook',
      name: snap.name,
      prepMinutes: snap.prepMinutes,
      calories: snap.calories,
      proteinGrams: snap.proteinGrams ?? snap.protein ?? 20,
      protein: snap.protein ?? snap.proteinGrams ?? 20,
      carbs: snap.carbs,
      fat: snap.fat,
      estimatedCost: snap.estimatedCost,
      baseServings: snap.baseServings ?? preferences.householdSize,
      ingredients: snap.ingredients,
      instructions: snap.instructions,
    };
  }

  const generated = swapLocalMeal({
    slot: meal.slot,
    currentMealName: meal.name,
    remainingBudget: Math.max(6, Math.round(preferences.weeklyBudget / 10)),
    preferences,
    pantryItems,
    mode: 'cook',
  });

  return {
    ...generated,
    id: meal.id,
  };
}

export function applyDayModePreset(
  dayMeals: Meal[],
  preset: 'cook-all' | 'mix' | 'no-cook',
  preferences: PlannerPreferences,
  pantryItems: PantryItem[],
): Meal[] {
  if (preset === 'cook-all') {
    return dayMeals.map((meal) => convertMealToCook(meal, preferences, pantryItems));
  }

  if (preset === 'no-cook') {
    return dayMeals.map((meal, idx) =>
      convertMealToOrder(meal, preferences, idx, idx % 2 === 0 ? 'Wolt' : 'Korpa'),
    );
  }

  // 'mix': if day is already mixed, preserve the user's exact mix; otherwise make a clean Cook + Order mix
  const orderedCount = dayMeals.filter((m) => (m.mode ?? 'cook') === 'order').length;
  if (orderedCount > 0 && orderedCount < dayMeals.length) {
    return dayMeals;
  }

  return dayMeals.map((meal, idx) => {
    const makeOrder = dayMeals.length === 1 ? idx === 0 : idx === dayMeals.length - 1;
    return makeOrder
      ? convertMealToOrder(meal, preferences, idx, idx % 2 === 0 ? 'Wolt' : 'Korpa')
      : convertMealToCook(meal, preferences, pantryItems);
  });
}

const DEMO_FRIDGE_DETECTIONS: Array<Omit<PantryItem, 'id'>> = [
  { name: 'Avocados', quantity: 2, unit: 'pack', category: 'Fridge', useSoon: true },
  { name: 'Bell Peppers', quantity: 3, unit: 'pack', category: 'Fridge', useSoon: true },
  { name: 'Plain Greek Yogurt', quantity: 1, unit: 'tub', category: 'Fridge', useSoon: true },
  { name: 'Chicken Breast', quantity: 1, unit: 'pack', category: 'Fridge', useSoon: true },
  { name: 'Cheddar Cheese', quantity: 1, unit: 'block', category: 'Fridge', useSoon: false },
  { name: 'Vine Tomatoes', quantity: 1, unit: 'pack', category: 'Fridge', useSoon: true },
  { name: 'Broccoli', quantity: 1, unit: 'crown', category: 'Fridge', useSoon: true },
  { name: 'Lemons', quantity: 4, unit: 'pack', category: 'Fridge', useSoon: false },
];

export function scanLocalPhotoFallback(existingPantry: PantryItem[] = []): PantryItem[] {
  const existingNames = new Set(existingPantry.map((p) => normalizeName(p.name)));
  const freshChoices = DEMO_FRIDGE_DETECTIONS.filter(
    (item) => !existingNames.has(normalizeName(item.name)),
  );
  const picked = (freshChoices.length >= 4 ? freshChoices : DEMO_FRIDGE_DETECTIONS).slice(0, 4);

  return picked.map((item, idx) => ({
    ...item,
    id: `scan-demo-${Date.now()}-${idx}`,
  }));
}
