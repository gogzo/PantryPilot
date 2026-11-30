import { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { getDayMealPresetState } from '../data/deliveryCatalog';
import {
  BasketSummary,
  Meal,
  MealPlan,
  MealSourceMode,
  PantryItem,
  PlannerPreferences,
} from '../types/pantry';
import { findMatchingPantryItem, getMealMacros } from '../utils/optimizer';
import { PlanSetupForm } from './PlanSetupForm';

interface MealsScreenProps {
  preferences: PlannerPreferences;
  onChangePreferences: (next: PlannerPreferences) => void;
  mealPlan: MealPlan | null;
  basket: BasketSummary;
  pantryItems: PantryItem[];
  isGenerating: boolean;
  swappingMealId: string | null;
  onGeneratePlan: () => void;
  onLoadSamplePlan: () => void;
  onSwapMeal: (day: string, meal: Meal) => void;
  onSelectRecipe: (day: string, meal: Meal) => void;
  onToggleMealMode: (day: string, mealId: string, nextMode: MealSourceMode) => void;
  onApplyDayPreset: (day: string, preset: 'cook-all' | 'mix' | 'no-cook') => void;
  onOpenChangeRestaurant: (day: string, meal: Meal) => void;
}

const SHORT_DAYS: Record<string, string> = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

const DAY_PRESETS: Array<{ id: 'cook-all' | 'mix' | 'no-cook'; label: string }> = [
  { id: 'cook-all', label: 'Cook All' },
  { id: 'mix', label: 'Mix' },
  { id: 'no-cook', label: 'No-Cook' },
];

function formatBudgetAmount(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return Number.isInteger(rounded) ? `${rounded}` : rounded.toFixed(0);
}

function getMealVisualAnchor(meal: Meal): { emoji: string; bgClass: string } {
  const isOrder = (meal.mode ?? 'cook') === 'order';
  const name = meal.name.toLowerCase();
  if (
    name.includes('pasta') ||
    name.includes('penne') ||
    name.includes('spaghetti') ||
    name.includes('tagliatelle') ||
    name.includes('noodle')
  ) {
    return { emoji: '🍝', bgClass: isOrder ? 'bg-[#FDF6EC]' : 'bg-[#FDF1EC]' };
  }
  if (
    name.includes('salad') ||
    name.includes('greens') ||
    name.includes('caesar') ||
    name.includes('falafel')
  ) {
    return { emoji: '🥗', bgClass: isOrder ? 'bg-[#FDF6EC]' : 'bg-[#EDF5F0]' };
  }
  if (
    name.includes('egg') ||
    name.includes('omelet') ||
    name.includes('frittata') ||
    name.includes('scramble') ||
    name.includes('shakshuka')
  ) {
    return { emoji: '🍳', bgClass: 'bg-[#FDF6EC]' };
  }
  if (
    name.includes('oat') ||
    name.includes('pancake') ||
    name.includes('toast') ||
    name.includes('granola') ||
    name.includes('parfait') ||
    name.includes('acai')
  ) {
    return { emoji: '🥣', bgClass: 'bg-[#FDF6EC]' };
  }
  if (
    name.includes('soup') ||
    name.includes('chili') ||
    name.includes('stew') ||
    name.includes('curry')
  ) {
    return { emoji: '🍲', bgClass: isOrder ? 'bg-[#FDF6EC]' : 'bg-[#FDF1EC]' };
  }
  if (
    name.includes('taco') ||
    name.includes('quesadilla') ||
    name.includes('burrito') ||
    name.includes('fajita') ||
    name.includes('wrap')
  ) {
    return { emoji: '🌮', bgClass: 'bg-[#FDF6EC]' };
  }
  if (
    name.includes('salmon') ||
    name.includes('fish') ||
    name.includes('tuna') ||
    name.includes('shrimp') ||
    name.includes('poke')
  ) {
    return { emoji: '🐟', bgClass: isOrder ? 'bg-[#FDF6EC]' : 'bg-[#EEF5F7]' };
  }
  if (
    name.includes('rice') ||
    name.includes('bowl') ||
    name.includes('stir-fry') ||
    name.includes('stir fry') ||
    name.includes('teriyaki')
  ) {
    return { emoji: '🍚', bgClass: isOrder ? 'bg-[#FDF6EC]' : 'bg-[#F5F1EB]' };
  }
  if (name.includes('sandwich') || name.includes('burger') || name.includes('melt')) {
    return { emoji: '🥪', bgClass: 'bg-[#FDF6EC]' };
  }
  if (
    name.includes('chicken') ||
    name.includes('turkey') ||
    name.includes('steak') ||
    name.includes('beef') ||
    name.includes('skillet') ||
    name.includes('skewer')
  ) {
    return { emoji: '🥘', bgClass: isOrder ? 'bg-[#FDF6EC]' : 'bg-[#FDF1EC]' };
  }
  if (isOrder) {
    return { emoji: '🛵', bgClass: 'bg-[#FDF6EC]' };
  }
  if (meal.slot === 'Breakfast') {
    return { emoji: '🍳', bgClass: 'bg-[#FDF6EC]' };
  }
  if (meal.slot === 'Lunch') {
    return { emoji: '🥗', bgClass: 'bg-[#EDF5F0]' };
  }
  return { emoji: '🍽️', bgClass: 'bg-[#FDF1EC]' };
}

function formatFridgeMatchText(meal: Meal, pantryItems: PantryItem[]): string | null {
  const matchedNames: string[] = [];
  for (const ing of meal.ingredients) {
    const match = findMatchingPantryItem(ing.name, pantryItems);
    if (match && !matchedNames.includes(match.name)) {
      matchedNames.push(match.name);
    }
  }
  if (matchedNames.length === 0) return null;
  if (matchedNames.length === 1) return `Uses your ${matchedNames[0]}`;
  if (matchedNames.length === 2) return `Uses your ${matchedNames[0]} & ${matchedNames[1]}`;
  return `Uses your ${matchedNames[0]}, ${matchedNames[1]} +${matchedNames.length - 2}`;
}

export function MealsScreen({
  preferences,
  onChangePreferences,
  mealPlan,
  basket,
  pantryItems,
  isGenerating,
  swappingMealId,
  onGeneratePlan,
  onLoadSamplePlan,
  onSwapMeal,
  onSelectRecipe,
  onToggleMealMode,
  onApplyDayPreset,
  onOpenChangeRestaurant,
}: MealsScreenProps) {
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  const [budgetDetailsOpen, setBudgetDetailsOpen] = useState(false);
  const budgetPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!budgetDetailsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        budgetPopoverRef.current &&
        !budgetPopoverRef.current.contains(e.target as Node)
      ) {
        setBudgetDetailsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBudgetDetailsOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKey);
    };
  }, [budgetDetailsOpen]);

  // Calm skeleton loader while Gemini generates meals
  if (isGenerating) {
    return (
      <div className="space-y-[14px]" aria-label="Creating meal plan">
        <div className="warm-card rounded-2xl px-5 py-3.5 text-sm text-[#6E655F] text-center">
          Cooking up a 7-day menu around your budget, pantry, and Wolt/Korpa rhythm...
        </div>
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="warm-card rounded-2xl p-5 flex items-center gap-4 animate-pulse"
          >
            <div className="w-11 h-11 rounded-xl bg-[#F7F2E9] shrink-0" />
            <div className="flex-1 space-y-2.5">
              <div className="h-3 w-28 bg-[#F7F2E9] rounded-full" />
              <div className="h-5 w-2/3 bg-[#EBE3D5] rounded-full" />
              <div className="h-4 w-36 bg-[#EDF5F0] rounded-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // First-Time Setup State (before a plan is generated)
  if (!mealPlan || mealPlan.days.length === 0) {
    return (
      <section aria-label="First-time meal setup" className="pt-2 sm:pt-4">
        <div className="warm-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-[#241E1A]">
              What&apos;s cooking this week?
            </h1>
            <p className="text-sm text-[#6E655F] leading-relaxed">
              Set your budget, household size, and weekly rhythm. Mix home cooking with Wolt &amp; Korpa anytime.
            </p>
          </div>

          <PlanSetupForm
            preferences={preferences}
            onChangePreferences={onChangePreferences}
            primaryLabel="Create Meal Plan"
            isGenerating={isGenerating}
            onSubmitPrimary={onGeneratePlan}
            secondaryAction={{
              label: 'Preview sample week',
              onClick: onLoadSamplePlan,
            }}
          />
        </div>
      </section>
    );
  }

  const activeDayObj =
    mealPlan.days.find((d) => d.day === selectedDay) ?? mealPlan.days[0];
  const dayPresetState = getDayMealPresetState(activeDayObj.meals);

  const todayCalories = activeDayObj.meals.reduce(
    (sum, meal) => sum + getMealMacros(meal).calories,
    0,
  );
  const calorieTarget = preferences.dailyCalorieTarget;
  const calorieRatio = calorieTarget
    ? Math.min(100, Math.round((todayCalories / calorieTarget) * 100))
    : 0;
  const isNearTarget = Boolean(
    calorieTarget &&
      todayCalories >= calorieTarget * 0.9 &&
      todayCalories <= calorieTarget * 1.1,
  );

  const isOverBudget = basket.totalCombinedCost > preferences.weeklyBudget;

  return (
    <div className="space-y-[14px]">
      {/* Compact Top Status Strip: 1 sleek card, 2 clean columns */}
      <section
        aria-label="Weekly budget and daily calorie summary"
        className="warm-card rounded-2xl px-4 sm:px-5 py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5 items-center"
      >
        {/* Column 1: Weekly Budget + Details Popover */}
        <div ref={budgetPopoverRef} className="relative flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-medium text-[#6E655F]">Weekly Budget</div>
            <div className="text-sm sm:text-[15px] font-semibold tabular-nums mt-0.5">
              <span className={isOverBudget ? 'text-[#D95D39]' : 'text-[#241E1A]'}>
                ${formatBudgetAmount(basket.totalCombinedCost)}
              </span>{' '}
              <span className="text-[#6E655F] font-normal">/ ${preferences.weeklyBudget}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBudgetDetailsOpen((prev) => !prev)}
            aria-expanded={budgetDetailsOpen}
            aria-controls="weekly-budget-popover"
            className="min-h-[40px] px-3 rounded-full text-xs font-semibold text-[#D95D39] hover:text-[#C24E2C] hover:bg-[#FDF1EC] transition-colors shrink-0"
          >
            Details
          </button>

          {budgetDetailsOpen && (
            <div
              id="weekly-budget-popover"
              role="dialog"
              aria-label="Weekly budget breakdown"
              className="absolute right-0 top-full mt-2 z-20 w-full min-w-[240px] max-w-[300px] bg-[#FFFFFF] border border-[#EBE3D5] rounded-2xl shadow-xl p-4 space-y-2.5 text-xs tabular-nums"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6E655F]">Groceries</span>
                <span className="font-semibold text-[#241E1A]">
                  ${basket.totalBasketCost.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6E655F]">Wolt &amp; Korpa</span>
                <span className="font-semibold text-[#241E1A]">
                  ${basket.totalOrderCost.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#6E655F]">Fridge savings</span>
                <span className="font-semibold text-[#2E6F40]">
                  −${basket.totalPantrySavings.toFixed(2)}
                </span>
              </div>
              <div className="pt-2 border-t border-[#EBE3D5] flex items-center justify-between gap-2">
                <span className="text-[#6E655F]">
                  Roommate split ({preferences.householdSize}p)
                </span>
                <span className="font-semibold text-[#241E1A]">
                  ${basket.costPerPerson.toFixed(2)}/person
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Column 2: Today's Calories */}
        <div className="border-t sm:border-t-0 sm:border-l border-[#EBE3D5] pt-3 sm:pt-0 sm:pl-5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
            <span className="font-medium text-[#6E655F]">Today&apos;s Calories</span>
            {calorieTarget ? (
              <span className="font-semibold text-[#241E1A]">
                {todayCalories.toLocaleString()} / {calorieTarget.toLocaleString()} kcal
              </span>
            ) : (
              <span className="font-semibold text-[#241E1A]">
                {todayCalories.toLocaleString()} kcal
              </span>
            )}
          </div>
          {calorieTarget && (
            <div
              role="progressbar"
              aria-label="Daily calorie target progress"
              aria-valuenow={todayCalories}
              aria-valuemin={0}
              aria-valuemax={calorieTarget}
              className="h-1.5 w-full rounded-full bg-[#F7F2E9] overflow-hidden"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isNearTarget ? 'bg-[#2E6F40]' : 'bg-[#D95D39]'
                }`}
                style={{ width: `${calorieRatio}%` }}
              />
            </div>
          )}
        </div>
      </section>

      {/* Mon–Sun Pill Selector + Single-Row Day Controls */}
      <div className="space-y-3">
        <div
          role="tablist"
          aria-label="Select day of week"
          className="warm-card grid grid-cols-7 gap-1 rounded-2xl p-1.5"
        >
          {mealPlan.days.map((dayObj) => {
            const active = dayObj.day === activeDayObj.day;
            return (
              <button
                key={dayObj.day}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedDay(dayObj.day)}
                className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-[#D95D39] text-white shadow-xs'
                    : 'text-[#6E655F] hover:text-[#241E1A] hover:bg-[#FBF8F3]'
                }`}
              >
                {SHORT_DAYS[dayObj.day] ?? dayObj.day.slice(0, 3)}
              </button>
            );
          })}
        </div>

        {/* Single-Row Day Name + 3 Preset Pills */}
        <div
          aria-label={`${activeDayObj.day} cooking style`}
          className="flex items-center justify-between gap-2 px-1"
        >
          <h1 className="font-display text-lg sm:text-xl font-bold text-[#241E1A] truncate">
            {activeDayObj.day}
          </h1>

          <div role="group" aria-label="Day meal mode presets" className="flex items-center gap-1 shrink-0">
            {DAY_PRESETS.map((preset) => {
              const active = dayPresetState === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onApplyDayPreset(activeDayObj.day, preset.id)}
                  className={`min-h-[40px] px-2.5 sm:px-3.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap ${
                    active
                      ? preset.id === 'no-cook'
                        ? 'bg-[#D98A2B] border-[#D98A2B] text-white'
                        : 'bg-[#241E1A] border-[#241E1A] text-white'
                      : 'bg-[#FFFFFF] border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A] hover:bg-[#F7F2E9]'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Selected Day Minimal Meal Cards (3 Focal Points) */}
      <section aria-label={`${activeDayObj.day} meals`} className="space-y-[14px]">
        {activeDayObj.meals.map((meal) => {
          const isOrder = (meal.mode ?? 'cook') === 'order';
          const fridgeLabel = !isOrder ? formatFridgeMatchText(meal, pantryItems) : null;
          const isSwapping = swappingMealId === meal.id;
          const visual = getMealVisualAnchor(meal);
          const { calories } = getMealMacros(meal);
          const orderInfo = meal.orderDetails;

          const isGroupOrder = Boolean(
            isOrder &&
              orderInfo?.isGroupOrder &&
              orderInfo.personSelections &&
              orderInfo.personSelections.length > 1,
          );

          const eyebrowText =
            isOrder && orderInfo
              ? isGroupOrder
                ? `${meal.slot.toUpperCase()} • ${orderInfo.provider.toUpperCase()} • AVG ${calories} KCAL`
                : `${meal.slot.toUpperCase()} • ${orderInfo.provider.toUpperCase()} • ${calories} KCAL`
              : `${meal.slot.toUpperCase()} • ${meal.prepMinutes} MIN • ${calories} KCAL`;

          return (
            <article
              key={meal.id}
              className={`warm-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                isOrder
                  ? 'border-[#F0DEC0] hover:border-[#D98A2B]/60'
                  : 'hover:border-[#DED3C0]'
              }`}
            >
              {/* Left (44x44 tile) + Center (Eyebrow + Dish Title + Single Pill) */}
              <div className="flex-1 min-w-0 space-y-1.5">
                <button
                  type="button"
                  onClick={() =>
                    isOrder
                      ? onOpenChangeRestaurant(activeDayObj.day, meal)
                      : onSelectRecipe(activeDayObj.day, meal)
                  }
                  className="w-full flex items-start gap-3 text-left group"
                >
                  <div
                    aria-hidden="true"
                    className={`w-11 h-11 rounded-xl ${visual.bgClass} border border-[#EBE3D5]/70 flex items-center justify-center text-xl shrink-0 group-hover:scale-[1.03] transition-transform`}
                  >
                    {visual.emoji}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="text-[11px] sm:text-xs font-semibold uppercase tracking-wide text-[#6E655F] tabular-nums">
                      {eyebrowText}
                    </div>
                    <h2 className="font-display text-[17px] font-bold text-[#241E1A] leading-snug group-hover:text-[#D95D39] transition-colors mt-0.5">
                      {meal.name}
                    </h2>
                  </div>
                </button>

                {/* Single Bottom Pill */}
                {isOrder && orderInfo ? (
                  <div className="pl-[56px]">
                    <button
                      type="button"
                      onClick={() => onOpenChangeRestaurant(activeDayObj.day, meal)}
                      className="inline-flex items-center min-h-[40px] px-3 py-1.5 rounded-full bg-[#FDF6EC] border border-[#F3DFBF] hover:bg-[#FAEBD4] text-[#B46914] text-xs font-semibold tabular-nums text-left transition-colors"
                    >
                      {isGroupOrder && orderInfo.personSelections
                        ? `${orderInfo.provider} • ${orderInfo.restaurantName} (${orderInfo.personSelections.length} dishes, 1 delivery fee) • $${orderInfo.totalPrice.toFixed(2)}`
                        : `${orderInfo.provider} • $${orderInfo.totalPrice.toFixed(2)} • Change dish`}
                    </button>
                  </div>
                ) : (
                  fridgeLabel && (
                    <div className="pl-[56px]">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#EDF5F0] text-[#2E6F40] text-xs font-medium leading-tight">
                        {fridgeLabel}
                      </span>
                    </div>
                  )
                )}
              </div>

              {/* Right: Cook | Order Switch + Subtle Swap Button */}
              <div className="flex items-center justify-end gap-1.5 pl-[56px] sm:pl-0 shrink-0">
                <div
                  role="group"
                  aria-label={`${meal.slot} Cook or Order switch`}
                  className="inline-flex items-center bg-[#F7F2E9] border border-[#EBE3D5] rounded-full p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={!isOrder}
                    onClick={() => {
                      if (isOrder) onToggleMealMode(activeDayObj.day, meal.id, 'cook');
                    }}
                    className={`min-h-[40px] px-3 rounded-full text-xs font-semibold transition-colors ${
                      !isOrder
                        ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs'
                        : 'text-[#6E655F] hover:text-[#241E1A]'
                    }`}
                  >
                    Cook
                  </button>
                  <button
                    type="button"
                    aria-pressed={isOrder}
                    onClick={() => {
                      if (!isOrder) onToggleMealMode(activeDayObj.day, meal.id, 'order');
                    }}
                    className={`min-h-[40px] px-3 rounded-full text-xs font-semibold transition-colors ${
                      isOrder
                        ? 'bg-[#D98A2B] text-white shadow-xs'
                        : 'text-[#6E655F] hover:text-[#241E1A]'
                    }`}
                  >
                    Order
                  </button>
                </div>

                {!isOrder && (
                  <button
                    type="button"
                    onClick={() => onSwapMeal(activeDayObj.day, meal)}
                    disabled={isSwapping}
                    aria-label={`Swap ${activeDayObj.day} ${meal.slot}: ${meal.name}`}
                    title="Swap meal"
                    className="w-10 h-10 flex items-center justify-center rounded-full border border-[#EBE3D5] text-[#6E655F] hover:text-[#D95D39] hover:border-[#D95D39]/40 hover:bg-[#FBF8F3] disabled:opacity-50 transition-colors shrink-0"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${isSwapping ? 'animate-spin text-[#D95D39]' : ''}`}
                      aria-hidden="true"
                    />
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
