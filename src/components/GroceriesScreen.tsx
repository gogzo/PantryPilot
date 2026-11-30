import { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import {
  AisleCategory,
  BasketSummary,
  MealPlan,
  PaketCadence,
  PlannerPreferences,
} from '../types/pantry';
import { formatShoppingListText } from '../utils/optimizer';

interface GroceriesScreenProps {
  preferences: PlannerPreferences;
  mealPlan: MealPlan | null;
  basket: BasketSummary;
  checkedKeys: string[];
  onToggleItemChecked: (key: string) => void;
  onTogglePaketDelivery: (enabled: boolean) => void;
  onChangePaketCadence: (cadence: PaketCadence) => void;
  onOpenPaketSchedule: () => void;
  onOpenCompareStores: () => void;
  onGoToMeals: () => void;
  onNotify: (type: 'success' | 'error' | 'info', message: string) => void;
}

const CATEGORY_ORDER: AisleCategory[] = ['Produce', 'Proteins', 'Pantry', 'Dairy'];

export function GroceriesScreen({
  preferences,
  mealPlan,
  basket,
  checkedKeys,
  onToggleItemChecked,
  onTogglePaketDelivery,
  onChangePaketCadence,
  onOpenPaketSchedule,
  onOpenCompareStores,
  onGoToMeals,
  onNotify,
}: GroceriesScreenProps) {
  const [skippedExpanded, setSkippedExpanded] = useState(false);

  if (!mealPlan || mealPlan.days.length === 0) {
    return (
      <section className="warm-card rounded-2xl p-8 text-center space-y-4">
        <h1 className="font-display text-xl font-bold text-[#241E1A]">No grocery list yet</h1>
        <p className="text-sm text-[#6E655F] max-w-sm mx-auto leading-relaxed">
          Create a weekly meal plan first and we&apos;ll find the lowest prices at nearby stores.
        </p>
        <button
          type="button"
          onClick={onGoToMeals}
          className="min-h-[40px] px-5 bg-[#D95D39] hover:bg-[#C24E2C] text-white text-sm font-semibold rounded-full transition-colors"
        >
          Go to Meals
        </button>
      </section>
    );
  }

  const checkedSet = new Set(checkedKeys);
  const bestStore = basket.selectedOneStopStore;
  const isTwoPerWeek = preferences.paketCadence === 'two-per-week';

  const handleCopyList = async () => {
    const text = formatShoppingListText(basket, preferences.householdSize, preferences.shoppingMode);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', 'Grocery list and roommate split copied.');
    } catch {
      onNotify('info', 'Clipboard unavailable in this browser.');
    }
  };

  const pickupLabel =
    preferences.shoppingMode === 'split' && basket.splitStores.length > 1
      ? `${basket.splitStores.map((s) => s.name).join(' + ')} — $${basket.totalBasketCost.toFixed(2)}`
      : bestStore
        ? `${bestStore.store.name} • ${bestStore.store.distanceMeters}m walk — $${basket.totalBasketCost.toFixed(2)}`
        : `Nearby Basket — $${basket.totalBasketCost.toFixed(2)}`;

  return (
    <div className="space-y-[14px]">
      {/* Top Full-Width 2-Tab Fulfillment Switcher */}
      <div
        role="group"
        aria-label="Grocery fulfillment method"
        className="grid grid-cols-2 p-1 bg-[#F7F2E9] border border-[#EBE3D5] rounded-full"
      >
        <button
          type="button"
          aria-pressed={!preferences.paketDeliveryEnabled}
          onClick={() => {
            if (preferences.paketDeliveryEnabled) onTogglePaketDelivery(false);
          }}
          className={`min-h-[40px] px-3 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
            !preferences.paketDeliveryEnabled
              ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs'
              : 'text-[#6E655F] hover:text-[#241E1A]'
          }`}
        >
          Pick Up Nearby
        </button>
        <button
          type="button"
          aria-pressed={preferences.paketDeliveryEnabled}
          onClick={() => {
            if (!preferences.paketDeliveryEnabled) onTogglePaketDelivery(true);
          }}
          className={`min-h-[40px] px-3 rounded-full text-xs sm:text-sm font-semibold transition-colors ${
            preferences.paketDeliveryEnabled
              ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs'
              : 'text-[#6E655F] hover:text-[#241E1A]'
          }`}
        >
          Paket.mk Delivery
        </button>
      </div>

      {/* Single Compact Fulfillment Card */}
      <section
        aria-label={
          preferences.paketDeliveryEnabled ? 'Paket.mk doorstep delivery' : 'Cheapest nearby store'
        }
        className="warm-card rounded-2xl px-4 sm:px-5 py-3.5 space-y-3"
      >
        {preferences.paketDeliveryEnabled ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[#241E1A] tabular-nums">
                    {isTwoPerWeek
                      ? `Mon & Thu at ${preferences.paketDeliveryWindow} — $${basket.totalBasketCost.toFixed(2)}`
                      : `Fresh Daily at ${preferences.paketDeliveryWindow} — $${basket.totalBasketCost.toFixed(2)}`}
                  </span>
                  {isTwoPerWeek && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#EDF5F0] text-[#2E6F40] text-[11px] font-semibold">
                      Save 50% on delivery
                    </span>
                  )}
                </div>
                {basket.paketDeliveryFee > 0 && (
                  <p className="text-xs text-[#6E655F] tabular-nums">
                    Includes ${basket.paketDeliveryFee.toFixed(2)} Paket.mk fee
                    {basket.paketDeliverySavings > 0
                      ? ` (saved $${basket.paketDeliverySavings.toFixed(2)})`
                      : ''}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 -ml-2.5 sm:ml-0 shrink-0">
                <button
                  type="button"
                  onClick={onOpenPaketSchedule}
                  className="min-h-[40px] px-2.5 text-xs font-semibold text-[#D95D39] hover:text-[#C24E2C] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Change time
                </button>
                <span aria-hidden="true" className="text-[#EBE3D5]">·</span>
                <button
                  type="button"
                  onClick={onOpenPaketSchedule}
                  className="min-h-[40px] px-2.5 text-xs font-semibold text-[#2E6F40] hover:underline underline-offset-4 whitespace-nowrap"
                >
                  Schedule
                </button>
              </div>
            </div>

            {/* 2-Option Cadence Pill Switch */}
            <div
              role="group"
              aria-label="Paket.mk delivery cadence"
              className="grid grid-cols-2 p-1 bg-[#F7F2E9] border border-[#EBE3D5] rounded-full gap-1"
            >
              <button
                type="button"
                aria-pressed={!isTwoPerWeek}
                onClick={() => {
                  if (isTwoPerWeek) onChangePaketCadence('fresh-daily');
                }}
                className={`min-h-[40px] px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  !isTwoPerWeek
                    ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs'
                    : 'text-[#6E655F] hover:text-[#241E1A]'
                }`}
              >
                Fresh Daily
              </button>
              <button
                type="button"
                aria-pressed={isTwoPerWeek}
                onClick={() => {
                  if (!isTwoPerWeek) onChangePaketCadence('two-per-week');
                }}
                className={`min-h-[40px] px-3 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  isTwoPerWeek
                    ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs'
                    : 'text-[#6E655F] hover:text-[#241E1A]'
                }`}
              >
                2x/Week Fee-Saver
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-semibold text-[#241E1A] tabular-nums">
              {pickupLabel}
            </div>
            <button
              type="button"
              onClick={onOpenCompareStores}
              className="min-h-[40px] px-2 -ml-2 sm:ml-0 text-xs sm:text-sm font-semibold text-[#D95D39] hover:text-[#C24E2C] hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Compare stores
            </button>
          </div>
        )}
      </section>

      {/* Uncluttered Checklist */}
      {basket.shoppingList.length === 0 ? (
        <section className="warm-card rounded-2xl p-8 text-center space-y-2">
          <h1 className="font-display text-lg font-bold text-[#241E1A]">Nothing left to buy</h1>
          <p className="text-sm text-[#6E655F]">
            {basket.cookedMealsCount === 0
              ? 'All meals this week are Wolt/Korpa orders — no grocery shopping needed.'
              : 'Every ingredient for your cooked meals is already covered in My Fridge.'}
          </p>
        </section>
      ) : (
        <div className="space-y-[14px]">
          {CATEGORY_ORDER.map((category) => {
            const items = basket.shoppingList.filter((i) => i.aisle === category);
            if (items.length === 0) return null;

            return (
              <section key={category} aria-label={`${category} items`}>
                <h2 className="px-1 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#6E655F]">
                  {category}
                </h2>
                <ul className="warm-card rounded-2xl divide-y divide-[#EBE3D5] overflow-hidden">
                  {items.map((item) => {
                    const checked = checkedSet.has(item.key);
                    return (
                      <li key={item.key}>
                        <label
                          className={`flex items-center justify-between gap-4 px-4 sm:px-5 py-2.5 min-h-[48px] cursor-pointer transition-opacity duration-200 hover:bg-[#FBF8F3]/70 ${
                            checked ? 'opacity-50' : 'opacity-100'
                          }`}
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => onToggleItemChecked(item.key)}
                              className="sr-only"
                            />
                            <span
                              aria-hidden="true"
                              className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                                checked
                                  ? 'bg-[#D95D39] border-[#D95D39] text-white'
                                  : 'bg-[#FFFFFF] border-[#D6CBB8]'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </span>

                            <div className="min-w-0">
                              <span
                                className={`text-sm font-medium text-[#241E1A] ${
                                  checked ? 'line-through' : ''
                                }`}
                              >
                                {item.quantityNeeded}× {item.name}
                              </span>
                              <span className="text-xs text-[#6E655F] ml-2">
                                {item.unit}
                                {preferences.shoppingMode === 'split' ? ` · ${item.bestStoreName}` : ''}
                              </span>
                            </div>
                          </div>

                          <span
                            className={`tabular-nums text-sm font-semibold text-[#241E1A] shrink-0 ${
                              checked ? 'line-through' : ''
                            }`}
                          >
                            ${item.lineTotal.toFixed(2)}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {/* Single Clean Bottom Action Bar */}
      <section
        aria-label="Fridge savings and roommate copy"
        className="warm-card rounded-2xl overflow-hidden"
      >
        <div className="px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          {basket.ownedItems.length > 0 ? (
            <button
              type="button"
              onClick={() => setSkippedExpanded((prev) => !prev)}
              aria-expanded={skippedExpanded}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#2E6F40] tabular-nums hover:underline underline-offset-4 text-left"
            >
              <span>Saved ${basket.totalPantrySavings.toFixed(2)} from My Fridge</span>
              {skippedExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
            </button>
          ) : (
            <span className="min-h-[40px] inline-flex items-center text-xs sm:text-sm font-semibold text-[#2E6F40] tabular-nums">
              Saved ${basket.totalPantrySavings.toFixed(2)} from My Fridge
            </span>
          )}

          <button
            type="button"
            onClick={handleCopyList}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 text-xs sm:text-sm font-semibold text-[#241E1A] bg-[#FBF8F3] border border-[#EBE3D5] hover:bg-[#F7F2E9] rounded-full transition-colors shrink-0"
          >
            <Copy className="w-3.5 h-3.5 text-[#6E655F]" aria-hidden="true" />
            <span>Copy for Roommates</span>
          </button>
        </div>

        {skippedExpanded && basket.ownedItems.length > 0 && (
          <ul className="px-4 sm:px-5 py-3 border-t border-[#EBE3D5] space-y-2 text-xs text-[#6E655F] bg-[#FBF8F3]/50">
            {basket.ownedItems.map((owned) => (
              <li key={owned.key} className="flex items-center justify-between gap-3">
                <span className="text-[#241E1A]">{owned.name}</span>
                <span className="tabular-nums font-semibold text-[#2E6F40]">
                  −${owned.estimatedSaved.toFixed(2)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
