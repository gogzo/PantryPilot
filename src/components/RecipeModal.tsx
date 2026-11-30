import { useEffect } from 'react';
import { X, Check } from 'lucide-react';
import { Meal, PantryItem } from '../types/pantry';
import {
  findMatchingPantryItem,
  getMealMacros,
  scaleIngredientAmount,
} from '../utils/optimizer';

interface RecipeModalProps {
  meal: Meal | null;
  dayLabel: string;
  householdSize: number;
  pantryItems: PantryItem[];
  onClose: () => void;
}

export function RecipeModal({
  meal,
  dayLabel,
  householdSize,
  pantryItems,
  onClose,
}: RecipeModalProps) {
  useEffect(() => {
    if (!meal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [meal, onClose]);

  if (!meal) return null;

  const macros = getMealMacros(meal);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#241E1A]/40 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto bg-[#FFFFFF] rounded-t-2xl sm:rounded-2xl border border-[#EBE3D5] shadow-2xl p-6 space-y-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-[#6E655F] tabular-nums">
              {dayLabel} · {meal.slot} · {meal.prepMinutes} min · For {householdSize}
            </div>
            <h2 id="recipe-modal-title" className="font-display text-2xl font-bold text-[#241E1A] leading-snug">
              {meal.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recipe modal"
            className="w-9 h-9 flex items-center justify-center rounded-full border border-[#EBE3D5] text-[#6E655F] hover:text-[#241E1A] hover:bg-[#FBF8F3] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-item Warm-tinted Nutrition Strip per serving */}
        <section aria-label="Nutrition per serving" className="space-y-1.5">
          <div className="grid grid-cols-4 gap-2 bg-[#FBF8F3] border border-[#EBE3D5] rounded-2xl p-3 text-center tabular-nums">
            <div>
              <div className="text-[11px] font-medium text-[#6E655F]">Calories</div>
              <div className="text-sm font-bold text-[#241E1A]">{macros.calories} kcal</div>
            </div>
            <div className="border-l border-[#EBE3D5]">
              <div className="text-[11px] font-medium text-[#6E655F]">Protein</div>
              <div className="text-sm font-bold text-[#241E1A]">{macros.protein}g</div>
            </div>
            <div className="border-l border-[#EBE3D5]">
              <div className="text-[11px] font-medium text-[#6E655F]">Carbs</div>
              <div className="text-sm font-bold text-[#241E1A]">{macros.carbs}g</div>
            </div>
            <div className="border-l border-[#EBE3D5]">
              <div className="text-[11px] font-medium text-[#6E655F]">Fat</div>
              <div className="text-sm font-bold text-[#241E1A]">{macros.fat}g</div>
            </div>
          </div>
          <p className="text-[11px] text-[#6E655F] text-right">Per serving estimate</p>
        </section>

        <section className="space-y-2.5">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E655F]">
            Ingredients
          </h3>
          <ul className="divide-y divide-[#EBE3D5] border border-[#EBE3D5] rounded-2xl overflow-hidden">
            {meal.ingredients.map((ing, idx) => {
              const owned = findMatchingPantryItem(ing.name, pantryItems);
              const scaledAmt = scaleIngredientAmount(
                ing.amount,
                householdSize,
                meal.baseServings ?? 3,
              );
              return (
                <li
                  key={`${ing.name}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm bg-[#FFFFFF]"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {owned && <Check className="w-3.5 h-3.5 text-[#2E6F40] shrink-0" aria-hidden="true" />}
                    <span className="font-medium text-[#241E1A] truncate">{ing.name}</span>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="tabular-nums text-xs text-[#6E655F]">{scaledAmt}</span>
                    {owned && (
                      <span className="px-2 py-0.5 rounded-full bg-[#EDF5F0] text-xs font-medium text-[#2E6F40]">
                        In Fridge
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#6E655F]">Steps</h3>
          <ol className="space-y-2.5">
            {meal.instructions.map((step, idx) => (
              <li key={idx} className="flex items-start gap-3 text-sm text-[#241E1A] leading-relaxed">
                <span className="tabular-nums text-xs font-semibold text-[#D95D39] bg-[#FDF1EC] w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
