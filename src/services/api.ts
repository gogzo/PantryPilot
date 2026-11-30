import { EngineMode, Meal, MealPlan, PantryItem, PlannerPreferences } from '../types/pantry';
import {
  buildLocalMealPlan,
  scanLocalPhotoFallback,
  swapLocalMeal,
} from '../utils/localPlanner';

async function postApiJsonSilent<T>(url: string, body: unknown): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });

    const rawText = await res.text();
    const trimmed = rawText.trim();
    if (!res.ok || !trimmed || trimmed.startsWith('<')) {
      return null;
    }

    const parsed = JSON.parse(trimmed) as T & { error?: string };
    if (parsed && typeof parsed === 'object' && 'error' in parsed && parsed.error) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function generateWeeklyMealPlan(
  preferences: PlannerPreferences,
  pantryItems: PantryItem[],
): Promise<{ plan: MealPlan; engineMode: EngineMode }> {
  const remote = await postApiJsonSilent<MealPlan>('/api/meal-plan/generate', {
    preferences,
    pantryItems,
  });

  if (remote && Array.isArray(remote.days) && remote.days.length > 0) {
    const mode: EngineMode = remote.engineMode === 'live' ? 'live' : 'demo';
    return { plan: { ...remote, engineMode: mode }, engineMode: mode };
  }

  const localPlan = buildLocalMealPlan(preferences, pantryItems);
  return { plan: localPlan, engineMode: 'demo' };
}

export async function swapSingleMeal(params: {
  day: string;
  slot: Meal['slot'];
  mode?: Meal['mode'];
  currentMealName: string;
  remainingBudget: number;
  preferences: PlannerPreferences;
  pantryItems: PantryItem[];
}): Promise<{ meal: Meal; engineMode: EngineMode }> {
  const remote = await postApiJsonSilent<{ meal?: Meal; engineMode?: EngineMode }>(
    '/api/meal-plan/swap',
    params,
  );

  if (remote?.meal && remote.meal.name) {
    const mode: EngineMode = remote.engineMode === 'live' ? 'live' : 'demo';
    return { meal: remote.meal, engineMode: mode };
  }

  const localMeal = swapLocalMeal({
    slot: params.slot,
    mode: params.mode,
    currentMealName: params.currentMealName,
    remainingBudget: params.remainingBudget,
    preferences: params.preferences,
    pantryItems: params.pantryItems,
  });
  return { meal: localMeal, engineMode: 'demo' };
}

export async function scanPantryPhoto(
  imageBase64: string,
  mimeType: string,
  existingPantry: PantryItem[],
): Promise<{ items: PantryItem[]; engineMode: EngineMode }> {
  const remote = await postApiJsonSilent<{ items?: PantryItem[]; engineMode?: EngineMode }>(
    '/api/pantry/scan',
    { imageBase64, mimeType, existingPantry },
  );

  if (remote && Array.isArray(remote.items)) {
    const mode: EngineMode = remote.engineMode === 'live' ? 'live' : 'demo';
    return { items: remote.items, engineMode: mode };
  }

  return {
    items: scanLocalPhotoFallback(existingPantry),
    engineMode: 'demo',
  };
}
