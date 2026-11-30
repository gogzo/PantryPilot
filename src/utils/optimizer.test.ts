import test from 'node:test';
import assert from 'node:assert/strict';
import { GROCERY_PRODUCTS, SUPERMARKETS } from '../data/supermarkets';
import { STARTER_MEAL_PLAN, STARTER_PANTRY_ITEMS } from '../data/starterData';
import {
  calculateSmartBasket,
  findBestProductMatch,
  findMatchingPantryItem,
  formatShoppingListText,
  getMealMacros,
  getStoresWithinRadius,
  scaleIngredientAmount,
} from './optimizer';

test('findMatchingPantryItem matches plural/singular and substring ingredients', () => {
  const matchEggs = findMatchingPantryItem('6 large eggs', STARTER_PANTRY_ITEMS);
  assert.ok(matchEggs);
  assert.equal(matchEggs.name, 'Eggs');

  const matchSpinach = findMatchingPantryItem('Baby Spinach', STARTER_PANTRY_ITEMS);
  assert.ok(matchSpinach);
  assert.equal(matchSpinach.name, 'Spinach');

  const matchZeroQty = findMatchingPantryItem('Eggs', [
    { id: '1', name: 'Eggs', quantity: 0, unit: 'count', category: 'Fridge', useSoon: false },
  ]);
  assert.equal(matchZeroQty, undefined);
});

test('getStoresWithinRadius filters stores accurately and falls back cleanly below 250m', () => {
  const res500 = getStoresWithinRadius(SUPERMARKETS, 500);
  assert.equal(res500.outOfRangeFallback, false);
  assert.equal(res500.storesInRange.length, 2);
  assert.deepEqual(
    res500.storesInRange.map((s) => s.id),
    ['freshmart', 'greengrocer'],
  );

  const res2200 = getStoresWithinRadius(SUPERMARKETS, 2200);
  assert.equal(res2200.storesInRange.length, 5);

  const res200 = getStoresWithinRadius(SUPERMARKETS, 200);
  assert.equal(res200.outOfRangeFallback, true);
  assert.equal(res200.storesInRange.length, 1);
  assert.equal(res200.storesInRange[0].id, 'freshmart');
});

test('calculateSmartBasket excludes owned pantry items and calculates savings', () => {
  const basket = calculateSmartBasket(
    STARTER_MEAL_PLAN,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    500,
    '1-stop',
    3,
  );

  assert.ok(basket.ownedItems.length >= 5);
  assert.ok(basket.totalPantrySavings > 10);

  // Owned pantry items should not appear in shoppingList
  const shoppingNames = basket.shoppingList.map((i) => i.name.toLowerCase());
  assert.equal(shoppingNames.includes('baby spinach'), false);
  assert.equal(shoppingNames.includes('large eggs'), false);
  assert.equal(shoppingNames.includes('jasmine white rice'), false);
});

test('split 2-store mode is <= 1-stop store total and sorts comparisons by lowest price', () => {
  const oneStop = calculateSmartBasket(
    STARTER_MEAL_PLAN,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    1400,
    '1-stop',
    3,
  );
  const split = calculateSmartBasket(
    STARTER_MEAL_PLAN,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    1400,
    'split',
    3,
  );

  assert.ok(split.totalBasketCost <= oneStop.totalBasketCost);
  assert.ok(split.splitStores.length <= 2);
  assert.equal(oneStop.storeComparisons.filter((c) => c.isBestValue).length, 1);
  assert.ok(oneStop.storeComparisons[0].totalPrice <= oneStop.storeComparisons[1].totalPrice);
  assert.equal(
    Number((split.totalCombinedCost / 3).toFixed(2)),
    split.costPerPerson,
  );
  assert.equal(
    Number((split.totalBasketCost + split.totalOrderCost).toFixed(2)),
    split.totalCombinedCost,
  );
});

test('calculateSmartBasket excludes Order meals from grocery shoppingList and totals Wolt/Korpa costs separately', () => {
  const onlyFirstDayCook = {
    ...STARTER_MEAL_PLAN,
    days: STARTER_MEAL_PLAN.days.map((d, idx) => ({
      ...d,
      meals: d.meals.map((m) =>
        idx === 0
          ? { ...m, mode: 'cook' as const }
          : {
              ...m,
              mode: 'order' as const,
              orderDetails: {
                provider: 'Wolt' as const,
                restaurantName: 'Green Bowl Kitchen',
                deliveryMinutes: 22,
                basePrice: 7.0,
                totalPrice: 7.0,
              },
            },
      ),
    })),
  };

  const fullCook = {
    ...STARTER_MEAL_PLAN,
    days: STARTER_MEAL_PLAN.days.map((d) => ({
      ...d,
      meals: d.meals.map((m) => ({ ...m, mode: 'cook' as const })),
    })),
  };

  const hybridBasket = calculateSmartBasket(
    onlyFirstDayCook,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    500,
    '1-stop',
    3,
  );
  const fullCookBasket = calculateSmartBasket(
    fullCook,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    500,
    '1-stop',
    3,
  );

  assert.equal(hybridBasket.cookedMealsCount, 2);
  assert.equal(hybridBasket.orderedMealsCount, 12);
  assert.equal(hybridBasket.totalOrderCost, 84);
  assert.ok(hybridBasket.totalBasketCost < fullCookBasket.totalBasketCost);
  assert.equal(
    hybridBasket.totalCombinedCost,
    Number((hybridBasket.totalBasketCost + 84).toFixed(2)),
  );
});

test('scaleIngredientAmount scales numeric quantities proportionally', () => {
  assert.equal(scaleIngredientAmount('300g', 6, 3), '600g');
  assert.equal(scaleIngredientAmount('2 tbsp', 3, 3), '2 tbsp');
  assert.equal(scaleIngredientAmount('1 medium', 6, 3), '2 medium');
});

test('findBestProductMatch resolves aliases and formatShoppingListText produces readable summary', () => {
  const matched = findBestProductMatch('red onion', 'Produce', GROCERY_PRODUCTS);
  assert.equal(matched.id, 'prod-onions');

  const basket = calculateSmartBasket(
    STARTER_MEAL_PLAN,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    500,
    '1-stop',
    3,
  );
  const text = formatShoppingListText(basket, 3, '1-stop');
  assert.ok(text.includes('PantryPilot Grocery List'));
  assert.ok(text.includes('Wolt/Korpa'));
  assert.ok(text.includes('Produce:'));
});

test('getMealMacros returns explicit macros and estimates missing legacy macros cleanly', () => {
  const explicit = getMealMacros({
    id: 'm1',
    slot: 'Dinner',
    name: 'Salmon Bowl',
    prepMinutes: 20,
    calories: 590,
    protein: 38,
    carbs: 52,
    fat: 24,
    estimatedCost: 11,
    ingredients: [],
    instructions: [],
  });
  assert.deepEqual(explicit, { calories: 590, protein: 38, carbs: 52, fat: 24 });

  const legacy = getMealMacros({
    id: 'm2',
    slot: 'Lunch',
    name: 'Legacy Bowl',
    prepMinutes: 15,
    calories: 500,
    proteinGrams: 30,
    estimatedCost: 8,
    ingredients: [],
    instructions: [],
  });
  assert.equal(legacy.calories, 500);
  assert.equal(legacy.protein, 30);
  assert.ok(legacy.carbs > 0 && legacy.fat > 0);
});

test('calculateSmartBasket adds Paket.mk delivery fee for Fresh Daily and cuts fee by 50% for 2x/Week Fee-Saver', () => {
  const pickup = calculateSmartBasket(
    STARTER_MEAL_PLAN,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    500,
    '1-stop',
    3,
    { enabled: false, cadence: 'fresh-daily' },
  );
  const freshDaily = calculateSmartBasket(
    STARTER_MEAL_PLAN,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    500,
    '1-stop',
    3,
    { enabled: true, cadence: 'fresh-daily' },
  );
  const twoPerWeek = calculateSmartBasket(
    STARTER_MEAL_PLAN,
    STARTER_PANTRY_ITEMS,
    SUPERMARKETS,
    GROCERY_PRODUCTS,
    500,
    '1-stop',
    3,
    { enabled: true, cadence: 'two-per-week' },
  );

  assert.equal(pickup.paketDeliveryFee, 0);
  assert.equal(freshDaily.paketDeliveryFee, 4);
  assert.equal(freshDaily.paketDeliverySavings, 0);
  assert.equal(twoPerWeek.paketDeliveryFee, 2);
  assert.equal(twoPerWeek.paketDeliverySavings, 2);
  assert.equal(
    Number((freshDaily.totalBasketCost - twoPerWeek.totalBasketCost).toFixed(2)),
    2,
  );
  assert.equal(
    twoPerWeek.costPerPerson,
    Number((twoPerWeek.totalCombinedCost / 3).toFixed(2)),
  );
  const listText = formatShoppingListText(twoPerWeek, 3, '1-stop');
  assert.ok(listText.includes('Paket.mk delivery'));
});

