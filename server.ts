import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GenerateContentParameters, GenerateContentResponse, GoogleGenAI, Type } from '@google/genai';
import { convertMealToOrder } from './src/data/deliveryCatalog';
import { GROCERY_PRODUCTS, SUPERMARKETS } from './src/data/supermarkets';
import { Meal, MealSourceMode, PantryItem, PlannerPreferences, WeeklyRhythm } from './src/types/pantry';
import { parseGeminiJson } from './src/utils/geminiJson';
import {
  buildLocalMealPlan,
  scanLocalPhotoFallback,
  swapLocalMeal,
} from './src/utils/localPlanner';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = 'gemini-2.5-flash-lite';
const FALLBACK_MODEL = 'gemini-2.5-flash';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
]);

function getOptionalAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateWithModelFallback(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>,
): Promise<GenerateContentResponse> {
  try {
    return await ai.models.generateContent({
      ...params,
      model: PRIMARY_MODEL,
    });
  } catch {
    return await ai.models.generateContent({
      ...params,
      model: FALLBACK_MODEL,
    });
  }
}

function buildCatalogPromptSummary(maxDistanceMeters: number): string {
  const inRangeStores = SUPERMARKETS.filter((s) => s.distanceMeters <= maxDistanceMeters);
  const activeStores = inRangeStores.length > 0 ? inRangeStores : [SUPERMARKETS[0]];
  const storeIds = activeStores.map((s) => s.id);

  return GROCERY_PRODUCTS.map((p) => {
    const minPrice = Math.min(...storeIds.map((id) => p.prices[id]));
    return `${p.name} [${p.aisle}, ${p.unit}, from $${minPrice.toFixed(2)}]`;
  }).join('; ');
}

const MEAL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    slot: {
      type: Type.STRING,
      enum: ['Breakfast', 'Lunch', 'Dinner'],
    },
    mode: {
      type: Type.STRING,
      enum: ['cook', 'order'],
    },
    name: { type: Type.STRING },
    prepMinutes: { type: Type.INTEGER },
    calories: { type: Type.INTEGER },
    protein: { type: Type.INTEGER },
    carbs: { type: Type.INTEGER },
    fat: { type: Type.INTEGER },
    estimatedCost: { type: Type.NUMBER },
    ingredients: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          amount: { type: Type.STRING },
          aisle: {
            type: Type.STRING,
            enum: ['Produce', 'Dairy', 'Proteins', 'Pantry'],
          },
        },
        required: ['name', 'amount', 'aisle'],
      },
    },
    instructions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: [
    'slot',
    'name',
    'prepMinutes',
    'calories',
    'protein',
    'carbs',
    'fat',
    'estimatedCost',
    'ingredients',
    'instructions',
  ],
};

function sanitizePreferences(preferences?: Partial<PlannerPreferences>): PlannerPreferences {
  const validRhythms: WeeklyRhythm[] = ['mostly-cook', 'balanced-mix', 'mostly-order'];
  const validWindows = ['08:00–10:00', '12:00–14:00', '17:00–19:00', '19:00–21:00'] as const;

  return {
    weeklyBudget: Math.min(300, Math.max(30, Math.round(preferences?.weeklyBudget ?? 80))),
    householdSize: Math.min(8, Math.max(1, Math.round(preferences?.householdSize ?? 3))),
    mealsPerDay: ([1, 2, 3].includes(Number(preferences?.mealsPerDay))
      ? preferences!.mealsPerDay
      : 2) as 1 | 2 | 3,
    diet: (preferences?.diet || 'Balanced') as PlannerPreferences['diet'],
    dailyCalorieTarget:
      preferences?.dailyCalorieTarget === null
        ? null
        : Number(preferences?.dailyCalorieTarget) || 2000,
    weeklyRhythm: validRhythms.includes(preferences?.weeklyRhythm as WeeklyRhythm)
      ? (preferences!.weeklyRhythm as WeeklyRhythm)
      : 'balanced-mix',
    maxDistanceMeters: Math.min(
      3000,
      Math.max(200, Number(preferences?.maxDistanceMeters) || 500),
    ),
    shoppingMode: preferences?.shoppingMode === 'split' ? 'split' : '1-stop',
    paketDeliveryEnabled:
      preferences?.paketDeliveryEnabled === undefined ? true : Boolean(preferences.paketDeliveryEnabled),
    paketDeliveryWindow: validWindows.includes(
      preferences?.paketDeliveryWindow as (typeof validWindows)[number],
    )
      ? (preferences!.paketDeliveryWindow as PlannerPreferences['paketDeliveryWindow'])
      : '17:00–19:00',
    paketCadence: preferences?.paketCadence === 'two-per-week' ? 'two-per-week' : 'fresh-daily',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // 1. Generate 7-day meal plan (Gemini 2.5 Flash Lite -> 2.5 Flash -> Smart Local Planner Engine)
  app.post('/api/meal-plan/generate', async (req, res) => {
    const { preferences, pantryItems } = (req.body || {}) as {
      preferences?: PlannerPreferences;
      pantryItems?: PantryItem[];
    };

    const safePrefs = sanitizePreferences(preferences);
    const safePantry = Array.isArray(pantryItems) ? pantryItems : [];

    try {
      const ai = getOptionalAiClient();
      if (!ai) {
        res.json(buildLocalMealPlan(safePrefs, safePantry));
        return;
      }

      const useSoonList = safePantry
        .filter((p) => p.useSoon && p.quantity > 0)
        .map((p) => `${p.name} (${p.quantity} ${p.unit})`)
        .join(', ');
      const otherPantryList = safePantry
        .filter((p) => !p.useSoon && p.quantity > 0)
        .map((p) => `${p.name} (${p.quantity} ${p.unit})`)
        .join(', ');

      const slotsForDay =
        safePrefs.mealsPerDay === 1
          ? ['Dinner']
          : safePrefs.mealsPerDay === 2
            ? ['Lunch', 'Dinner']
            : ['Breakfast', 'Lunch', 'Dinner'];

      const catalogSummary = buildCatalogPromptSummary(safePrefs.maxDistanceMeters);
      const calorieLine = safePrefs.dailyCalorieTarget
        ? `Target daily calories per person (summed across ${safePrefs.mealsPerDay} meals): ~${safePrefs.dailyCalorieTarget} kcal.`
        : 'No strict daily calorie limit.';
      const rhythmInstruction =
        safePrefs.weeklyRhythm === 'mostly-cook'
          ? 'Weekly rhythm: Mostly Cooking (set almost all meals to mode="cook", with at most 1-2 mode="order" convenience meals).'
          : safePrefs.weeklyRhythm === 'mostly-order'
            ? 'Weekly rhythm: Busy Week / Mostly Ordering (set around 70% of meals to mode="order" including at least 2 full no-cook days, while keeping a few quick mode="cook" meals for expiring fridge items).'
            : 'Weekly rhythm: Balanced Mix (around 60-65% mode="cook" home-cooked meals and 35-40% mode="order" delivery meals).';

      const response = await generateWithModelFallback(ai, {
        contents: `Create a 7-day meal plan (Monday through Sunday) for ${safePrefs.householdSize} people.
Slots per day (${safePrefs.mealsPerDay} meals/day): ${slotsForDay.join(', ')}.
Target combined weekly spend (groceries + delivery, excluding pantry items already owned): under $${safePrefs.weeklyBudget}.
Diet preference: ${safePrefs.diet}.
${rhythmInstruction}
${calorieLine}
PRIORITY EXPIRING PANTRY ITEMS (must use early in the week to avoid waste): ${useSoonList || 'None'}.
OTHER OWNED PANTRY ITEMS (reuse freely to save money): ${otherPantryList || 'None'}.
Available local supermarket catalog (use exact/close ingredient names from this list when possible so pricing matches cleanly):
${catalogSummary}

Rules:
- Exactly 7 days: Monday, Tuesday, Wednesday, Thursday, Friday, Saturday, Sunday.
- Each day must have exactly ${safePrefs.mealsPerDay} meal(s) matching slots: ${slotsForDay.join(', ')}.
- Set mode to "cook" or "order" for every meal according to the Weekly rhythm. Still include ingredients & instructions so users can switch any meal back to cooking.
- Include accurate per-serving calories, protein (g), carbs (g), and fat (g) for every meal.
- Reuse ingredients across multiple meals so nothing goes to waste and total cost stays at or under $${safePrefs.weeklyBudget}.
- Scale ingredient amounts in each recipe for ${safePrefs.householdSize} servings.
- Provide 3-4 concise, practical cooking steps per meal.`,
        config: {
          systemInstruction:
            'You are PantryPilot, a practical family meal planner and grocery cost optimizer. Return realistic, delicious, budget-conscious recipes with accurate ingredient names and concise instructions.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryNote: {
                type: Type.STRING,
                description:
                  'One short sentence summarizing how this plan uses pantry items and stays within budget.',
              },
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    day: {
                      type: Type.STRING,
                      enum: [
                        'Monday',
                        'Tuesday',
                        'Wednesday',
                        'Thursday',
                        'Friday',
                        'Saturday',
                        'Sunday',
                      ],
                    },
                    meals: {
                      type: Type.ARRAY,
                      items: MEAL_SCHEMA,
                    },
                  },
                  required: ['day', 'meals'],
                },
              },
            },
            required: ['summaryNote', 'days'],
          },
        },
      });

      const parsed = parseGeminiJson<{
        summaryNote?: string;
        days?: Array<{ day: string; meals: Array<Omit<Meal, 'id'>> }>;
      }>(response.text);

      if (!Array.isArray(parsed.days) || parsed.days.length === 0) {
        res.json(buildLocalMealPlan(safePrefs, safePantry));
        return;
      }

      const dayOrder = [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
      ];

      let orderCounter = 0;
      const normalizedDays = parsed.days.slice(0, 7).map((d, dIdx) => ({
        day: d.day || dayOrder[dIdx],
        meals: (Array.isArray(d.meals) ? d.meals : []).map((m, mIdx) => {
          const baseMeal: Meal = {
            ...m,
            id: `ai-${Date.now()}-${dIdx}-${mIdx}`,
            mode: 'cook',
            proteinGrams: m.protein ?? m.proteinGrams ?? 20,
            baseServings: safePrefs.householdSize,
          };
          if (m.mode === 'order') {
            const provider = orderCounter % 2 === 0 ? 'Wolt' : 'Korpa';
            orderCounter += 1;
            return convertMealToOrder(baseMeal, safePrefs, orderCounter, provider);
          }
          return baseMeal;
        }),
      }));

      res.json({
        id: `ai-plan-${Date.now()}`,
        generatedAt: new Date().toISOString(),
        source: 'ai',
        engineMode: 'live',
        summaryNote:
          parsed.summaryNote ||
          `Optimized ${safePrefs.diet.toLowerCase()} weekly plan for ${safePrefs.householdSize} people.`,
        days: normalizedDays,
      });
    } catch {
      res.json(buildLocalMealPlan(safePrefs, safePantry));
    }
  });

  // 2. Swap a single meal (Gemini 2.5 Flash Lite -> 2.5 Flash -> Smart Local Planner Engine)
  app.post('/api/meal-plan/swap', async (req, res) => {
    const { day, slot, mode, currentMealName, remainingBudget, preferences, pantryItems } =
      (req.body || {}) as {
        day?: string;
        slot?: 'Breakfast' | 'Lunch' | 'Dinner';
        mode?: MealSourceMode;
        currentMealName?: string;
        remainingBudget?: number;
        preferences?: PlannerPreferences;
        pantryItems?: PantryItem[];
      };

    const safeSlot = (['Breakfast', 'Lunch', 'Dinner'].includes(slot || '')
      ? slot
      : 'Dinner') as Meal['slot'];
    const safeMode: MealSourceMode = mode === 'order' ? 'order' : 'cook';
    const safePrefs = sanitizePreferences(preferences);
    const safePantry = Array.isArray(pantryItems) ? pantryItems : [];
    const targetMealBudget = Math.max(4, Math.round(Number(remainingBudget) || 10));

    try {
      const ai = getOptionalAiClient();
      if (!ai || safeMode === 'order') {
        const meal = swapLocalMeal({
          slot: safeSlot,
          currentMealName: currentMealName || '',
          remainingBudget: targetMealBudget,
          preferences: safePrefs,
          pantryItems: safePantry,
          mode: safeMode,
        });
        res.json({ meal, engineMode: 'demo' });
        return;
      }

      const pantryNames = safePantry
        .filter((p) => p.quantity > 0)
        .map((p) => `${p.name}${p.useSoon ? ' (Use Soon)' : ''}`)
        .join(', ');
      const catalogSummary = buildCatalogPromptSummary(safePrefs.maxDistanceMeters);

      const response = await generateWithModelFallback(ai, {
        contents: `Suggest ONE alternative ${safeSlot} recipe for ${day || 'Monday'} for ${safePrefs.householdSize} people.
Must be clearly different from "${currentMealName || 'the previous meal'}".
Diet preference: ${safePrefs.diet}.
Target ingredient cost for this meal: around $${targetMealBudget} or less.
Owned pantry items to prioritize: ${pantryNames || 'None'}.
Catalog items: ${catalogSummary}.
Return a single meal JSON object with slot="${safeSlot}" and mode="cook".`,
        config: {
          systemInstruction:
            'You are PantryPilot. Generate a single creative, budget-friendly replacement meal using common supermarket ingredients and owned pantry staples.',
          responseMimeType: 'application/json',
          responseSchema: MEAL_SCHEMA,
        },
      });

      const meal = parseGeminiJson<Omit<Meal, 'id'>>(response.text);
      if (!meal || !meal.name) {
        const fallbackMeal = swapLocalMeal({
          slot: safeSlot,
          currentMealName: currentMealName || '',
          remainingBudget: targetMealBudget,
          preferences: safePrefs,
          pantryItems: safePantry,
          mode: safeMode,
        });
        res.json({ meal: fallbackMeal, engineMode: 'demo' });
        return;
      }

      res.json({
        meal: {
          ...meal,
          id: `swap-${Date.now()}`,
          slot: safeSlot,
          mode: 'cook',
          proteinGrams: meal.protein ?? meal.proteinGrams ?? 20,
          baseServings: safePrefs.householdSize,
        },
        engineMode: 'live',
      });
    } catch {
      const meal = swapLocalMeal({
        slot: safeSlot,
        currentMealName: currentMealName || '',
        remainingBudget: targetMealBudget,
        preferences: safePrefs,
        pantryItems: safePantry,
        mode: safeMode,
      });
      res.json({ meal, engineMode: 'demo' });
    }
  });

  // 3. Multimodal Fridge / Grocery / Receipt Scanner
  app.post('/api/pantry/scan', async (req, res) => {
    const { imageBase64, mimeType, existingPantry } = (req.body || {}) as {
      imageBase64?: string;
      mimeType?: string;
      existingPantry?: PantryItem[];
    };

    const safeExisting = Array.isArray(existingPantry) ? existingPantry : [];

    try {
      const cleanMime = (mimeType || 'image/jpeg').toLowerCase();
      const cleanBase64 = (imageBase64 || '').replace(/^data:[^;]+;base64,/, '');

      const ai = getOptionalAiClient();
      if (!ai || !ALLOWED_IMAGE_MIME_TYPES.has(cleanMime) || cleanBase64.length < 32) {
        res.json({ items: scanLocalPhotoFallback(safeExisting), engineMode: 'demo' });
        return;
      }

      const response = await generateWithModelFallback(ai, {
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: cleanMime === 'image/jpg' ? 'image/jpeg' : cleanMime,
                data: cleanBase64,
              },
            },
            {
              text: 'Identify all visible food, grocery, or receipt items in this image. For each item, estimate a clean common name (e.g. "Eggs", "Spinach", "Milk", "Chicken Breast"), numeric quantity (integer >= 1), unit (e.g. "count", "bag", "bottle", "pack", "kg"), storage category ("Fridge", "Freezer", or "Pantry"), and whether it is perishable produce/dairy/meat that should be marked useSoon.',
            },
          ],
        },
        config: {
          systemInstruction:
            'You are a kitchen inventory scanner. Only extract real edible food items visible in the photo or grocery receipt. Ignore non-food items, store headers, totals, and tax lines.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    quantity: { type: Type.INTEGER },
                    unit: { type: Type.STRING },
                    category: {
                      type: Type.STRING,
                      enum: ['Fridge', 'Freezer', 'Pantry'],
                    },
                    useSoon: { type: Type.BOOLEAN },
                  },
                  required: ['name', 'quantity', 'unit', 'category', 'useSoon'],
                },
              },
            },
            required: ['items'],
          },
        },
      });

      const parsed = parseGeminiJson<{
        items?: Array<{
          name: string;
          quantity: number;
          unit: string;
          category: 'Fridge' | 'Freezer' | 'Pantry';
          useSoon: boolean;
        }>;
      }>(response.text);

      const items = (parsed.items || [])
        .filter((item) => item.name && item.name.trim().length > 0)
        .map((item, idx) => ({
          id: `scan-${Date.now()}-${idx}`,
          name: item.name.trim(),
          quantity: Math.max(1, Math.round(item.quantity || 1)),
          unit: (item.unit || 'item').trim(),
          category: (['Fridge', 'Freezer', 'Pantry'].includes(item.category)
            ? item.category
            : 'Fridge') as PantryItem['category'],
          useSoon: Boolean(item.useSoon),
        }));

      res.json({ items, engineMode: 'live' });
    } catch {
      res.json({ items: scanLocalPhotoFallback(safeExisting), engineMode: 'demo' });
    }
  });

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PantryPilot running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
