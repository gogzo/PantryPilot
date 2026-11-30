import {
  AisleCategory,
  BasketSummary,
  GroceryProduct,
  Meal,
  MealPlan,
  OwnedIngredientSaving,
  PaketCadence,
  PantryItem,
  ShoppingListItem,
  ShoppingMode,
  StoreComparison,
  StoreId,
  Supermarket,
} from '../types/pantry';

export const PAKET_DAILY_BASE_FEE = 4.0;

export function getPaketDeliveryFeeInfo(
  enabled: boolean,
  cadence: PaketCadence,
  hasGroceries: boolean,
): { fee: number; savings: number } {
  if (!enabled || !hasGroceries) {
    return { fee: 0, savings: 0 };
  }
  if (cadence === 'two-per-week') {
    const fee = Number((PAKET_DAILY_BASE_FEE * 0.5).toFixed(2));
    const savings = Number((PAKET_DAILY_BASE_FEE - fee).toFixed(2));
    return { fee, savings };
  }
  return { fee: PAKET_DAILY_BASE_FEE, savings: 0 };
}

export function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function singularize(word: string): string {
  if (word.endsWith('ies') && word.length > 4) {
    return word.slice(0, -3) + 'y';
  }
  if (word.endsWith('oes') && word.length > 4) {
    return word.slice(0, -2);
  }
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) {
    return word.slice(0, -1);
  }
  return word;
}

export function findMatchingPantryItem(
  ingredientName: string,
  pantryItems: PantryItem[],
): PantryItem | undefined {
  const target = normalizeName(ingredientName);
  if (!target) return undefined;
  const targetTokens = target.split(' ').map(singularize);

  for (const item of pantryItems) {
    if (item.quantity <= 0) continue;
    const itemNorm = normalizeName(item.name);
    if (!itemNorm) continue;
    const itemTokens = itemNorm.split(' ').map(singularize);

    if (
      itemNorm === target ||
      singularize(itemNorm) === singularize(target) ||
      target.includes(itemNorm) ||
      itemNorm.includes(target)
    ) {
      return item;
    }

    const shorter = itemTokens.length <= targetTokens.length ? itemTokens : targetTokens;
    const longer = itemTokens.length <= targetTokens.length ? targetTokens : itemTokens;
    if (shorter.length > 0 && shorter.every((tok) => tok.length > 2 && longer.includes(tok))) {
      return item;
    }
  }

  return undefined;
}

export function findBestProductMatch(
  ingredientName: string,
  aisleHint: AisleCategory,
  products: GroceryProduct[],
): GroceryProduct {
  const norm = normalizeName(ingredientName);
  const normSingular = norm.split(' ').map(singularize).join(' ');

  for (const product of products) {
    const prodNorm = normalizeName(product.name);
    if (prodNorm === norm || prodNorm === normSingular) {
      return product;
    }
    for (const alias of product.aliases) {
      const aliasNorm = normalizeName(alias);
      if (aliasNorm === norm || aliasNorm === normSingular) {
        return product;
      }
    }
  }

  let bestProduct: GroceryProduct | null = null;
  let bestScore = 0;

  const targetTokens = norm.split(' ').map(singularize).filter((t) => t.length > 2);

  for (const product of products) {
    const candidates = [product.name, ...product.aliases].map(normalizeName);
    let score = 0;

    for (const cand of candidates) {
      if (norm.includes(cand) || cand.includes(norm)) {
        score = Math.max(score, 10 + cand.length);
      } else {
        const candTokens = cand.split(' ').map(singularize);
        const overlap = targetTokens.filter((t) => candTokens.includes(t)).length;
        if (overlap > 0) {
          score = Math.max(score, overlap * 5 + (product.aisle === aisleHint ? 2 : 0));
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestProduct = product;
    }
  }

  if (bestProduct) {
    return bestProduct;
  }

  return {
    id: `custom-${norm.replace(/\s+/g, '-')}`,
    name: ingredientName,
    aisle: aisleHint,
    unit: '1 pack',
    aliases: [],
    prices: {
      freshmart: 3.49,
      greengrocer: 2.99,
      citybasket: 2.79,
      harborfoods: 2.89,
      megasave: 2.49,
    },
  };
}

export function getStoresWithinRadius(
  stores: Supermarket[],
  maxDistanceMeters: number,
): { storesInRange: Supermarket[]; outOfRangeFallback: boolean } {
  const filtered = stores
    .filter((s) => s.distanceMeters <= maxDistanceMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  if (filtered.length > 0) {
    return { storesInRange: filtered, outOfRangeFallback: false };
  }

  const sortedAll = [...stores].sort((a, b) => a.distanceMeters - b.distanceMeters);
  return {
    storesInRange: sortedAll.length > 0 ? [sortedAll[0]] : [],
    outOfRangeFallback: true,
  };
}

export function scaleIngredientAmount(amount: string, householdSize: number, baseServings = 3): string {
  if (householdSize === baseServings || !amount) {
    return amount;
  }
  const factor = householdSize / baseServings;
  return amount.replace(/(\d+(?:\.\d+)?)/g, (match) => {
    const num = parseFloat(match);
    if (Number.isNaN(num)) return match;
    const scaled = num * factor;
    if (scaled >= 10) return String(Math.round(scaled));
    const rounded = Math.round(scaled * 10) / 10;
    return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
  });
}

function findOptimalTwoStores(
  storesInRange: Supermarket[],
  neededEntries: Array<{ product: GroceryProduct; quantityNeeded: number }>,
): Supermarket[] {
  if (storesInRange.length <= 2) {
    return storesInRange;
  }

  let bestPair: [Supermarket, Supermarket] = [storesInRange[0], storesInRange[1]];
  let bestTotal = Infinity;

  for (let i = 0; i < storesInRange.length; i++) {
    for (let j = i + 1; j < storesInRange.length; j++) {
      const sA = storesInRange[i];
      const sB = storesInRange[j];
      let pairTotal = 0;
      for (const entry of neededEntries) {
        const pA = entry.product.prices[sA.id] ?? 2.99;
        const pB = entry.product.prices[sB.id] ?? 2.99;
        pairTotal += Math.min(pA, pB) * entry.quantityNeeded;
      }
      if (pairTotal < bestTotal) {
        bestTotal = pairTotal;
        bestPair = [sA, sB];
      }
    }
  }

  return bestPair;
}

export function calculateSmartBasket(
  mealPlan: MealPlan | null,
  pantryItems: PantryItem[],
  stores: Supermarket[],
  products: GroceryProduct[],
  maxDistanceMeters: number,
  shoppingMode: ShoppingMode,
  householdSize: number,
  paketOptions?: { enabled: boolean; cadence: PaketCadence },
): BasketSummary {
  const { storesInRange, outOfRangeFallback } = getStoresWithinRadius(stores, maxDistanceMeters);

  if (!mealPlan || mealPlan.days.length === 0) {
    const emptyComparisons: StoreComparison[] = storesInRange.map((store, idx) => ({
      store,
      totalPrice: 0,
      isBestValue: idx === 0,
      itemCount: 0,
    }));
    return {
      storesInRange,
      storeComparisons: emptyComparisons,
      selectedOneStopStore: emptyComparisons[0] ?? null,
      splitStores: storesInRange.slice(0, 2),
      shoppingList: [],
      ownedItems: [],
      groceriesSubtotal: 0,
      paketDeliveryFee: 0,
      paketDeliverySavings: 0,
      totalBasketCost: 0,
      totalOrderCost: 0,
      totalCombinedCost: 0,
      totalPantrySavings: 0,
      costPerPerson: 0,
      cookedMealsCount: 0,
      orderedMealsCount: 0,
      outOfRangeFallback,
    };
  }

  const neededMap = new Map<
    string,
    {
      product: GroceryProduct;
      mealCount: number;
      usedInMeals: Set<string>;
    }
  >();

  const ownedMap = new Map<
    string,
    {
      name: string;
      pantryMatchName: string;
      aisle: AisleCategory;
      product: GroceryProduct;
      usedInMeals: Set<string>;
    }
  >();

  let totalOrderCost = 0;
  let cookedMealsCount = 0;
  let orderedMealsCount = 0;

  for (const day of mealPlan.days) {
    for (const meal of day.meals) {
      if ((meal.mode ?? 'cook') === 'order') {
        orderedMealsCount += 1;
        totalOrderCost += meal.orderDetails?.totalPrice ?? meal.estimatedCost ?? 0;
        continue;
      }

      cookedMealsCount += 1;
      for (const ing of meal.ingredients) {
        const pantryMatch = findMatchingPantryItem(ing.name, pantryItems);
        const product = findBestProductMatch(ing.name, ing.aisle, products);

        if (pantryMatch) {
          const existingOwned = ownedMap.get(product.id);
          if (existingOwned) {
            existingOwned.usedInMeals.add(meal.name);
          } else {
            ownedMap.set(product.id, {
              name: product.name,
              pantryMatchName: pantryMatch.name,
              aisle: product.aisle,
              product,
              usedInMeals: new Set([meal.name]),
            });
          }
        } else {
          const existingNeeded = neededMap.get(product.id);
          if (existingNeeded) {
            existingNeeded.mealCount += 1;
            existingNeeded.usedInMeals.add(meal.name);
          } else {
            neededMap.set(product.id, {
              product,
              mealCount: 1,
              usedInMeals: new Set([meal.name]),
            });
          }
        }
      }
    }
  }

  const scaleFactor = Math.max(0.34, householdSize / 3);
  const neededEntries = Array.from(neededMap.values()).map((entry) => {
    const qty = Math.max(1, Math.ceil((entry.mealCount * scaleFactor) / 3));
    return { ...entry, quantityNeeded: qty };
  });

  const rawComparisons = storesInRange.map((store) => {
    let total = 0;
    for (const entry of neededEntries) {
      total += (entry.product.prices[store.id] ?? 2.99) * entry.quantityNeeded;
    }
    return {
      store,
      totalPrice: Number(total.toFixed(2)),
      itemCount: neededEntries.length,
    };
  });

  // Sort store comparisons by lowest price first
  rawComparisons.sort((a, b) => a.totalPrice - b.totalPrice);

  const storeComparisons: StoreComparison[] = rawComparisons.map((comp, idx) => ({
    ...comp,
    isBestValue: idx === 0,
  }));

  const bestOneStop = storeComparisons[0] ?? null;
  const splitPair = findOptimalTwoStores(storesInRange, neededEntries);

  const shoppingList: ShoppingListItem[] = neededEntries.map((entry) => {
    let chosenStore: Supermarket = bestOneStop?.store ?? storesInRange[0];

    if (shoppingMode === 'split' && splitPair.length > 0) {
      let lowestUnit = Infinity;
      for (const s of splitPair) {
        const price = entry.product.prices[s.id] ?? 2.99;
        if (price < lowestUnit) {
          lowestUnit = price;
          chosenStore = s;
        }
      }
    }

    const unitPrice = Number((entry.product.prices[chosenStore.id] ?? 2.99).toFixed(2));
    const lineTotal = Number((unitPrice * entry.quantityNeeded).toFixed(2));

    return {
      key: entry.product.id,
      productId: entry.product.id,
      name: entry.product.name,
      aisle: entry.product.aisle,
      unit: entry.product.unit,
      quantityNeeded: entry.quantityNeeded,
      mealCount: entry.mealCount,
      bestStoreId: chosenStore.id as StoreId,
      bestStoreName: chosenStore.name,
      unitPrice,
      lineTotal,
      usedInMeals: Array.from(entry.usedInMeals),
    };
  });

  const aisleOrder: Record<AisleCategory, number> = {
    Produce: 1,
    Proteins: 2,
    Pantry: 3,
    Dairy: 4,
  };
  shoppingList.sort((a, b) => {
    if (aisleOrder[a.aisle] !== aisleOrder[b.aisle]) {
      return aisleOrder[a.aisle] - aisleOrder[b.aisle];
    }
    return a.name.localeCompare(b.name);
  });

  const ownedItems: OwnedIngredientSaving[] = Array.from(ownedMap.values()).map((entry) => {
    const referenceStoreId = bestOneStop?.store.id ?? 'citybasket';
    const saved = Number((entry.product.prices[referenceStoreId] ?? 2.5).toFixed(2));
    return {
      key: entry.product.id,
      name: entry.name,
      pantryMatchName: entry.pantryMatchName,
      aisle: entry.aisle,
      estimatedSaved: saved,
      usedInMeals: Array.from(entry.usedInMeals),
    };
  });

  const groceriesSubtotal = Number(
    shoppingList.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2),
  );
  const { fee: paketDeliveryFee, savings: paketDeliverySavings } = getPaketDeliveryFeeInfo(
    Boolean(paketOptions?.enabled),
    paketOptions?.cadence ?? 'fresh-daily',
    shoppingList.length > 0,
  );
  const totalBasketCost = Number((groceriesSubtotal + paketDeliveryFee).toFixed(2));
  const roundedOrderCost = Number(totalOrderCost.toFixed(2));
  const totalCombinedCost = Number((totalBasketCost + roundedOrderCost).toFixed(2));
  const totalPantrySavings = Number(
    ownedItems.reduce((sum, item) => sum + item.estimatedSaved, 0).toFixed(2),
  );
  const safeHousehold = Math.max(1, householdSize);
  const costPerPerson = Number((totalCombinedCost / safeHousehold).toFixed(2));

  // Filter splitStores to only those actually used in shoppingList
  const usedStoreIds = new Set(shoppingList.map((i) => i.bestStoreId));
  const activeSplitStores = splitPair.filter((s) => usedStoreIds.has(s.id));

  return {
    storesInRange,
    storeComparisons,
    selectedOneStopStore: bestOneStop,
    splitStores: activeSplitStores.length > 0 ? activeSplitStores : splitPair,
    shoppingList,
    ownedItems,
    groceriesSubtotal,
    paketDeliveryFee,
    paketDeliverySavings,
    totalBasketCost,
    totalOrderCost: roundedOrderCost,
    totalCombinedCost,
    totalPantrySavings,
    costPerPerson,
    cookedMealsCount,
    orderedMealsCount,
    outOfRangeFallback,
  };
}

export function formatShoppingListText(
  basket: BasketSummary,
  householdSize: number,
  shoppingMode: ShoppingMode,
): string {
  const lines: string[] = [];
  lines.push(
    `PantryPilot Grocery List (${shoppingMode === '1-stop' ? '1-Stop Shop' : 'Split 2-Store Shop'})`,
  );
  const paketSuffix =
    basket.paketDeliveryFee > 0
      ? ` incl. $${basket.paketDeliveryFee.toFixed(2)} Paket.mk delivery`
      : '';
  if (basket.totalOrderCost > 0) {
    lines.push(
      `Total: $${basket.totalCombinedCost.toFixed(2)} ($${basket.totalBasketCost.toFixed(2)} Groceries${paketSuffix} + $${basket.totalOrderCost.toFixed(2)} Wolt/Korpa · $${basket.costPerPerson.toFixed(2)}/person for ${householdSize})`,
    );
  } else {
    lines.push(
      `Total: $${basket.totalBasketCost.toFixed(2)}${paketSuffix} ($${basket.costPerPerson.toFixed(2)}/person for ${householdSize})`,
    );
  }
  lines.push(`Saved from My Fridge: $${basket.totalPantrySavings.toFixed(2)}`);
  lines.push('');

  const aisles: AisleCategory[] = ['Produce', 'Proteins', 'Pantry', 'Dairy'];
  for (const aisle of aisles) {
    const items = basket.shoppingList.filter((i) => i.aisle === aisle);
    if (items.length === 0) continue;
    lines.push(`${aisle}:`);
    for (const item of items) {
      lines.push(
        `  - [ ] ${item.quantityNeeded}x ${item.name} (${item.unit}) — $${item.lineTotal.toFixed(2)} @ ${item.bestStoreName}`,
      );
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

export function getMealMacros(meal: Meal): {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
} {
  const calories = Math.max(0, Math.round(meal.calories || 450));
  const protein = Math.max(0, Math.round(meal.protein ?? meal.proteinGrams ?? Math.round((calories * 0.2) / 4)));
  const carbs = Math.max(0, Math.round(meal.carbs ?? Math.round((calories * 0.48) / 4)));
  const fat = Math.max(0, Math.round(meal.fat ?? Math.round((calories * 0.32) / 9)));
  return { calories, protein, carbs, fat };
}

