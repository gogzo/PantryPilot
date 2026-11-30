import { useEffect, useMemo, useState } from 'react';
import { Bike, Users, X } from 'lucide-react';
import {
  computeGroupOrderTotals,
  DeliveryDishTemplate,
  getDeliveryAlternatives,
  getRestaurantOptionsForSlotAndDiet,
} from '../data/deliveryCatalog';
import { DeliveryProvider, Meal, PlannerPreferences } from '../types/pantry';

export interface GroupOrderPayload {
  provider: DeliveryProvider;
  restaurantName: string;
  deliveryMinutes: number;
  deliveryFee: number;
  personDishes: DeliveryDishTemplate[];
}

interface ChangeRestaurantModalProps {
  target: { day: string; meal: Meal } | null;
  preferences: PlannerPreferences;
  onSelectDish: (day: string, mealId: string, dish: DeliveryDishTemplate) => void;
  onSelectGroupOrder: (day: string, mealId: string, payload: GroupOrderPayload) => void;
  onClose: () => void;
}

export function ChangeRestaurantModal({
  target,
  preferences,
  onSelectDish,
  onSelectGroupOrder,
  onClose,
}: ChangeRestaurantModalProps) {
  const canCustomizePerPerson = preferences.householdSize > 1;
  const targetMeal = target?.meal ?? null;

  const restaurantOptions = useMemo(() => {
    if (!targetMeal) return [];
    return getRestaurantOptionsForSlotAndDiet({
      slot: targetMeal.slot,
      diet: preferences.diet,
      preferredRestaurantName: targetMeal.orderDetails?.restaurantName,
    });
  }, [targetMeal, preferences.diet]);

  const [groupMode, setGroupMode] = useState(false);
  const [selectedRestaurantName, setSelectedRestaurantName] = useState<string>('');
  const [personDishKeys, setPersonDishKeys] = useState<string[]>([]);

  useEffect(() => {
    if (!targetMeal) return;

    const initialGroup = Boolean(
      canCustomizePerPerson && targetMeal.orderDetails?.isGroupOrder,
    );
    setGroupMode(initialGroup);

    const preferredRest =
      restaurantOptions.find(
        (r) => r.restaurantName === targetMeal.orderDetails?.restaurantName,
      ) ?? restaurantOptions[0];

    if (!preferredRest) return;
    setSelectedRestaurantName(preferredRest.restaurantName);

    const peopleCount = Math.max(1, preferences.householdSize);
    const existingSelections = targetMeal.orderDetails?.personSelections;
    if (
      initialGroup &&
      existingSelections &&
      existingSelections.length === peopleCount &&
      existingSelections.every((s) =>
        preferredRest.dishes.some((d) => d.key === s.dishKey),
      )
    ) {
      setPersonDishKeys(existingSelections.map((s) => s.dishKey));
    } else {
      const defaults = Array.from({ length: peopleCount }, (_, idx) => {
        const matchedCurrent =
          idx === 0
            ? preferredRest.dishes.find((d) => d.dishName === targetMeal.name)
            : undefined;
        const picked =
          matchedCurrent ?? preferredRest.dishes[idx % preferredRest.dishes.length];
        return picked.key;
      });
      setPersonDishKeys(defaults);
    }
  }, [targetMeal, canCustomizePerPerson, preferences.householdSize, restaurantOptions]);

  useEffect(() => {
    if (!target) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [target, onClose]);

  if (!target) return null;

  const { day, meal } = target;
  const targetPerMealCalories =
    preferences.dailyCalorieTarget && preferences.dailyCalorieTarget > 0
      ? Math.round(preferences.dailyCalorieTarget / preferences.mealsPerDay)
      : null;

  const alternatives = getDeliveryAlternatives({
    slot: meal.slot,
    diet: preferences.diet,
    targetCalories: targetPerMealCalories,
    householdSize: preferences.householdSize,
    currentDishName: meal.name,
    limit: 4,
  });

  const activeRestaurant =
    restaurantOptions.find((r) => r.restaurantName === selectedRestaurantName) ??
    restaurantOptions[0];

  const handleSelectRestaurant = (restaurantName: string) => {
    setSelectedRestaurantName(restaurantName);
    const nextRest = restaurantOptions.find((r) => r.restaurantName === restaurantName);
    if (!nextRest) return;
    const peopleCount = Math.max(1, preferences.householdSize);
    setPersonDishKeys(
      Array.from(
        { length: peopleCount },
        (_, idx) => nextRest.dishes[idx % nextRest.dishes.length].key,
      ),
    );
  };

  const selectedPersonDishes: DeliveryDishTemplate[] = activeRestaurant
    ? Array.from({ length: Math.max(1, preferences.householdSize) }, (_, idx) => {
        const key = personDishKeys[idx];
        return (
          activeRestaurant.dishes.find((d) => d.key === key) ??
          activeRestaurant.dishes[idx % activeRestaurant.dishes.length]
        );
      })
    : [];

  const groupTotals = activeRestaurant
    ? computeGroupOrderTotals(selectedPersonDishes, activeRestaurant.deliveryFee)
    : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-restaurant-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[86vh] overflow-y-auto bg-[#FFFFFF] border border-[#EBE3D5] rounded-2xl shadow-2xl p-4 sm:p-6 space-y-3.5"
      >
        <div className="flex items-start justify-between gap-4 pb-3 border-b border-[#EBE3D5]">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#B46914] flex items-center gap-1.5">
              <Bike className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {day} · {meal.slot} · {preferences.diet}
              </span>
            </div>
            <h2
              id="change-restaurant-title"
              className="font-display text-lg sm:text-xl font-bold text-[#241E1A] leading-snug"
            >
              Change restaurant &amp; dish
            </h2>
            <p className="text-xs text-[#6E655F]">
              Currently: <span className="font-semibold text-[#241E1A]">{meal.name}</span>
              {meal.orderDetails ? ` (${meal.orderDetails.restaurantName})` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close restaurant picker"
            className="w-10 h-10 flex items-center justify-center rounded-full border border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A] hover:bg-[#FBF8F3] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Same-Restaurant Group Ordering Toggle when People > 1 */}
        {canCustomizePerPerson && (
          <div className="rounded-2xl border border-[#EBE3D5] bg-[#FBF8F3] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                aria-hidden="true"
                className="w-8 h-8 rounded-full bg-[#FDF6EC] border border-[#F3DFBF] flex items-center justify-center text-[#B46914] shrink-0"
              >
                <Users className="w-4 h-4" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-[#241E1A] leading-snug">
                Customize dish per person (1 shared delivery fee)
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={groupMode}
              aria-label="Customize dish per person (1 shared delivery fee)"
              onClick={() => setGroupMode((prev) => !prev)}
              className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold border shrink-0 ${
                groupMode
                  ? 'bg-[#D95D39] border-[#D95D39] text-white'
                  : 'bg-[#FFFFFF] border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A]'
              }`}
            >
              {groupMode ? 'On' : 'Off'}
            </button>
          </div>
        )}

        {groupMode && canCustomizePerPerson && activeRestaurant && groupTotals ? (
          <div className="space-y-3">
            {/* Restaurant Picker Strip */}
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#6E655F]">
                Choose 1 restaurant ({activeRestaurant.dishes.length} dishes on menu)
              </span>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {restaurantOptions.slice(0, 6).map((opt) => {
                  const active = opt.restaurantName === activeRestaurant.restaurantName;
                  return (
                    <button
                      key={opt.restaurantName}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectRestaurant(opt.restaurantName)}
                      className={`min-h-[40px] px-3 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors shrink-0 ${
                        active
                          ? 'bg-[#241E1A] border-[#241E1A] text-white'
                          : 'bg-[#FFFFFF] border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A] hover:bg-[#FBF8F3]'
                      }`}
                    >
                      {opt.provider} · {opt.restaurantName}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Per-Person Dish Rows */}
            <div className="rounded-2xl border border-[#EBE3D5] divide-y divide-[#EBE3D5] overflow-hidden">
              {selectedPersonDishes.map((dish, idx) => {
                const personNum = idx + 1;
                return (
                  <div
                    key={personNum}
                    className="px-3.5 py-2.5 bg-[#FFFFFF] flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2"
                  >
                    <div className="flex items-center justify-between gap-2 sm:w-20 shrink-0">
                      <span className="text-xs font-semibold text-[#241E1A]">
                        Person {personNum}
                      </span>
                      <span className="sm:hidden text-xs font-semibold text-[#6E655F] tabular-nums">
                        ${dish.basePrice.toFixed(2)} · {dish.calories} kcal
                      </span>
                    </div>

                    <select
                      aria-label={`Dish for Person ${personNum}`}
                      value={dish.key}
                      onChange={(e) => {
                        const nextKey = e.target.value;
                        setPersonDishKeys((prev) => {
                          const next = [...prev];
                          next[idx] = nextKey;
                          return next;
                        });
                      }}
                      className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl border border-[#EBE3D5] bg-[#FBF8F3] text-xs font-medium text-[#241E1A] focus:outline-none focus:ring-2 focus:ring-[#D95D39]/25 focus:border-[#D95D39]"
                    >
                      {activeRestaurant.dishes.map((menuDish) => (
                        <option key={menuDish.key} value={menuDish.key}>
                          {menuDish.dishName} (${menuDish.basePrice.toFixed(2)} · {menuDish.calories} kcal)
                        </option>
                      ))}
                    </select>

                    <span className="hidden sm:inline text-xs font-semibold text-[#241E1A] tabular-nums shrink-0 w-24 text-right">
                      ${dish.basePrice.toFixed(2)} · {dish.calories}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Group Order Math Summary */}
            <div className="rounded-2xl bg-[#FBF8F3] border border-[#EBE3D5] px-3.5 py-3 space-y-1 text-xs tabular-nums">
              <div className="flex items-center justify-between text-[#6E655F]">
                <span>
                  {preferences.householdSize} dishes from {activeRestaurant.restaurantName}
                </span>
                <span className="font-semibold text-[#241E1A]">
                  ${groupTotals.dishSubtotal.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#6E655F]">
                <span>1 shared {activeRestaurant.provider} delivery fee</span>
                <span className="font-semibold text-[#241E1A]">
                  ${groupTotals.deliveryFee.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between text-[#6E655F]">
                <span>Daily calorie bar avg. per person</span>
                <span className="font-semibold text-[#2E6F40]">
                  {groupTotals.averageCalories} kcal
                </span>
              </div>
              <div className="pt-2 border-t border-[#EBE3D5] flex items-center justify-between text-sm font-bold text-[#241E1A]">
                <span>Group order total</span>
                <span>${groupTotals.totalPrice.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectGroupOrder(day, meal.id, {
                  provider: activeRestaurant.provider,
                  restaurantName: activeRestaurant.restaurantName,
                  deliveryMinutes: activeRestaurant.deliveryMinutes,
                  deliveryFee: activeRestaurant.deliveryFee,
                  personDishes: selectedPersonDishes,
                });
                onClose();
              }}
              className="w-full min-h-[44px] rounded-full bg-[#D95D39] hover:bg-[#C24E2C] text-white text-sm font-semibold tabular-nums transition-colors"
            >
              Confirm group order · ${groupTotals.totalPrice.toFixed(2)}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {alternatives.map((dish) => (
              <button
                key={dish.key}
                type="button"
                onClick={() => {
                  onSelectDish(day, meal.id, dish);
                  onClose();
                }}
                className="w-full text-left rounded-2xl border border-[#EBE3D5] hover:border-[#D98A2B] bg-[#FFFFFF] hover:bg-[#FBF8F3]/60 p-4 space-y-2 transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center flex-wrap gap-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#FDF6EC] border border-[#F3DFBF] text-[#B46914] text-xs font-semibold tabular-nums">
                      {dish.provider} • {dish.deliveryMinutes} min
                    </span>
                    <span className="text-xs font-medium text-[#6E655F]">
                      {dish.restaurantName}
                    </span>
                  </div>
                  <span className="tabular-nums text-sm font-bold text-[#241E1A] shrink-0">
                    ${dish.totalPrice.toFixed(2)}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-[#241E1A] leading-snug">
                  {dish.dishName}
                </h3>

                <p className="text-xs text-[#6E655F] leading-relaxed">{dish.dishDescription}</p>

                <div className="pt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6E655F] tabular-nums">
                  <span className="font-semibold text-[#241E1A]">{dish.calories} kcal</span>
                  <span aria-hidden="true">·</span>
                  <span>{dish.protein}g P</span>
                  <span aria-hidden="true">·</span>
                  <span>{dish.carbs}g C</span>
                  <span aria-hidden="true">·</span>
                  <span>{dish.fat}g F</span>
                  <span className="ml-auto text-[11px] text-[#6E655F]">
                    For {preferences.householdSize}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
