import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  applyGroupOrderToMeal,
  computeGroupOrderTotals,
  convertMealToOrder,
  DELIVERY_CATALOG,
  getDayMealPresetState,
  getDeliveryAlternatives,
  getDishesForRestaurant,
  getRestaurantDeliveryFee,
  isNoCookDay,
} from '../data/deliveryCatalog';
import { STARTER_PANTRY_ITEMS } from '../data/starterData';
import { DietPreference, PlannerPreferences } from '../types/pantry';
import {
  applyDayModePreset,
  buildLocalMealPlan,
  convertMealToCook,
  scanLocalPhotoFallback,
  swapLocalMeal,
} from './localPlanner';

const basePrefs: PlannerPreferences = {
  weeklyBudget: 80,
  householdSize: 3,
  mealsPerDay: 2,
  diet: 'Balanced',
  dailyCalorieTarget: 2000,
  weeklyRhythm: 'balanced-mix',
  maxDistanceMeters: 500,
  shoppingMode: '1-stop',
  paketDeliveryEnabled: true,
  paketDeliveryWindow: '17:00–19:00',
  paketCadence: 'fresh-daily',
};

describe('localPlanner', () => {
  it('generates 7 days matching mealsPerDay (1, 2, or 3) and selected diet with full macros', () => {
    const diets: DietPreference[] = [
      'Balanced',
      'Vegetarian',
      'Vegan',
      'High-Protein',
      'Gluten-Free',
    ];
    for (const diet of diets) {
      for (const mealsPerDay of [1, 2, 3] as const) {
        const plan = buildLocalMealPlan(
          { ...basePrefs, diet, mealsPerDay },
          STARTER_PANTRY_ITEMS,
        );
        assert.equal(plan.days.length, 7);
        assert.equal(plan.engineMode, 'demo');
        for (const day of plan.days) {
          assert.equal(day.meals.length, mealsPerDay);
          for (const meal of day.meals) {
            assert.ok(meal.calories > 0);
            assert.ok((meal.protein ?? 0) > 0);
            assert.ok((meal.carbs ?? 0) > 0);
            assert.ok((meal.fat ?? 0) > 0);
          }
          if (mealsPerDay === 1) assert.equal(day.meals[0].slot, 'Dinner');
          if (mealsPerDay === 2) {
            assert.deepEqual(
              day.meals.map((m) => m.slot),
              ['Lunch', 'Dinner'],
            );
          }
          if (mealsPerDay === 3) {
            assert.deepEqual(
              day.meals.map((m) => m.slot),
              ['Breakfast', 'Lunch', 'Dinner'],
            );
          }
        }
      }
    }
  });

  it('respects weeklyRhythm by increasing Wolt/Korpa order meals from mostly-cook to mostly-order', () => {
    const mostlyCook = buildLocalMealPlan(
      { ...basePrefs, weeklyRhythm: 'mostly-cook' },
      STARTER_PANTRY_ITEMS,
    );
    const balancedMix = buildLocalMealPlan(
      { ...basePrefs, weeklyRhythm: 'balanced-mix' },
      STARTER_PANTRY_ITEMS,
    );
    const mostlyOrder = buildLocalMealPlan(
      { ...basePrefs, weeklyRhythm: 'mostly-order' },
      STARTER_PANTRY_ITEMS,
    );

    const countOrders = (plan: ReturnType<typeof buildLocalMealPlan>) =>
      plan.days.reduce(
        (sum, d) => sum + d.meals.filter((m) => m.mode === 'order').length,
        0,
      );

    assert.ok(countOrders(mostlyCook) < countOrders(balancedMix));
    assert.ok(countOrders(balancedMix) < countOrders(mostlyOrder));
    assert.ok(mostlyOrder.days.some((d) => isNoCookDay(d.meals)));
  });

  it('toggles Cook <-> Order cleanly without losing the cooked recipe fallback and applies day presets', () => {
    const plan = buildLocalMealPlan(basePrefs, STARTER_PANTRY_ITEMS);
    const mondayMeals = plan.days[0].meals;
    const originalCookedName = mondayMeals[0].name;

    const ordered = convertMealToOrder(mondayMeals[0], basePrefs, 0, 'Wolt');
    assert.equal(ordered.mode, 'order');
    assert.equal(ordered.orderDetails?.provider, 'Wolt');
    assert.ok((ordered.orderDetails?.totalPrice ?? 0) > 0);
    assert.equal(ordered.cookedFallback?.name, originalCookedName);

    const restored = convertMealToCook(ordered, basePrefs, STARTER_PANTRY_ITEMS);
    assert.equal(restored.mode, 'cook');
    assert.equal(restored.name, originalCookedName);

    const noCookDay = applyDayModePreset(mondayMeals, 'no-cook', basePrefs, STARTER_PANTRY_ITEMS);
    assert.equal(getDayMealPresetState(noCookDay), 'no-cook');
    assert.equal(isNoCookDay(noCookDay), true);

    const mixedDay = applyDayModePreset(noCookDay, 'mix', basePrefs, STARTER_PANTRY_ITEMS);
    assert.equal(getDayMealPresetState(mixedDay), 'mix');
    assert.equal(isNoCookDay(mixedDay), false);

    const cookAllDay = applyDayModePreset(mixedDay, 'cook-all', basePrefs, STARTER_PANTRY_ITEMS);
    assert.equal(getDayMealPresetState(cookAllDay), 'cook-all');
  });

  it('returns 3-4 mixed Wolt/Korpa dish alternatives in getDeliveryAlternatives', () => {
    const alts = getDeliveryAlternatives({
      slot: 'Dinner',
      diet: 'Vegetarian',
      targetCalories: 600,
      householdSize: 3,
      currentDishName: 'Nonexistent Dish',
      limit: 4,
    });
    assert.ok(alts.length >= 3 && alts.length <= 4);
    assert.ok(alts.some((d) => d.provider === 'Wolt'));
    assert.ok(alts.some((d) => d.provider === 'Korpa'));
  });

  it('scales ingredient quantities and estimated costs by householdSize', () => {
    const planFor2 = buildLocalMealPlan(
      { ...basePrefs, householdSize: 2, mealsPerDay: 2, weeklyRhythm: 'mostly-cook' },
      STARTER_PANTRY_ITEMS,
    );
    const planFor6 = buildLocalMealPlan(
      { ...basePrefs, householdSize: 6, mealsPerDay: 2, weeklyRhythm: 'mostly-cook' },
      STARTER_PANTRY_ITEMS,
    );

    const cost2 = planFor2.days.reduce(
      (sum, d) => sum + d.meals.reduce((s, m) => s + m.estimatedCost, 0),
      0,
    );
    const cost6 = planFor6.days.reduce(
      (sum, d) => sum + d.meals.reduce((s, m) => s + m.estimatedCost, 0),
      0,
    );

    assert.ok(cost6 > cost2);
    assert.equal(planFor6.days[0].meals[0].baseServings, 6);
  });

  it('cycles through distinct matching recipes on swapLocalMeal with macros', () => {
    const first = swapLocalMeal({
      slot: 'Dinner',
      currentMealName: 'Garlic Herb Chicken & Rice Bowl',
      remainingBudget: 25,
      preferences: basePrefs,
      pantryItems: STARTER_PANTRY_ITEMS,
    });
    assert.notEqual(first.name, 'Garlic Herb Chicken & Rice Bowl');
    assert.ok((first.protein ?? 0) > 0 && (first.carbs ?? 0) > 0 && (first.fat ?? 0) > 0);

    const second = swapLocalMeal({
      slot: 'Dinner',
      currentMealName: first.name,
      remainingBudget: 25,
      preferences: basePrefs,
      pantryItems: STARTER_PANTRY_ITEMS,
    });
    assert.notEqual(second.name, first.name);
  });

  it('returns fresh non-duplicate pantry items in scanLocalPhotoFallback', () => {
    const scanned = scanLocalPhotoFallback(STARTER_PANTRY_ITEMS);
    assert.equal(scanned.length, 4);
    assert.ok(scanned.every((i) => i.name.length > 0 && i.quantity >= 1));
  });

  it('gives every restaurant in DELIVERY_CATALOG 4-5 distinct dishes with prices and calories', () => {
    const restaurants = Array.from(new Set(DELIVERY_CATALOG.map((d) => d.restaurantName)));
    assert.ok(restaurants.length >= 10);
    for (const restaurant of restaurants) {
      const dishes = getDishesForRestaurant(restaurant);
      assert.ok(
        dishes.length >= 4 && dishes.length <= 5,
        `${restaurant} expected 4-5 dishes, got ${dishes.length}`,
      );
      const uniqueNames = new Set(dishes.map((d) => d.dishName));
      assert.equal(uniqueNames.size, dishes.length);
      assert.ok(dishes.every((d) => d.basePrice > 0 && d.calories > 0));
    }
  });

  it('computes Same-Restaurant Group Order total as sum of dishes + 1 delivery fee and averages calories per person', () => {
    const dishes = getDishesForRestaurant('Green Bowl Kitchen').slice(0, 3);
    const fee = getRestaurantDeliveryFee('Green Bowl Kitchen');
    const totals = computeGroupOrderTotals(dishes, fee);

    const expectedDishSum = Number(dishes.reduce((s, d) => s + d.basePrice, 0).toFixed(2));
    const expectedAvgCal = Math.round(
      dishes.reduce((s, d) => s + d.calories, 0) / dishes.length,
    );

    assert.equal(totals.dishSubtotal, expectedDishSum);
    assert.equal(totals.totalPrice, Number((expectedDishSum + fee).toFixed(2)));
    assert.equal(totals.averageCalories, expectedAvgCal);
    assert.equal(totals.personSelections.length, 3);

    const basePlan = buildLocalMealPlan(basePrefs, STARTER_PANTRY_ITEMS);
    const updated = applyGroupOrderToMeal(basePlan.days[0].meals[0], {
      provider: 'Wolt',
      restaurantName: 'Green Bowl Kitchen',
      deliveryMinutes: 22,
      deliveryFee: fee,
      personDishes: dishes,
    });

    assert.equal(updated.mode, 'order');
    assert.equal(updated.calories, expectedAvgCal);
    assert.equal(updated.estimatedCost, totals.totalPrice);
    assert.equal(updated.orderDetails?.isGroupOrder, true);
    assert.equal(updated.orderDetails?.personSelections?.length, 3);
  });
});
