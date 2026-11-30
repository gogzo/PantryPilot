import { DietPreference, PlannerPreferences, WeeklyRhythm } from '../types/pantry';

interface PlanSetupFormProps {
  preferences: PlannerPreferences;
  onChangePreferences: (next: PlannerPreferences) => void;
  primaryLabel: string;
  isGenerating: boolean;
  onSubmitPrimary: () => void;
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

const DIET_OPTIONS: DietPreference[] = [
  'Balanced',
  'Vegetarian',
  'Vegan',
  'High-Protein',
  'Gluten-Free',
];

const CALORIE_OPTIONS: Array<{ label: string; value: number | null }> = [
  { label: 'No Limit', value: null },
  { label: '1,600 kcal', value: 1600 },
  { label: '2,000 kcal', value: 2000 },
  { label: '2,400 kcal', value: 2400 },
];

const RHYTHM_OPTIONS: Array<{ value: WeeklyRhythm; label: string }> = [
  { value: 'mostly-cook', label: 'Mostly Cooking' },
  { value: 'balanced-mix', label: 'Balanced Mix' },
  { value: 'mostly-order', label: 'Busy Week / Mostly Ordering' },
];

export function PlanSetupForm({
  preferences,
  onChangePreferences,
  primaryLabel,
  isGenerating,
  onSubmitPrimary,
  secondaryAction,
}: PlanSetupFormProps) {
  const handleBudgetInput = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isNaN(parsed)) return;
    onChangePreferences({
      ...preferences,
      weeklyBudget: Math.min(300, Math.max(30, parsed)),
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Weekly Budget */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="setup-budget-slider" className="text-sm font-semibold text-[#241E1A]">
            Weekly Budget
          </label>
          <div className="flex items-center gap-1">
            <span className="text-sm text-[#6E655F]">$</span>
            <input
              aria-label="Weekly budget amount"
              type="number"
              min={30}
              max={300}
              value={preferences.weeklyBudget}
              onChange={(e) => handleBudgetInput(e.target.value)}
              className="w-20 px-2.5 py-1 text-right tabular-nums text-sm font-semibold text-[#241E1A] bg-[#F7F2E9] border border-[#EBE3D5] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D95D39]/25 focus:border-[#D95D39]"
            />
          </div>
        </div>
        <input
          id="setup-budget-slider"
          type="range"
          min={30}
          max={300}
          step={5}
          value={preferences.weeklyBudget}
          onChange={(e) =>
            onChangePreferences({ ...preferences, weeklyBudget: Number(e.target.value) })
          }
          className="w-full accent-[#D95D39] cursor-pointer"
        />
        <div className="flex justify-between text-xs tabular-nums text-[#6E655F]">
          <span>$30</span>
          <span>$300</span>
        </div>
      </div>

      {/* 2. People & 3. Meals per day */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div className="space-y-2">
          <span className="block text-sm font-semibold text-[#241E1A]">People to Feed</span>
          <div className="flex items-center justify-between bg-[#F7F2E9] border border-[#EBE3D5] rounded-2xl p-1">
            <button
              type="button"
              aria-label="Decrease people"
              disabled={preferences.householdSize <= 1}
              onClick={() =>
                onChangePreferences({
                  ...preferences,
                  householdSize: Math.max(1, preferences.householdSize - 1),
                })
              }
              className="w-10 h-9 flex items-center justify-center rounded-xl bg-[#FFFFFF] border border-[#EBE3D5] text-base font-medium text-[#241E1A] hover:bg-[#FBF8F3] disabled:opacity-40 transition-colors"
            >
              -
            </button>
            <span className="tabular-nums text-sm font-semibold text-[#241E1A]">
              {preferences.householdSize}
            </span>
            <button
              type="button"
              aria-label="Increase people"
              disabled={preferences.householdSize >= 8}
              onClick={() =>
                onChangePreferences({
                  ...preferences,
                  householdSize: Math.min(8, preferences.householdSize + 1),
                })
              }
              className="w-10 h-9 flex items-center justify-center rounded-xl bg-[#FFFFFF] border border-[#EBE3D5] text-base font-medium text-[#241E1A] hover:bg-[#FBF8F3] disabled:opacity-40 transition-colors"
            >
              +
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <span className="block text-sm font-semibold text-[#241E1A]">Meals per Day</span>
          <div className="grid grid-cols-3 gap-1 bg-[#F7F2E9] border border-[#EBE3D5] rounded-2xl p-1">
            {([1, 2, 3] as const).map((count) => {
              const active = preferences.mealsPerDay === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => onChangePreferences({ ...preferences, mealsPerDay: count })}
                  aria-pressed={active}
                  className={`h-9 text-sm font-semibold rounded-xl tabular-nums transition-colors ${
                    active
                      ? 'bg-[#FFFFFF] text-[#241E1A] shadow-xs border border-[#EBE3D5]'
                      : 'text-[#6E655F] hover:text-[#241E1A]'
                  }`}
                >
                  {count}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Diet */}
      <div className="space-y-2.5">
        <span className="block text-sm font-semibold text-[#241E1A]">Diet Preference</span>
        <div className="flex flex-wrap gap-2">
          {DIET_OPTIONS.map((diet) => {
            const active = preferences.diet === diet;
            return (
              <button
                key={diet}
                type="button"
                onClick={() => onChangePreferences({ ...preferences, diet })}
                aria-pressed={active}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#D95D39] border-[#D95D39] text-white'
                    : 'bg-[#FFFFFF] border-[#EBE3D5] text-[#241E1A] hover:bg-[#FBF8F3]'
                }`}
              >
                {diet}
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Weekly Rhythm (Cook vs Wolt/Korpa Order) */}
      <div className="space-y-2">
        <span className="block text-sm font-semibold text-[#241E1A]">Weekly Rhythm</span>
        <div className="flex flex-wrap gap-2">
          {RHYTHM_OPTIONS.map((option) => {
            const active = (preferences.weeklyRhythm || 'balanced-mix') === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() =>
                  onChangePreferences({
                    ...preferences,
                    weeklyRhythm: option.value,
                  })
                }
                aria-pressed={active}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-full border transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#D95D39] border-[#D95D39] text-white'
                    : 'bg-[#FFFFFF] border-[#EBE3D5] text-[#241E1A] hover:bg-[#FBF8F3]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
        <p className="text-xs text-[#6E655F]">
          Mix home cooking with Wolt &amp; Korpa delivery — flip any day or meal anytime.
        </p>
      </div>

      {/* 6. Daily Calorie Target per Person */}
      <div className="space-y-2.5">
        <span className="block text-sm font-semibold text-[#241E1A]">
          Daily Calorie Target per Person
        </span>
        <div className="flex flex-wrap gap-2">
          {CALORIE_OPTIONS.map((option) => {
            const active = (preferences.dailyCalorieTarget ?? null) === option.value;
            return (
              <button
                key={option.label}
                type="button"
                onClick={() =>
                  onChangePreferences({
                    ...preferences,
                    dailyCalorieTarget: option.value,
                  })
                }
                aria-pressed={active}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-full border tabular-nums transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#D95D39] border-[#D95D39] text-white'
                    : 'bg-[#FFFFFF] border-[#EBE3D5] text-[#241E1A] hover:bg-[#FBF8F3]'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 6. Max Store Distance */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="setup-distance-slider" className="text-sm font-semibold text-[#241E1A]">
            Max Store Distance
          </label>
          <span className="tabular-nums text-sm font-semibold text-[#D95D39]">
            {preferences.maxDistanceMeters}m
          </span>
        </div>
        <input
          id="setup-distance-slider"
          type="range"
          min={200}
          max={3000}
          step={50}
          value={preferences.maxDistanceMeters}
          onChange={(e) =>
            onChangePreferences({
              ...preferences,
              maxDistanceMeters: Number(e.target.value),
            })
          }
          className="w-full accent-[#D95D39] cursor-pointer"
        />
        <div className="flex justify-between text-xs tabular-nums text-[#6E655F]">
          <span>200m</span>
          <span>3000m</span>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-2 space-y-3">
        <button
          type="button"
          onClick={onSubmitPrimary}
          disabled={isGenerating}
          className="w-full h-11 bg-[#D95D39] hover:bg-[#C24E2C] disabled:opacity-60 text-white text-sm font-semibold rounded-full transition-colors shadow-xs"
        >
          {isGenerating ? 'Cooking up your week...' : primaryLabel}
        </button>

        {secondaryAction && (
          <div className="text-center">
            <button
              type="button"
              onClick={secondaryAction.onClick}
              disabled={isGenerating}
              className="text-xs font-medium text-[#6E655F] hover:text-[#241E1A] underline underline-offset-4 transition-colors"
            >
              {secondaryAction.label}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
