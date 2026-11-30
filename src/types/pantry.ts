export type PantryCategory = 'Fridge' | 'Freezer' | 'Pantry';

export type AisleCategory = 'Produce' | 'Proteins' | 'Pantry' | 'Dairy';

export type DietPreference =
  | 'Balanced'
  | 'Vegetarian'
  | 'Vegan'
  | 'High-Protein'
  | 'Gluten-Free';

export type ShoppingMode = '1-stop' | 'split';

export type TabId = 'meals' | 'groceries' | 'fridge';

export type EngineMode = 'live' | 'demo';

export type MealSourceMode = 'cook' | 'order';

export type DeliveryProvider = 'Wolt' | 'Korpa';

export type WeeklyRhythm = 'mostly-cook' | 'balanced-mix' | 'mostly-order';

export type PaketTimeSlot = '08:00–10:00' | '12:00–14:00' | '17:00–19:00' | '19:00–21:00';

export type PaketCadence = 'fresh-daily' | 'two-per-week';

export type StoreId = 'freshmart' | 'greengrocer' | 'citybasket' | 'harborfoods' | 'megasave';

export interface PantryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  category: PantryCategory;
  useSoon: boolean;
}

export interface Supermarket {
  id: StoreId;
  name: string;
  distanceMeters: number;
  walkMinutes: number;
  specialty: string;
}

export interface GroceryProduct {
  id: string;
  name: string;
  aisle: AisleCategory;
  unit: string;
  aliases: string[];
  prices: Record<StoreId, number>;
}

export interface MealIngredient {
  name: string;
  amount: string;
  aisle: AisleCategory;
}

export interface PersonOrderSelection {
  personIndex: number;
  dishKey: string;
  dishName: string;
  price: number;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export interface OrderMealDetails {
  provider: DeliveryProvider;
  restaurantName: string;
  deliveryMinutes: number;
  basePrice: number;
  totalPrice: number;
  dishDescription?: string;
  deliveryFee?: number;
  isGroupOrder?: boolean;
  personSelections?: PersonOrderSelection[];
}

export interface CookedMealSnapshot {
  name: string;
  prepMinutes: number;
  calories: number;
  proteinGrams?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  estimatedCost: number;
  baseServings?: number;
  ingredients: MealIngredient[];
  instructions: string[];
}

export interface Meal {
  id: string;
  slot: 'Breakfast' | 'Lunch' | 'Dinner';
  mode?: MealSourceMode;
  name: string;
  prepMinutes: number;
  calories: number;
  proteinGrams?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  estimatedCost: number;
  baseServings?: number;
  ingredients: MealIngredient[];
  instructions: string[];
  orderDetails?: OrderMealDetails;
  cookedFallback?: CookedMealSnapshot;
}

export interface DayPlan {
  day: string;
  meals: Meal[];
}

export interface MealPlan {
  id: string;
  generatedAt: string;
  source: 'starter' | 'ai' | 'local';
  engineMode?: EngineMode;
  summaryNote: string;
  days: DayPlan[];
}

export interface PlannerPreferences {
  weeklyBudget: number;
  householdSize: number;
  mealsPerDay: 1 | 2 | 3;
  diet: DietPreference;
  dailyCalorieTarget: number | null;
  weeklyRhythm: WeeklyRhythm;
  maxDistanceMeters: number;
  shoppingMode: ShoppingMode;
  paketDeliveryEnabled: boolean;
  paketDeliveryWindow: PaketTimeSlot;
  paketCadence: PaketCadence;
}

export interface StoreComparison {
  store: Supermarket;
  totalPrice: number;
  isBestValue: boolean;
  itemCount: number;
}

export interface ShoppingListItem {
  key: string;
  productId: string;
  name: string;
  aisle: AisleCategory;
  unit: string;
  quantityNeeded: number;
  mealCount: number;
  bestStoreId: StoreId;
  bestStoreName: string;
  unitPrice: number;
  lineTotal: number;
  usedInMeals: string[];
}

export interface OwnedIngredientSaving {
  key: string;
  name: string;
  pantryMatchName: string;
  aisle: AisleCategory;
  estimatedSaved: number;
  usedInMeals: string[];
}

export interface BasketSummary {
  storesInRange: Supermarket[];
  storeComparisons: StoreComparison[];
  selectedOneStopStore: StoreComparison | null;
  splitStores: Supermarket[];
  shoppingList: ShoppingListItem[];
  ownedItems: OwnedIngredientSaving[];
  groceriesSubtotal: number;
  paketDeliveryFee: number;
  paketDeliverySavings: number;
  totalBasketCost: number;
  totalOrderCost: number;
  totalCombinedCost: number;
  totalPantrySavings: number;
  costPerPerson: number;
  cookedMealsCount: number;
  orderedMealsCount: number;
  outOfRangeFallback: boolean;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
