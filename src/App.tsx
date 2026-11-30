import { useCallback, useMemo, useState } from 'react';
import {
  applyDeliveryDishToMeal,
  applyGroupOrderToMeal,
  convertMealToOrder,
  DeliveryDishTemplate,
} from './data/deliveryCatalog';
import {
  DEFAULT_PREFERENCES,
  STARTER_MEAL_PLAN,
  STARTER_PANTRY_ITEMS,
} from './data/starterData';
import { GROCERY_PRODUCTS, SUPERMARKETS } from './data/supermarkets';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  EngineMode,
  Meal,
  MealPlan,
  MealSourceMode,
  PaketCadence,
  PaketTimeSlot,
  PantryItem,
  PlannerPreferences,
  TabId,
  ToastMessage,
} from './types/pantry';
import { applyDayModePreset, convertMealToCook } from './utils/localPlanner';
import { calculateSmartBasket, normalizeName } from './utils/optimizer';
import { generateWeeklyMealPlan, swapSingleMeal } from './services/api';
import { TopBar } from './components/TopBar';
import { MealsScreen } from './components/MealsScreen';
import { GroceriesScreen } from './components/GroceriesScreen';
import { FridgeScreen } from './components/FridgeScreen';
import { RecipeModal } from './components/RecipeModal';
import { PlanSettingsModal } from './components/PlanSettingsModal';
import { StoreCompareModal } from './components/StoreCompareModal';
import { ChangeRestaurantModal, GroupOrderPayload } from './components/ChangeRestaurantModal';
import { PaketScheduleModal } from './components/PaketScheduleModal';
import { ToastContainer } from './components/ToastContainer';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('meals');
  const [preferences, setPreferences] = useLocalStorage<PlannerPreferences>(
    'pantrypilot_preferences_v2',
    DEFAULT_PREFERENCES,
  );
  const [pantryItems, setPantryItems] = useLocalStorage<PantryItem[]>(
    'pantrypilot_pantry_v2',
    STARTER_PANTRY_ITEMS,
  );
  const initialPlan: MealPlan | null =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1'
      ? STARTER_MEAL_PLAN
      : null;

  const [mealPlan, setMealPlan] = useLocalStorage<MealPlan | null>(
    'pantrypilot_mealplan_v2',
    initialPlan,
  );
  const [checkedKeys, setCheckedKeys] = useLocalStorage<string[]>(
    'pantrypilot_checked_v2',
    [],
  );
  const [engineMode, setEngineMode] = useLocalStorage<EngineMode>(
    'pantrypilot_engine_mode_v2',
    'demo',
  );

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [compareStoresOpen, setCompareStoresOpen] = useState(false);
  const [paketScheduleOpen, setPaketScheduleOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [swappingMealId, setSwappingMealId] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<{ day: string; meal: Meal } | null>(null);
  const [changeRestaurantTarget, setChangeRestaurantTarget] = useState<{
    day: string;
    meal: Meal;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const safePreferences: PlannerPreferences = useMemo(
    () => ({
      ...DEFAULT_PREFERENCES,
      ...preferences,
      dailyCalorieTarget:
        preferences.dailyCalorieTarget === undefined
          ? DEFAULT_PREFERENCES.dailyCalorieTarget
          : preferences.dailyCalorieTarget,
      weeklyRhythm: preferences.weeklyRhythm || DEFAULT_PREFERENCES.weeklyRhythm,
      paketDeliveryEnabled:
        preferences.paketDeliveryEnabled === undefined
          ? DEFAULT_PREFERENCES.paketDeliveryEnabled
          : preferences.paketDeliveryEnabled,
      paketDeliveryWindow:
        preferences.paketDeliveryWindow || DEFAULT_PREFERENCES.paketDeliveryWindow,
      paketCadence: preferences.paketCadence || DEFAULT_PREFERENCES.paketCadence,
    }),
    [preferences],
  );

  const basket = useMemo(
    () =>
      calculateSmartBasket(
        mealPlan,
        pantryItems,
        SUPERMARKETS,
        GROCERY_PRODUCTS,
        safePreferences.maxDistanceMeters,
        safePreferences.shoppingMode,
        safePreferences.householdSize,
        {
          enabled: safePreferences.paketDeliveryEnabled,
          cadence: safePreferences.paketCadence,
        },
      ),
    [
      mealPlan,
      pantryItems,
      safePreferences.maxDistanceMeters,
      safePreferences.shoppingMode,
      safePreferences.householdSize,
      safePreferences.paketDeliveryEnabled,
      safePreferences.paketCadence,
    ],
  );

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    try {
      const { plan, engineMode: nextMode } = await generateWeeklyMealPlan(
        safePreferences,
        pantryItems,
      );
      setMealPlan(plan);
      setEngineMode(nextMode);
      setCheckedKeys([]);
      notify('success', 'Your weekly meal plan is ready.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleLoadSamplePlan = () => {
    setMealPlan({ ...STARTER_MEAL_PLAN, engineMode: 'demo' });
    setEngineMode('demo');
    setCheckedKeys([]);
    notify('success', 'Sample 7-day plan loaded.');
  };

  const handleSwapMeal = async (day: string, meal: Meal) => {
    setSwappingMealId(meal.id);
    try {
      const remainingBudget = Math.max(
        5,
        Math.round(safePreferences.weeklyBudget - basket.totalCombinedCost + meal.estimatedCost),
      );
      const { meal: swappedMeal, engineMode: nextMode } = await swapSingleMeal({
        day,
        slot: meal.slot,
        mode: meal.mode ?? 'cook',
        currentMealName: meal.name,
        remainingBudget,
        preferences: safePreferences,
        pantryItems,
      });

      setMealPlan((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          engineMode: nextMode,
          days: prev.days.map((d) =>
            d.day === day
              ? {
                  ...d,
                  meals: d.meals.map((m) => (m.id === meal.id ? swappedMeal : m)),
                }
              : d,
          ),
        };
      });
      setEngineMode(nextMode);
      notify('success', `Swapped to ${swappedMeal.name}.`);
    } finally {
      setSwappingMealId(null);
    }
  };

  const handleToggleMealMode = (day: string, mealId: string, nextMode: MealSourceMode) => {
    setMealPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d, dIdx) =>
          d.day === day
            ? {
                ...d,
                meals: d.meals.map((m, mIdx) => {
                  if (m.id !== mealId) return m;
                  if (nextMode === 'order') {
                    return convertMealToOrder(
                      m,
                      safePreferences,
                      dIdx * 3 + mIdx,
                      (dIdx + mIdx) % 2 === 0 ? 'Wolt' : 'Korpa',
                    );
                  }
                  return convertMealToCook(m, safePreferences, pantryItems);
                }),
              }
            : d,
        ),
      };
    });
  };

  const handleApplyDayPreset = (day: string, preset: 'cook-all' | 'mix' | 'no-cook') => {
    setMealPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.day === day
            ? {
                ...d,
                meals: applyDayModePreset(d.meals, preset, safePreferences, pantryItems),
              }
            : d,
        ),
      };
    });

    const label =
      preset === 'cook-all'
        ? `${day} set to Cook All.`
        : preset === 'no-cook'
          ? `${day} set to No-Cook Day (Wolt & Korpa).`
          : `${day} set to Cook & Order mix.`;
    notify('info', label);
  };

  const handleSelectDeliveryDish = (
    day: string,
    mealId: string,
    dish: DeliveryDishTemplate,
  ) => {
    setMealPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.day === day
            ? {
                ...d,
                meals: d.meals.map((m) =>
                  m.id === mealId
                    ? applyDeliveryDishToMeal(m, dish, safePreferences.householdSize)
                    : m,
                ),
              }
            : d,
        ),
      };
    });
    notify('success', `Ordering ${dish.dishName} via ${dish.provider}.`);
  };

  const handleSelectGroupOrder = (
    day: string,
    mealId: string,
    payload: GroupOrderPayload,
  ) => {
    setMealPlan((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.day === day
            ? {
                ...d,
                meals: d.meals.map((m) =>
                  m.id === mealId ? applyGroupOrderToMeal(m, payload) : m,
                ),
              }
            : d,
        ),
      };
    });
    notify(
      'success',
      `${payload.provider} group order from ${payload.restaurantName} (${payload.personDishes.length} dishes) saved.`,
    );
  };

  const handleToggleItemChecked = (key: string) => {
    setCheckedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleTogglePaketDelivery = (enabled: boolean) => {
    setPreferences((prev) => ({
      ...DEFAULT_PREFERENCES,
      ...prev,
      paketDeliveryEnabled: enabled,
    }));
  };

  const handleChangePaketWindow = (windowSlot: PaketTimeSlot) => {
    setPreferences((prev) => ({
      ...DEFAULT_PREFERENCES,
      ...prev,
      paketDeliveryWindow: windowSlot,
    }));
  };

  const handleChangePaketCadence = (cadence: PaketCadence) => {
    setPreferences((prev) => ({
      ...DEFAULT_PREFERENCES,
      ...prev,
      paketCadence: cadence,
    }));
  };

  const handleAddPantryItem = (item: Omit<PantryItem, 'id'>) => {
    const newNorm = normalizeName(item.name);
    setPantryItems((prev) => {
      const existingIdx = prev.findIndex((p) => normalizeName(p.name) === newNorm);
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + item.quantity,
          useSoon: updated[existingIdx].useSoon || item.useSoon,
        };
        return updated;
      }
      return [
        {
          ...item,
          id: `pantry-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
        ...prev,
      ];
    });
  };

  const handleAddScannedItems = (scanned: PantryItem[]) => {
    setPantryItems((prev) => {
      const next = [...prev];
      for (const item of scanned) {
        const norm = normalizeName(item.name);
        const idx = next.findIndex((p) => normalizeName(p.name) === norm);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            quantity: next[idx].quantity + item.quantity,
            useSoon: next[idx].useSoon || item.useSoon,
          };
        } else {
          next.unshift(item);
        }
      }
      return next;
    });
  };

  const handleUpdatePantryQuantity = (id: string, delta: number) => {
    setPantryItems((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, quantity: Math.max(0, item.quantity + delta) }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleToggleUseSoon = (id: string) => {
    setPantryItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, useSoon: !item.useSoon } : item,
      ),
    );
  };

  const handleDeletePantryItem = (id: string) => {
    setPantryItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#FBF8F3] text-[#241E1A] flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 pb-24 sm:pb-12">
        <div className="max-w-[700px] mx-auto px-4 sm:px-6 py-5 sm:py-7">
          {activeTab === 'meals' && (
            <MealsScreen
              preferences={safePreferences}
              onChangePreferences={setPreferences}
              mealPlan={mealPlan}
              basket={basket}
              pantryItems={pantryItems}
              isGenerating={isGenerating}
              swappingMealId={swappingMealId}
              onGeneratePlan={handleGeneratePlan}
              onLoadSamplePlan={handleLoadSamplePlan}
              onSwapMeal={handleSwapMeal}
              onSelectRecipe={(day, meal) => setSelectedRecipe({ day, meal })}
              onToggleMealMode={handleToggleMealMode}
              onApplyDayPreset={handleApplyDayPreset}
              onOpenChangeRestaurant={(day, meal) => setChangeRestaurantTarget({ day, meal })}
            />
          )}

          {activeTab === 'groceries' && (
            <GroceriesScreen
              preferences={safePreferences}
              mealPlan={mealPlan}
              basket={basket}
              checkedKeys={checkedKeys}
              onToggleItemChecked={handleToggleItemChecked}
              onTogglePaketDelivery={handleTogglePaketDelivery}
              onChangePaketCadence={handleChangePaketCadence}
              onOpenPaketSchedule={() => setPaketScheduleOpen(true)}
              onOpenCompareStores={() => setCompareStoresOpen(true)}
              onGoToMeals={() => setActiveTab('meals')}
              onNotify={notify}
            />
          )}

          {activeTab === 'fridge' && (
            <FridgeScreen
              pantryItems={pantryItems}
              onAddItem={handleAddPantryItem}
              onAddScannedItems={handleAddScannedItems}
              onEngineModeChange={setEngineMode}
              onUpdateQuantity={handleUpdatePantryQuantity}
              onToggleUseSoon={handleToggleUseSoon}
              onDeleteItem={handleDeletePantryItem}
              onNotify={notify}
            />
          )}

          <div
            aria-label="Planner engine mode"
            className="mt-6 flex justify-center sm:justify-start"
          >
            <div className="select-none inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FFFFFF]/90 border border-[#EBE3D5] text-[11px] font-medium text-[#6E655F]">
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  engineMode === 'live' ? 'bg-[#2E6F40]' : 'bg-[#B5AAA0]'
                }`}
              />
              <span>{engineMode === 'live' ? 'Live AI' : 'Demo Mode'}</span>
            </div>
          </div>
        </div>
      </main>

      <PlanSettingsModal
        open={settingsOpen}
        preferences={safePreferences}
        hasActivePlan={Boolean(mealPlan && mealPlan.days.length > 0)}
        isGenerating={isGenerating}
        onChangePreferences={setPreferences}
        onGeneratePlan={handleGeneratePlan}
        onLoadSamplePlan={handleLoadSamplePlan}
        onClose={() => setSettingsOpen(false)}
      />

      <StoreCompareModal
        open={compareStoresOpen}
        maxDistanceMeters={safePreferences.maxDistanceMeters}
        shoppingMode={safePreferences.shoppingMode}
        basket={basket}
        onChangeShoppingMode={(mode) =>
          setPreferences((prev) => ({ ...prev, shoppingMode: mode }))
        }
        onExpandRadius={() =>
          setPreferences((prev) => ({ ...prev, maxDistanceMeters: 800 }))
        }
        onClose={() => setCompareStoresOpen(false)}
      />

      <RecipeModal
        meal={selectedRecipe?.meal ?? null}
        dayLabel={selectedRecipe?.day ?? ''}
        householdSize={safePreferences.householdSize}
        pantryItems={pantryItems}
        onClose={() => setSelectedRecipe(null)}
      />

      <ChangeRestaurantModal
        target={changeRestaurantTarget}
        preferences={safePreferences}
        onSelectDish={handleSelectDeliveryDish}
        onSelectGroupOrder={handleSelectGroupOrder}
        onClose={() => setChangeRestaurantTarget(null)}
      />

      {mealPlan && (
        <PaketScheduleModal
          open={paketScheduleOpen}
          mealPlan={mealPlan}
          deliveryWindow={safePreferences.paketDeliveryWindow}
          cadence={safePreferences.paketCadence}
          hasGroceries={basket.shoppingList.length > 0}
          onChangeWindow={handleChangePaketWindow}
          onChangeCadence={handleChangePaketCadence}
          onClose={() => setPaketScheduleOpen(false)}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
